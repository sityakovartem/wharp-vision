import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Nav } from "@/components/wharp/Nav";
import { Footer } from "@/components/wharp/Footer";
import { DICTS, DEFAULT_LOCALE } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const locale = DEFAULT_LOCALE;
const d = DICTS[locale];

type Message = {
  id: string;
  ticket_id: string;
  sender: "user" | "operator";
  body: string;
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

function SupportChatPage() {
  const { id } = Route.useParams();
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [ticketExists, setTicketExists] = useState<boolean | null>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data: ticket } = await supabase
        .from("support_tickets")
        .select("id")
        .eq("id", id)
        .maybeSingle();
      if (cancelled) return;
      if (!ticket) {
        setTicketExists(false);
        return;
      }
      setTicketExists(true);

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
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    if (trimmed.length > 4000) {
      toast.error("Слишком длинное сообщение (максимум 4000 символов)");
      return;
    }
    setSending(true);
    const { error } = await supabase
      .from("support_messages")
      .insert({ ticket_id: id, sender: "user", body: trimmed });
    setSending(false);
    if (error) {
      console.error(error);
      toast.error("Не удалось отправить сообщение");
      return;
    }
    setBody("");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Не удалось скопировать ссылку");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav d={d} locale={locale} />
      <main className="pt-24 pb-16 sm:pt-32 sm:pb-24">
        <section className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-mono text-xs uppercase tracking-widest text-primary">
                / диалог
              </div>
              <h1 className="text-display mt-3 text-3xl uppercase sm:text-4xl">
                Чат с поддержкой
              </h1>
            </div>
            <Link
              to="/support"
              className="text-mono text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              + новое
            </Link>
          </div>

          {ticketExists === false ? (
            <div className="mt-10 rounded-2xl border border-border p-6">
              <p className="text-muted-foreground">
                Обращение не найдено. Возможно, ссылка повреждена.
              </p>
              <Link to="/support" className="mt-4 inline-block">
                <Button>Создать новое обращение</Button>
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-center gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Сохрани ссылку, чтобы вернуться к диалогу
                  </div>
                  <div className="mt-1 truncate text-sm">
                    {typeof window !== "undefined" ? window.location.href : ""}
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={copyLink}>
                  {copied ? "Скопировано" : "Копировать"}
                </Button>
              </div>

              <div className="mt-6 min-h-[300px] space-y-3 rounded-2xl border border-border p-4 sm:p-6">
                {messages === null ? (
                  <p className="text-sm text-muted-foreground">Загрузка…</p>
                ) : messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Сообщений пока нет.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "flex",
                        m.sender === "user" ? "justify-end" : "justify-start",
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-relaxed",
                          m.sender === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground",
                        )}
                      >
                        <div className="text-mono mb-1 text-[10px] uppercase tracking-widest opacity-70">
                          {m.sender === "user" ? "Ты" : "Оператор"}
                        </div>
                        {m.body}
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={onSend} className="mt-4 space-y-3">
                <Textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  maxLength={4000}
                  rows={3}
                  placeholder="Напиши сообщение…"
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={sending || !body.trim()}>
                    {sending ? "Отправляем…" : "Отправить"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </section>
      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
