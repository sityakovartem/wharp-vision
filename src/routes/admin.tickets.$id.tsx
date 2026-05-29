import { useEffect, useRef, useState } from "react";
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
import { formatDistanceToNow, format } from "date-fns";
import { ru } from "date-fns/locale";

export const Route = createFileRoute("/admin/tickets/$id")({
  component: OperatorChat,
});

type Attachment = { url: string; name: string; type: string; size: number };

type Message = {
  id: string;
  ticket_id: string;
  sender: string;
  body: string;
  attachments: Attachment[] | null;
  created_at: string;
};

type Ticket = {
  id: string;
  subject: string | null;
  topic: string | null;
  status: string;
  created_at: string;
  closed_at: string | null;
  first_response_at: string | null;
  rating: number | null;
  rating_comment: string | null;
  client_ref: string | null;
};


function OperatorChat() {
  const { id } = Route.useParams();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isClosed = ticket?.status === "closed";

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
      const { data: m } = await supabase
        .from("support_messages")
        .select("*")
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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || isClosed) return;
    if (trimmed.length > 4000) {
      toast.error("Слишком длинное сообщение");
      return;
    }
    setSending(true);
    const { error } = await supabase.from("support_messages").insert({
      ticket_id: id,
      sender: "operator",
      body: trimmed,
      attachments: [],
    });
    setSending(false);
    if (error) {
      toast.error("Не удалось отправить");
      return;
    }
    setBody("");
  };

  const close = async () => {
    setClosing(true);
    const { error } = await supabase
      .from("support_tickets")
      .update({ status: "closed", updated_at: new Date().toISOString() })
      .eq("id", id);
    setClosing(false);
    if (error) {
      toast.error("Не удалось закрыть");
      return;
    }
    toast.success("Обращение закрыто");
  };

  if (!ticket) {
    return <p className="text-muted-foreground">Загрузка…</p>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
      <div className="rounded-2xl bg-card border border-border flex flex-col h-[calc(100dvh-110px)] overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/admin"
              className="text-muted-foreground hover:text-foreground"
              aria-label="Назад"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="min-w-0">
              <div className="font-semibold truncate">
                {ticket.subject || ticket.topic || "Без темы"}
              </div>
              <div className="text-[11px] text-muted-foreground font-mono">
                #{ticket.id.slice(0, 8)} • открыт{" "}
                {formatDistanceToNow(new Date(ticket.created_at), {
                  addSuffix: true,
                  locale: ru,
                })}
              </div>
            </div>
          </div>
          {!isClosed ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm" className="gap-1.5">
                  <LockKeyhole className="h-4 w-4" />
                  Закрыть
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
            <Badge variant="secondary">завершено</Badge>
          )}
        </header>

        <div className="flex-1 overflow-y-auto bg-muted/20 px-4 py-4">
          <div className="space-y-2">
            {messages === null ? (
              <p className="text-center text-sm text-muted-foreground py-10">Загрузка…</p>
            ) : messages.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-10">Нет сообщений</p>
            ) : (
              messages.map((m, idx) => {
                const prev = messages[idx - 1];
                const grouped = prev && prev.sender === m.sender;
                // From operator perspective: operator messages on the right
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
                        "max-w-[75%] rounded-2xl px-3.5 py-2 shadow-sm",
                        mine
                          ? "rounded-br-md bg-primary text-primary-foreground"
                          : "rounded-bl-md bg-background text-foreground",
                      )}
                    >
                      {atts.length > 0 && (
                        <div className={cn("space-y-1.5", m.body ? "mb-1.5" : "")}>
                          {atts.map((a, i) =>
                            a.type.startsWith("image/") ? (
                              <a
                                key={i}
                                href={a.url}
                                target="_blank"
                                rel="noreferrer"
                                className="block overflow-hidden rounded-xl"
                              >
                                <img
                                  src={a.url}
                                  alt={a.name}
                                  className="max-h-72 w-full object-cover"
                                  loading="lazy"
                                />
                              </a>
                            ) : (
                              <a
                                key={i}
                                href={a.url}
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
                            ),
                          )}
                        </div>
                      )}
                      {m.body && (
                        <div className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
                          {m.body}
                        </div>
                      )}
                      <div
                        className={cn(
                          "mt-1 text-[11px]",
                          mine ? "text-primary-foreground/70 text-right" : "text-muted-foreground",
                        )}
                      >
                        {format(new Date(m.created_at), "HH:mm")}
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
          <form onSubmit={send} className="border-t border-border p-3 flex items-end gap-2">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(e as unknown as React.FormEvent);
                }
              }}
              placeholder="Ответ клиенту…"
              rows={1}
              maxLength={4000}
              className="resize-none min-h-[40px] max-h-40 text-base"
            />
            <Button type="submit" disabled={sending || !body.trim()} className="gap-1.5">
              <Send className="h-4 w-4" />
              Отправить
            </Button>
          </form>
        ) : (
          <div className="border-t border-border p-4 text-center text-sm text-muted-foreground">
            Обращение завершено
          </div>
        )}
      </div>

      <aside className="rounded-2xl bg-card border border-border p-4 space-y-4 h-fit">
        {ticket.client_ref && (
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
              ID клиента
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(ticket.client_ref!);
                toast.success("ID скопирован");
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 font-mono text-sm font-semibold text-primary hover:bg-primary/15 transition"
              title="Скопировать"
            >
              {ticket.client_ref}
            </button>
          </div>
        )}
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Тема</div>
          <div className="text-sm">{ticket.topic ?? "—"}</div>
        </div>

        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Статус</div>
          <Badge variant={isClosed ? "secondary" : "default"}>
            {isClosed ? "закрыт" : "открыт"}
          </Badge>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
            <Clock className="h-3 w-3" /> Первый ответ
          </div>
          <div className="text-sm">
            {ticket.first_response_at
              ? formatDistanceToNow(new Date(ticket.first_response_at), {
                  addSuffix: true,
                  locale: ru,
                })
              : "—"}
          </div>
        </div>
        {ticket.closed_at && (
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Закрыт</div>
            <div className="text-sm">
              {format(new Date(ticket.closed_at), "dd.MM.yyyy HH:mm")}
            </div>
          </div>
        )}
        {ticket.rating ? (
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Оценка</div>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    "h-4 w-4",
                    i < ticket.rating! ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground",
                  )}
                />
              ))}
            </div>
            {ticket.rating_comment && (
              <p className="mt-2 text-xs text-muted-foreground italic">"{ticket.rating_comment}"</p>
            )}
          </div>
        ) : isClosed ? (
          <p className="text-xs text-muted-foreground">Клиент ещё не оценил работу</p>
        ) : null}
      </aside>
    </div>
  );
}
