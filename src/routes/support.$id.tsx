import { useEffect, useRef, useState } from "react";
import { useAutoResize } from "@/hooks/use-auto-resize";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { resolveTicketAttachmentUrls } from "@/lib/attachments.functions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  Check,
  Link2,
  Copy,
  LockKeyhole,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Star } from "lucide-react";


type Attachment = { url: string; path?: string; name: string; type: string; size: number };

type Message = {
  id: string;
  ticket_id: string;
  sender: "user" | "operator";
  body: string;
  attachments: Attachment[] | null;
  created_at: string;
};

export const Route = createFileRoute("/support/$id")({
  component: SupportChatPage,
  head: () => ({
    meta: [
      { title: "Чат поддержки — wharp" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 5;

import { formatMskTime } from "@/lib/time";

function formatTime(iso: string) {
  return formatMskTime(iso);
}

function SupportChatPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [ticket, setTicket] = useState<{
    id: string;
    status: string;
    rating: number | null;
    rating_comment: string | null;
  } | null>(null);
  const [ticketExists, setTicketExists] = useState<boolean | null>(null);
  const [body, setBody] = useState("");
  const [pending, setPending] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const [chatUrl, setChatUrl] = useState("");
  const [ratingValue, setRatingValue] = useState<number>(0);
  const [ratingHover, setRatingHover] = useState<number>(0);
  const [ratingComment, setRatingComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const resolveAttachmentUrls = useServerFn(resolveTicketAttachmentUrls);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const textareaRef = useAutoResize<HTMLTextAreaElement>(body);

  const isClosed = ticket?.status === "closed";
  const hasRating = !!ticket?.rating;


  useEffect(() => {
    if (typeof window !== "undefined") {
      setChatUrl(`${window.location.origin}/support/${id}`);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: t } = await supabase
        .from("support_tickets")
        .select("id,status,rating,rating_comment")
        .eq("id", id)
        .maybeSingle();
      if (cancelled) return;
      if (!t) {
        setTicketExists(false);
        return;
      }
      setTicketExists(true);
      setTicket(t as { id: string; status: string; rating: number | null; rating_comment: string | null });


      const { data, error } = await supabase
        .from("support_messages")
        .select("*")
        .eq("ticket_id", id)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (error) {
        console.error(error);
        toast.error("Не удалось загрузить переписку");
        return;
      }
      setMessages((data ?? []) as Message[]);
    })();

    const channel = supabase
      .channel(`support:${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `ticket_id=eq.${id}`,
        },
        (payload) => {
          const m = payload.new as Message;
          setMessages((prev) => {
            if (!prev) return [m];
            if (prev.some((p) => p.id === m.id)) return prev;
            return [...prev, m];
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "support_tickets",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          setTicket(payload.new as { id: string; status: string; rating: number | null; rating_comment: string | null });
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  useEffect(() => {
    const hasPrivateAttachments = (messages ?? []).some((m) =>
      (Array.isArray(m.attachments) ? m.attachments : []).some(
        (a) => a.path || a.url.includes("/support-attachments/"),
      ),
    );
    if (!hasPrivateAttachments) {
      setAttachmentUrls({});
      return;
    }
    resolveAttachmentUrls({ data: { ticketId: id } })
      .then(setAttachmentUrls)
      .catch((err) => console.error("[attachments] signed url resolve failed", err));
  }, [id, messages, resolveAttachmentUrls]);

  const onPickFiles = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    const next: File[] = [...pending];
    for (const f of incoming) {
      if (next.length >= MAX_FILES) {
        toast.error(`Максимум ${MAX_FILES} файлов`);
        break;
      }
      if (f.size > MAX_FILE_SIZE) {
        toast.error(`${f.name}: больше 10 МБ`);
        continue;
      }
      next.push(f);
    }
    setPending(next);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removePending = (i: number) => {
    setPending((p) => p.filter((_, idx) => idx !== i));
  };

  const uploadAll = async (): Promise<Attachment[]> => {
    if (pending.length === 0) return [];
    const out: Attachment[] = [];
    for (const f of pending) {
      const ext = f.name.split(".").pop() || "bin";
      const path = `${id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("support-attachments")
        .upload(path, f, { contentType: f.type, upsert: false });
      if (error) {
        console.error(error);
        toast.error(`Не удалось загрузить ${f.name}`);
        throw error;
      }
      const { data } = supabase.storage
        .from("support-attachments")
        .getPublicUrl(path);
      out.push({
        url: data.publicUrl,
        path,
        name: f.name,
        type: f.type || "application/octet-stream",
        size: f.size,
      });
    }
    return out;
  };

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isClosed) return;
    const trimmed = body.trim();
    if (!trimmed && pending.length === 0) return;
    if (trimmed.length > 4000) {
      toast.error("Слишком длинное сообщение (максимум 4000 символов)");
      return;
    }
    setSending(true);
    try {
      const attachments = await uploadAll();
      const { error } = await supabase.from("support_messages").insert({
        ticket_id: id,
        sender: "user",
        body: trimmed,
        attachments,
      });
      if (error) throw error;
      setBody("");
      setPending([]);
    } catch (err) {
      console.error(err);
      toast.error("Не удалось отправить сообщение");
    } finally {
      setSending(false);
    }
  };

  const onClose = async () => {
    setClosing(true);
    const { error } = await supabase
      .from("support_tickets")
      .update({ status: "closed", updated_at: new Date().toISOString(), closed_by_kind: "client", closed_by_user_id: null } as never)
      .eq("id", id);
    setClosing(false);
    if (error) {
      console.error(error);
      toast.error("Не удалось закрыть обращение");
      return;
    }
    toast.success("Обращение закрыто");
    setTicket((t) => (t ? { ...t, status: "closed" } : t));
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(chatUrl);
      toast.success("Ссылка скопирована");
    } catch {
      toast.error("Не удалось скопировать");
    }
  };

  const submitRating = async () => {
    if (!ratingValue) return;
    setSubmittingRating(true);
    const { error } = await supabase
      .from("support_tickets")
      .update({
        rating: ratingValue,
        rating_comment: ratingComment.trim() || null,
      })
      .eq("id", id);
    setSubmittingRating(false);
    if (error) {
      console.error(error);
      toast.error("Не удалось сохранить оценку");
      return;
    }
    toast.success("Спасибо за оценку!");
    setTicket((t) =>
      t ? { ...t, rating: ratingValue, rating_comment: ratingComment.trim() || null } : t,
    );
  };


  return (
    <div className="flex h-[100dvh] flex-col bg-gradient-to-br from-slate-50 to-slate-100 text-slate-900 px-3 py-3 sm:px-6 sm:py-6">
      <div className="mx-auto flex w-full max-w-2xl flex-1 min-h-0 flex-col gap-3">
        {/* Pinned link bar above the chat plate */}
        {ticketExists === true && (
          <div className="shrink-0 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-blue-800">
            <div className="flex items-start gap-2.5">
              <Link2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="text-sm font-medium leading-relaxed">
                  Сохраните ссылку на этот чат — по ней вы вернётесь сюда и увидите ответ поддержки.
                </div>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-md bg-white/80 px-3 py-2 text-sm text-slate-900">
                    {chatUrl}
                  </code>
                  <Button
                    type="button"
                    size="default"
                    onClick={copyLink}
                    className="h-9 shrink-0 gap-1.5 rounded-xl text-sm border border-slate-200 bg-white text-slate-800 hover:bg-blue-50 hover:text-blue-900 shadow-sm"
                  >
                    <Copy className="h-4 w-4" />
                    Копировать
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chat card */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-200/70 ring-1 ring-slate-200/80">
          {/* top accent bar */}
          <div className="h-1.5 w-full bg-blue-800" />

          {/* Header */}
          <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <div className="truncate text-lg font-bold text-slate-900">
                Поддержка wharp
              </div>
              <div className="text-mono text-[11px] uppercase tracking-widest text-slate-500">
                обращение #{id.slice(0, 8)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isClosed ? (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs uppercase tracking-wider text-slate-600">
                  завершено
                </span>
              ) : ticketExists ? (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="gap-1.5 rounded-xl"
                    >
                      <LockKeyhole className="h-4 w-4" />
                      Закрыть обращение
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="rounded-2xl border-slate-200 bg-white">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-slate-900">Закрыть обращение?</AlertDialogTitle>
                      <AlertDialogDescription className="text-slate-500">
                        После закрытия отправка сообщений будет невозможна.
                        Если проблема вернётся — создайте новое обращение.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900">
                        Отмена
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={onClose}
                        disabled={closing}
                        className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {closing ? "Закрываем…" : "Закрыть"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : null}
            </div>
          </header>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 min-h-0 overflow-y-auto bg-slate-50/60 px-3 py-4 sm:px-5"
          >
            <div className="space-y-2">

              {ticketExists === false ? (
                <div className="mx-auto mt-12 max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center">
                  <p className="text-slate-500">
                    Обращение не найдено. Возможно, ссылка повреждена.
                  </p>
                  <Button
                    className="mt-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-700/25"
                    onClick={() => navigate({ to: "/support", search: { client: undefined, service: "wharp" } })}
                  >
                    Создать новое
                  </Button>
                </div>
              ) : messages === null ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Загрузка…
                </p>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  Напиши первое сообщение — оператор скоро ответит.
                </p>
              ) : (
                messages.map((m, idx) => {
                  const prev = messages[idx - 1];
                  const grouped = prev && prev.sender === m.sender;
                  const atts = Array.isArray(m.attachments)
                    ? m.attachments
                    : [];
                  const isUser = m.sender === "user";
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        "flex",
                        isUser ? "justify-end" : "justify-start",
                        grouped ? "mt-0.5" : "mt-3",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[78%] rounded-2xl px-3.5 py-2 shadow-sm",
                          isUser
                            ? "rounded-br-md bg-blue-700 text-white"
                            : "rounded-bl-md bg-white text-slate-900 border border-slate-200",
                        )}
                      >
                        {atts.length > 0 && (
                          <div
                            className={cn(
                              "mb-1.5 space-y-1.5",
                              m.body ? "" : "mb-0",
                            )}
                          >
                            {atts.map((a, i) => {
                              const url = attachmentUrls[a.path ?? a.url] ?? attachmentUrls[a.url] ?? a.url;
                              return a.type.startsWith("image/") ? (
                                <a
                                  key={i}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block overflow-hidden rounded-xl"
                                >
                                  <img
                                    src={url}
                                    alt={a.name}
                                    className="max-h-72 w-full object-cover"
                                    loading="lazy"
                                  />
                                </a>
                              ) : (
                                <a
                                  key={i}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={cn(
                                    "flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs",
                                    isUser
                                      ? "bg-white/15 hover:bg-white/25"
                                      : "bg-slate-50 hover:bg-slate-100",
                                  )}
                                >
                                  <FileText className="h-4 w-4 shrink-0" />
                                  <span className="truncate">{a.name}</span>
                                </a>
                              );
                            })}
                          </div>
                        )}
                        {m.body && (
                          <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
                            {m.body}
                          </div>
                        )}
                        <div
                          className={cn(
                            "mt-1 flex items-center justify-end gap-1 text-[11px]",
                            isUser
                              ? "text-white/70"
                              : "text-slate-500",
                          )}
                        >
                          {formatTime(m.created_at)}
                          {isUser && <Check className="h-3 w-3" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          {/* Composer */}
          {ticketExists && (
            <div className="border-t border-slate-200 bg-white px-3 py-3 sm:px-5">
              <form onSubmit={onSend}>
                {isClosed ? (
                  hasRating ? (
                    <div className="rounded-2xl bg-slate-50 px-4 py-3 text-center text-sm text-slate-500">
                      <div className="mb-1 flex items-center justify-center gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={cn(
                              "h-5 w-5",
                              n <= (ticket?.rating ?? 0)
                                ? "fill-yellow-400 text-yellow-400"
                                : "text-slate-400",
                            )}
                          />
                        ))}
                      </div>
                      Спасибо за оценку!{" "}
                      <Link
                        to="/support"
                        search={{ client: undefined, service: "wharp" }}
                        className="font-medium text-slate-900 underline underline-offset-4"
                      >
                        Создать новое
                      </Link>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4">
                      <div className="text-center text-sm font-medium text-slate-900">
                        Оцените работу поддержки
                      </div>
                      <div className="mt-3 flex items-center justify-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onMouseEnter={() => setRatingHover(n)}
                            onMouseLeave={() => setRatingHover(0)}
                            onClick={() => setRatingValue(n)}
                            className="rounded-md p-1 transition-transform hover:scale-110"
                            aria-label={`${n} из 5`}
                          >
                            <Star
                              className={cn(
                                "h-8 w-8 transition-colors",
                                n <= (ratingHover || ratingValue)
                                  ? "fill-yellow-400 text-yellow-400"
                                  : "text-slate-400",
                              )}
                            />
                          </button>
                        ))}
                      </div>
                      <Textarea
                        value={ratingComment}
                        onChange={(e) => setRatingComment(e.target.value)}
                        maxLength={1000}
                        rows={2}
                        placeholder="Комментарий (необязательно)"
                        className="mt-3 resize-none rounded-xl bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:ring-0 focus-visible:ring-1 focus-visible:ring-blue-700/20"
                      />
                      <div className="mt-3 flex justify-center">
                        <Button
                          type="button"
                          onClick={submitRating}
                          disabled={!ratingValue || submittingRating}
                          className="rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-700/25 transition-all"
                        >
                          {submittingRating ? "Отправляем…" : "Отправить оценку"}
                        </Button>
                      </div>
                      <div className="mt-3 text-center text-xs text-slate-500">
                        или{" "}
                        <Link
                          to="/support"
                          search={{ client: undefined, service: "wharp" }}
                          className="font-medium text-slate-900 underline underline-offset-4"
                        >
                          создать новое обращение
                        </Link>
                      </div>
                    </div>
                  )
                ) : (

                  <>
                    {pending.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-2">
                        {pending.map((f, i) => {
                          const isImg = f.type.startsWith("image/");
                          const url = isImg ? URL.createObjectURL(f) : null;
                          return (
                            <div
                              key={i}
                              className="group relative flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-2 pr-7 text-xs"
                            >
                              {isImg && url ? (
                                <img
                                  src={url}
                                  alt={f.name}
                                  className="h-8 w-8 rounded-md object-cover"
                                />
                              ) : (
                                <FileText className="h-4 w-4 text-slate-500" />
                              )}
                              <span className="max-w-[140px] truncate">
                                {f.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => removePending(i)}
                                className="absolute right-1 top-1 rounded-full p-0.5 text-slate-500 hover:bg-white hover:text-slate-900"
                                aria-label="Убрать"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    <div className="flex items-center gap-2 rounded-3xl border border-slate-200 bg-slate-50 px-2 py-1.5">
                      <input
                        ref={fileRef}
                        type="file"
                        multiple
                        accept="image/*,application/pdf,.doc,.docx,.txt,.zip,.log"
                        className="hidden"
                        onChange={(e) => onPickFiles(e.target.files)}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => fileRef.current?.click()}
                        className="h-10 w-10 shrink-0 rounded-full text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                        aria-label="Прикрепить файл"
                      >
                        <Paperclip className="h-5 w-5" />
                      </Button>
                      <textarea
                        ref={textareaRef}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            onSend(e as unknown as React.FormEvent);
                          }
                        }}
                        onPaste={(e) => {
                          const f = e.clipboardData?.files;
                          if (f && f.length > 0) {
                            e.preventDefault();
                            onPickFiles(f);
                          }
                        }}
                        maxLength={4000}
                        placeholder="Сообщение"
                        rows={1}
                        className="max-h-40 min-h-[24px] flex-1 resize-none border-0 bg-transparent px-1 py-0 text-base leading-5 text-slate-900 placeholder:text-slate-400 shadow-none focus-visible:outline-none focus-visible:ring-0"
                      />
                      <Button
                        type="submit"
                        disabled={
                          sending || (!body.trim() && pending.length === 0)
                        }
                        className="h-10 shrink-0 rounded-xl px-5 text-sm bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-700/25 transition-all font-bold"
                        aria-label="Отправить"
                      >
                        {sending ? (
                          <ImageIcon className="h-4 w-4 animate-pulse" />
                        ) : (
                          "Отправить"
                        )}
                      </Button>
                    </div>

                  </>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
