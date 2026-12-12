import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Send,
  FileText,
  LockKeyhole,
  Star,
  Clock,
  Zap,
  Settings as SettingsIcon,
  Paperclip,
  X,
  Copy,
  History,
  CreditCard,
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
import { formatMskSmart, formatMskTime } from "@/lib/time";
import { useServerFn } from "@tanstack/react-start";
import {
  relayOperatorMessage,
  relayTicketClosed,
  reopenTicket,
  sendHitPaymentLink,
} from "@/lib/telegram.functions";
import { resolveTicketAttachmentUrls } from "@/lib/attachments.functions";
import { listStaffBasic, reassignTicketOperator, type StaffBasic } from "@/lib/users.functions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserCircle2 } from "lucide-react";
import { ExternalDbPanel } from "@/components/external-db-panel";

export const Route = createFileRoute("/admin/tickets/$id")({
  component: OperatorChat,
});

type Attachment = { url: string; path?: string; name: string; type: string; size: number };

type Message = {
  id: string;
  ticket_id: string;
  sender: string;
  body: string;
  attachments: Attachment[] | null;
  created_at: string;
};

import { formatClientId, parseService } from "@/lib/services";

type Ticket = {
  id: string;
  subject: string | null;
  topic: string | null;
  status: string;
  created_at: string;
  closed_at: string | null;
  first_response_at: string | null;
  operator_id: string | null;
  rating: number | null;
  rating_comment: string | null;
  client_id: string | null;
  service: string;
  source: string;
  telegram_chat_id: number | null;
  telegram_user_id: number | null;
  telegram_username: string | null;
  telegram_bot: string | null;
  closed_by_kind: string | null;
  closed_by_user_id: string | null;
  ai_handed_off?: boolean | null;
  ai_handoff_reason?: string | null;
  ai_summary?: string | null;
};

type QuickReply = {
  id: string;
  title: string;
  body: string;
  is_global: boolean;
  created_by: string | null;
  sort_order: number;
  attachments: Attachment[] | null;
};

function OperatorChat() {
  const { id } = Route.useParams();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const [replies, setReplies] = useState<QuickReply[]>([]);
  const [showReplies, setShowReplies] = useState(false);
  const [pending, setPending] = useState<File[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [canSeeAll, setCanSeeAll] = useState<boolean | null>(null);
  const [staff, setStaff] = useState<Map<string, StaffBasic>>(new Map());
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const loadStaff = useServerFn(listStaffBasic);
  const reassignFn = useServerFn(reassignTicketOperator);
  const [reassigning, setReassigning] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 320) + "px";
  }, [body]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? null;
      setMeId(uid);
      if (!uid) {
        setCanSeeAll(false);
        return;
      }
      const [{ data: roles }, { data: flags }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase.from("user_flags").select("is_senior").eq("user_id", uid).maybeSingle(),
      ]);
      const isAdmin = (roles ?? []).some((r) => r.role === "admin");
      setCanSeeAll(isAdmin || !!flags?.is_senior);
    })();
    (async () => {
      try {
        const list = await loadStaff();
        setStaff(new Map(list.map((s) => [s.id, s])));
      } catch {
        /* ignore */
      }
    })();
  }, [loadStaff]);

  const forbidden =
    ticket !== null &&
    canSeeAll === false &&
    meId !== null &&
    ticket.status !== "closed" &&
    ticket.operator_id !== null &&
    ticket.operator_id !== meId;

  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const MAX_FILES = 5;

  const isClosed = ticket?.status === "closed";
  const isTelegram = ticket?.source === "telegram";

  const relayToTg = useServerFn(relayOperatorMessage);
  const relayClosedToTg = useServerFn(relayTicketClosed);
  const reopenFn = useServerFn(reopenTicket);
  const sendPaymentLinkFn = useServerFn(sendHitPaymentLink);
  const [sendingPayLink, setSendingPayLink] = useState(false);
  const sendPaymentLink = async () => {
    if (!ticket || sendingPayLink) return;
    setSendingPayLink(true);
    try {
      const r = await sendPaymentLinkFn({ data: { ticketId: ticket.id } });
      if (r.ok) toast.success("Ссылка на оплату отправлена клиенту");
      else toast.error("Не удалось отправить ссылку на оплату");
    } catch {
      toast.error("Не удалось отправить ссылку на оплату");
    } finally {
      setSendingPayLink(false);
    }
  };
  const resolveAttachmentUrls = useServerFn(resolveTicketAttachmentUrls);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: t } = await supabase
        .from("support_tickets")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (cancelled || !t) return;
      setTicket(t as Ticket);
      // Сотрудник открыл переданное обращение — ИИ перестаёт отвечать клиенту в нём.
      const tt = t as {
        status?: string;
        ai_handed_off?: boolean | null;
        ai_active?: boolean | null;
      };
      if (tt.status === "open" && tt.ai_handed_off && tt.ai_active) {
        void supabase
          .from("support_tickets")
          .update({ ai_active: false } as never)
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.error("[ai] не удалось отметить открытие обращения", error);
          });
      }
      const { data: m } = await supabase
        .from("support_messages")
        .select("id, ticket_id, sender, body, attachments, created_at")
        .eq("ticket_id", id)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      setMessages((m ?? []) as Message[]);
    })();

    const ch = supabase
      .channel(`op:${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
          filter: `ticket_id=eq.${id}`,
        },
        (p) => {
          setMessages((prev) => {
            const m = p.new as Message;
            if (!prev) return [m];
            if (prev.some((x) => x.id === m.id)) return prev;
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
        (p) => setTicket(p.new as Ticket),
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [id]);

  // Load quick replies (только для сервиса этого тикета)
  const loadReplies = useCallback(async () => {
    if (!ticket?.service) return;
    const { data } = await supabase
      .from("quick_replies")
      .select("id,title,body,is_global,created_by,sort_order,attachments")
      .eq("service", ticket.service)
      .order("is_global", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    setReplies((data ?? []) as QuickReply[]);
  }, [ticket?.service]);

  useEffect(() => {
    loadReplies();
    const ch = supabase
      .channel("quick-replies-op")
      .on("postgres_changes", { event: "*", schema: "public", table: "quick_replies" }, () =>
        loadReplies(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadReplies]);

  useEffect(() => {
    const el = bottomRef.current;
    if (!el) return;
    // Скроллим только внутри контейнера сообщений, не двигая всю страницу
    const scrollParent = el.closest(".overflow-y-auto") as HTMLElement | null;
    if (scrollParent) {
      scrollParent.scrollTo({ top: scrollParent.scrollHeight, behavior: "smooth" });
    }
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
    const next: File[] = [...pending];
    for (const f of Array.from(files)) {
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
        toast.error(`Не удалось загрузить ${f.name}`);
        throw error;
      }
      const { data } = supabase.storage.from("support-attachments").getPublicUrl(path);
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

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (isClosed) return;
    if (!trimmed && pending.length === 0) return;
    if (trimmed.length > 4000) {
      toast.error("Слишком длинное сообщение");
      return;
    }
    setSending(true);
    try {
      const attachments = await uploadAll();
      const { error } = await supabase.from("support_messages").insert({
        ticket_id: id,
        sender: "operator",
        body: trimmed,
        attachments,
      });
      if (error) throw error;
      if (isTelegram) {
        relayToTg({ data: { ticketId: id, body: trimmed, attachments } }).catch((err) =>
          console.error("[tg relay]", err),
        );
      }
      setBody("");
      setPending([]);
    } catch {
      toast.error("Не удалось отправить");
    } finally {
      setSending(false);
    }
  };

  const sendQuick = async (reply: QuickReply) => {
    if (isClosed || sending) return;
    setShowReplies(false);
    setSending(true);
    const attachments = Array.isArray(reply.attachments) ? reply.attachments : [];
    const { error } = await supabase.from("support_messages").insert({
      ticket_id: id,
      sender: "operator",
      body: reply.body,
      attachments,
    });
    setSending(false);
    if (error) {
      toast.error("Не удалось отправить");
      return;
    }
    if (isTelegram) {
      relayToTg({ data: { ticketId: id, body: reply.body, attachments } }).catch((err) =>
        console.error("[tg relay]", err),
      );
    }
  };

  const insertQuick = (reply: QuickReply) => {
    setShowReplies(false);
    setBody((b) => (b ? `${b}\n${reply.body}` : reply.body));
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const close = async () => {
    setClosing(true);
    const { data: sess } = await supabase.auth.getUser();
    const uid = sess.user?.id ?? null;
    const { error } = await supabase
      .from("support_tickets")
      .update({
        status: "closed",
        updated_at: new Date().toISOString(),
        closed_by_kind: "operator",
        closed_by_user_id: uid,
        ...(ticket?.operator_id ? {} : { operator_id: uid }),
      } as never)
      .eq("id", id);
    setClosing(false);
    if (error) {
      toast.error("Не удалось закрыть");
      return;
    }
    toast.success("Обращение закрыто");
    if (isTelegram) {
      relayClosedToTg({ data: { ticketId: id } }).catch((err) =>
        console.error("[tg close relay]", err),
      );
    }
  };

  const reopen = async () => {
    setClosing(true);
    try {
      const res = await reopenFn({ data: { ticketId: id } });
      if (!res?.ok) {
        if (res?.reason === "newer_exists") {
          toast.error("Нельзя открыть заново: пользователь уже создал новое обращение");
        } else {
          toast.error("Не удалось открыть заново");
        }
        return;
      }
      toast.success("Обращение открыто заново");
    } catch (err) {
      console.error("[reopen]", err);
      toast.error("Не удалось открыть заново");
    } finally {
      setClosing(false);
    }
  };

  if (!ticket) {
    return <p className="text-muted-foreground">Загрузка…</p>;
  }

  if (forbidden) {
    return (
      <div className="max-w-md mx-auto mt-10 rounded-2xl border border-border bg-card p-6 text-center space-y-2">
        <div className="text-lg font-semibold">Тикет закреплён за другим оператором</div>
        <p className="text-sm text-muted-foreground">
          Обратитесь к старшему оператору или администратору, если нужен доступ.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-3 sm:gap-4">
      <div className="lg:order-2 contents lg:block">
        <aside className="rounded-2xl bg-card border border-border p-3 sm:p-4 grid grid-cols-2 lg:grid-cols-1 gap-x-3 gap-y-3 sm:gap-y-4 h-fit">
          <div className="col-span-2 lg:col-span-1">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1">
              <UserCircle2 className="h-3 w-3" /> Оператор
            </div>
            {canSeeAll && !isClosed ? (
              <Select
                value={ticket.operator_id ?? "__none"}
                disabled={reassigning}
                onValueChange={async (v) => {
                  const next = v === "__none" ? null : v;
                  if (next === ticket.operator_id) return;
                  setReassigning(true);
                  try {
                    await reassignFn({ data: { ticket_id: ticket.id, new_operator: next } });
                    setTicket((prev) => (prev ? { ...prev, operator_id: next } : prev));
                    toast.success("Оператор обновлён");
                  } catch (e: any) {
                    toast.error(e?.message || "Не удалось назначить");
                  } finally {
                    setReassigning(false);
                  }
                }}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Не назначен" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">— свободен —</SelectItem>
                  {Array.from(staff.values())
                    .sort((a, b) =>
                      (a.display_name || a.email).localeCompare(b.display_name || b.email),
                    )
                    .map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.display_name ? `${s.display_name} · ${s.email}` : s.email}
                        {s.id === meId ? " (вы)" : ""}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            ) : ticket.operator_id ? (
              (() => {
                const s = staff.get(ticket.operator_id);
                const name = s?.display_name || s?.email || `${ticket.operator_id.slice(0, 8)}…`;
                const email = s?.email;
                const mine = ticket.operator_id === meId;
                const label = email && s?.display_name ? `${name} · ${email}` : name;
                return (
                  <Badge
                    variant={mine ? "default" : "secondary"}
                    className="max-w-full truncate"
                    title={label}
                  >
                    {mine ? `Вы · ${label}` : label}
                  </Badge>
                );
              })()
            ) : (
              <Badge variant="outline">не назначен</Badge>
            )}
          </div>
          <div className="col-span-2 lg:col-span-1">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
              ID клиента
            </div>
            {ticket.client_id ? (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(ticket.client_id!);
                  toast.success("ID скопирован");
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-info/40 bg-info/10 px-3 py-1.5 font-mono text-xs sm:text-sm font-semibold text-info hover:bg-info/15 transition max-w-full truncate"
                title="Скопировать"
              >
                <span className="truncate">
                  {formatClientId(ticket.client_id, parseService(ticket.service))}
                </span>
                <Copy className="h-3.5 w-3.5 shrink-0" />
              </button>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
          </div>
          {isTelegram && (
            <div className="col-span-2 lg:col-span-1 rounded-lg border border-sky-500/40 bg-sky-500/10 p-2.5">
              <div className="text-xs uppercase tracking-wider text-sky-600 dark:text-sky-300 mb-1.5 font-semibold">
                Telegram • {ticket.telegram_bot ?? "—"}
              </div>
              <div className="space-y-1 text-xs">
                {ticket.telegram_username && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Username</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`@${ticket.telegram_username}`);
                        toast.success("Username скопирован");
                      }}
                      className="inline-flex items-center gap-1 font-mono truncate hover:text-sky-600 dark:hover:text-sky-300 transition"
                      title="Скопировать"
                    >
                      <span className="truncate">@{ticket.telegram_username}</span>
                      <Copy className="h-3 w-3 shrink-0" />
                    </button>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">User ID</span>
                  <div className="inline-flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (ticket.telegram_user_id == null) return;
                        navigator.clipboard.writeText(String(ticket.telegram_user_id));
                        toast.success("TG ID скопирован");
                      }}
                      className="inline-flex items-center gap-1 font-mono hover:text-sky-600 dark:hover:text-sky-300 transition"
                      title="Скопировать"
                    >
                      <span>{ticket.telegram_user_id ?? "—"}</span>
                      {ticket.telegram_user_id != null && <Copy className="h-3 w-3 shrink-0" />}
                    </button>
                    {ticket.telegram_user_id != null && (
                      <Link
                        to="/admin/users/tg/$tgId"
                        params={{ tgId: String(ticket.telegram_user_id) }}
                        className="inline-flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-300 hover:underline"
                        title="История тикетов этого пользователя"
                      >
                        <History className="h-3 w-3" /> история
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          {isTelegram && ticket.telegram_bot === "hit" && ticket.telegram_user_id != null && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={sendPaymentLink}
              disabled={sendingPayLink}
              className="col-span-2 lg:col-span-1 w-full justify-center gap-2 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 h-auto whitespace-normal py-2"
            >
              <CreditCard className="h-4 w-4 shrink-0" />
              {sendingPayLink ? "Отправляем…" : "Отправить клиенту ссылку на оплату"}
            </Button>
          )}
          {isTelegram && ticket.telegram_user_id != null && (
            <ExternalDbPanel ticketId={ticket.id} telegramUserId={ticket.telegram_user_id} />
          )}
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Тема</div>
            <div className="text-sm">{ticket.topic ?? "—"}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
              Статус
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={isClosed ? "secondary" : "default"}>
                {isClosed ? "закрыт" : "открыт"}
              </Badge>
              {ticket.ai_handed_off && (
                <Badge
                  variant="outline"
                  className="border-amber-500/50 text-amber-600 dark:text-amber-300"
                >
                  После общения с ИИ
                </Badge>
              )}
            </div>
            {ticket.ai_handed_off && ticket.ai_handoff_reason && (
              <div className="text-xs text-muted-foreground mt-1">{ticket.ai_handoff_reason}</div>
            )}
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Создан
            </div>
            <div className="text-sm tabular-nums">{formatMskSmart(ticket.created_at)}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Первый ответ
            </div>
            <div className="text-sm tabular-nums">
              {ticket.first_response_at ? formatMskSmart(ticket.first_response_at) : "—"}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Закрыт
            </div>
            <div className="text-sm tabular-nums">
              {ticket.closed_at ? formatMskSmart(ticket.closed_at) : "—"}
            </div>
            {isClosed && (
              <div className="text-xs text-muted-foreground mt-1">
                {ticket.closed_by_kind === "auto"
                  ? "автоматически (36 ч без ответа)"
                  : ticket.closed_by_kind === "client"
                    ? "клиентом"
                    : ticket.closed_by_kind === "operator"
                      ? (() => {
                          const uid = ticket.closed_by_user_id;
                          if (!uid) return "оператором";
                          const s = staff.get(uid);
                          const name = s?.display_name || s?.email || `${uid.slice(0, 8)}…`;
                          return `оператором: ${uid === meId ? "Вы · " : ""}${name}`;
                        })()
                      : "—"}
              </div>
            )}
          </div>
          {ticket.rating ? (
            <div className="col-span-2 lg:col-span-1">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
                Оценка
              </div>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={cn(
                      "h-4 w-4",
                      i < ticket.rating!
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground",
                    )}
                  />
                ))}
              </div>
              {ticket.rating_comment && (
                <p className="mt-2 text-xs text-muted-foreground italic">
                  "{ticket.rating_comment}"
                </p>
              )}
            </div>
          ) : isClosed ? (
            <p className="text-xs text-muted-foreground col-span-2 lg:col-span-1">
              Клиент ещё не оценил работу
            </p>
          ) : null}
          <Link
            to="/admin/settings"
            className="hidden lg:flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <SettingsIcon className="h-3 w-3" />
            Настроить быстрые ответы
          </Link>
        </aside>
      </div>
      <div className="lg:order-1 rounded-2xl bg-card border border-border flex flex-col h-[calc(100dvh-90px)] sm:h-[calc(100dvh-110px)] overflow-hidden">
        <header className="flex items-center justify-between gap-2 sm:gap-3 border-b border-border px-3 sm:px-4 py-2.5 sm:py-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/admin"
              className="text-muted-foreground hover:text-foreground shrink-0"
              aria-label="Назад"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="min-w-0">
              <div className="font-semibold truncate text-sm sm:text-base">
                {ticket.subject || ticket.topic || "Без темы"}
              </div>
              <div className="text-[11px] text-muted-foreground font-mono truncate">
                #{ticket.id.slice(0, 8)} • {formatMskSmart(ticket.created_at)}
              </div>
            </div>
          </div>
          {!isClosed ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-1.5 shrink-0 px-2 sm:px-3">
                  <LockKeyhole className="h-4 w-4" />
                  <span className="hidden sm:inline">Закрыть</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Закрыть обращение?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Клиент увидит форму оценки. После закрытия переписка только для чтения.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Отмена</AlertDialogCancel>
                  <AlertDialogAction onClick={close} disabled={closing}>
                    {closing ? "…" : "Закрыть"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Badge variant="secondary" className="hidden sm:inline-flex">
                завершено
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={reopen}
                disabled={closing}
                className="gap-1.5 px-2 sm:px-3"
              >
                {closing ? (
                  "…"
                ) : (
                  <>
                    <span className="sm:hidden">Открыть</span>
                    <span className="hidden sm:inline">Открыть заново</span>
                  </>
                )}
              </Button>
            </div>
          )}
        </header>

        {ticket.ai_handed_off && ticket.ai_summary && (
          <div className="shrink-0 border-b border-violet-500/30 bg-violet-500/10 px-3 sm:px-4 py-2.5">
            <div className="text-xs font-medium uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Кратко от ИИ — что уже обсудили с клиентом
            </div>
            <div className="mt-1 text-sm whitespace-pre-wrap">{ticket.ai_summary}</div>
            {ticket.ai_handoff_reason && (
              <div className="mt-1 text-xs text-muted-foreground">
                Почему передано: {ticket.ai_handoff_reason}
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain bg-muted/20 px-3 sm:px-4 py-3 sm:py-4">
          <div className="space-y-2">
            {messages === null ? (
              <p className="text-center text-sm text-muted-foreground py-10">Загрузка…</p>
            ) : messages.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-10">Нет сообщений</p>
            ) : (
              messages.map((m, idx) => {
                const prev = messages[idx - 1];
                const grouped = prev && prev.sender === m.sender;
                const mine = m.sender === "operator";
                const atts = Array.isArray(m.attachments) ? m.attachments : [];
                return (
                  <div
                    key={m.id}
                    className={cn(
                      "flex",
                      mine ? "justify-end" : "justify-start",
                      grouped ? "mt-0.5" : "mt-3",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2 shadow-sm",
                        mine
                          ? "rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-bl-md bg-background text-foreground",
                      )}
                    >
                      {atts.length > 0 && (
                        <div className={cn("space-y-1.5", m.body ? "mb-1.5" : "")}>
                          {atts.map((a, i) => {
                            const url =
                              attachmentUrls[a.path ?? a.url] ?? attachmentUrls[a.url] ?? a.url;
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
                                  mine
                                    ? "bg-primary-foreground/15 hover:bg-primary-foreground/25"
                                    : "bg-muted hover:bg-muted/70",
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
                          "mt-1 text-[11px] tabular-nums",
                          mine ? "text-primary-foreground/70 text-right" : "text-muted-foreground",
                        )}
                      >
                        {formatMskTime(m.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>
        </div>

        {!isClosed ? (
          <div className="border-t border-border relative">
            {showReplies && (
              <QuickRepliesPanel
                replies={replies}
                onSend={sendQuick}
                onInsert={insertQuick}
                onClose={() => setShowReplies(false)}
              />
            )}
            <form onSubmit={send} className="p-3 space-y-2">
              {pending.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {pending.map((f, i) => {
                    const isImg = f.type.startsWith("image/");
                    const url = isImg ? URL.createObjectURL(f) : null;
                    return (
                      <div
                        key={i}
                        className="group relative flex items-center gap-2 rounded-xl border border-border bg-muted/50 py-1.5 pl-2 pr-7 text-xs"
                      >
                        {isImg && url ? (
                          <img src={url} alt={f.name} className="h-8 w-8 rounded-md object-cover" />
                        ) : (
                          <FileText className="h-4 w-4 text-muted-foreground" />
                        )}
                        <span className="max-w-[140px] truncate">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => removePending(i)}
                          className="absolute right-1 top-1 rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                          aria-label="Убрать"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex items-end gap-2">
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
                  variant="outline"
                  size="icon"
                  onClick={() => setShowReplies((v) => !v)}
                  className="h-10 w-10 shrink-0"
                  aria-label="Быстрые ответы"
                  title="Быстрые ответы"
                >
                  <Zap className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => fileRef.current?.click()}
                  className="h-10 w-10 shrink-0"
                  aria-label="Прикрепить файл"
                  title="Прикрепить файл"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Textarea
                  ref={textareaRef}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    const el = e.currentTarget;
                    el.style.height = "auto";
                    el.style.height = Math.min(el.scrollHeight, 320) + "px";
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(e as unknown as React.FormEvent);
                    }
                  }}
                  onPaste={(e) => {
                    const f = e.clipboardData?.files;
                    if (f && f.length > 0) {
                      e.preventDefault();
                      onPickFiles(f);
                    }
                  }}
                  placeholder="Ответ клиенту…"
                  rows={1}
                  maxLength={4000}
                  className="resize-none min-h-[40px] max-h-80 text-base flex-1 overflow-y-auto"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={sending || (!body.trim() && pending.length === 0)}
                  className="h-10 w-10 sm:w-auto sm:px-4 sm:gap-1.5 shrink-0"
                  aria-label="Отправить"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Отправить</span>
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="border-t border-border p-4 text-center text-sm text-muted-foreground">
            Обращение завершено
          </div>
        )}
      </div>
    </div>
  );
}

function QuickRepliesPanel({
  replies,
  onSend,
  onInsert,
  onClose,
}: {
  replies: QuickReply[];
  onSend: (r: QuickReply) => void;
  onInsert: (r: QuickReply) => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute bottom-full left-0 right-0 mx-3 mb-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover shadow-lg">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border sticky top-0 bg-popover">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Быстрые ответы
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin/settings" className="text-xs text-primary hover:underline">
            Настроить
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            ✕
          </button>
        </div>
      </div>
      {replies.length === 0 ? (
        <div className="p-4 text-center text-sm text-muted-foreground">
          Нет быстрых ответов.{" "}
          <Link to="/admin/settings" className="text-primary hover:underline">
            Создать
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {replies.map((r) => (
            <li key={r.id} className="group flex items-start gap-2 px-3 py-2 hover:bg-muted/50">
              <button
                type="button"
                onClick={() => onSend(r)}
                className="flex-1 text-left min-w-0"
                title="Отправить сразу"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">{r.title}</span>
                  {r.is_global && (
                    <Badge variant="outline" className="text-[9px] py-0 h-4">
                      общий
                    </Badge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground line-clamp-1">{r.body}</div>
              </button>
              <button
                type="button"
                onClick={() => onInsert(r)}
                className="text-[11px] text-muted-foreground hover:text-foreground shrink-0 self-center"
                title="Вставить в поле"
              >
                вставить
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
