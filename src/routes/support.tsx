import { useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { DICTS, DEFAULT_LOCALE } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const locale = DEFAULT_LOCALE;
const d = DICTS[locale];

export const Route = createFileRoute("/support")({
  component: SupportPage,
  head: () => {
    const title = "Поддержка — wharp";
    const description =
      "Создай обращение в поддержку wharp. Опиши вопрос — оператор ответит в чате по уникальной ссылке, которую можно открыть в любой момент.";
    const path = "/support";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex, nofollow" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: `https://wharp.pro${path}` },
      ],
      links: [{ rel: "canonical", href: `https://wharp.pro${path}` }],
    };
  },
});

const TOPICS = [
  "Не работает ВПН",
  "Не могу оплатить",
  "Низкая скорость",
  "Не открываются сайты",
  "Не работает YouTube",
  "Проблема с подключением",
  "Другая",
];

function SupportPage() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isOther = topic === "Другая";
  const subject = isOther ? customSubject.trim() : topic;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      toast.error("Опиши, пожалуйста, свой вопрос");
      return;
    }
    if (trimmed.length > 4000) {
      toast.error("Слишком длинное сообщение (максимум 4000 символов)");
      return;
    }
    if (!topic) {
      toast.error("Выбери тему обращения");
      return;
    }
    if (isOther && !subject) {
      toast.error("Укажи тему обращения");
      return;
    }
    setSubmitting(true);
    try {
      const { data: ticket, error: tErr } = await supabase
        .from("support_tickets")
        .insert({ subject: subject.slice(0, 200) || null })
        .select("id")
        .single();
      if (tErr || !ticket) throw tErr ?? new Error("ticket");

      const { error: mErr } = await supabase
        .from("support_messages")
        .insert({ ticket_id: ticket.id, sender: "user", body: trimmed });
      if (mErr) throw mErr;

      navigate({ to: "/support/$id", params: { id: ticket.id } });
    } catch (err) {
      console.error(err);
      toast.error("Не удалось создать обращение. Попробуй ещё раз.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <Link
        to="/"
        className="absolute top-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-muted/50 px-3 py-2 text-sm text-muted-foreground backdrop-blur-sm transition-colors hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        На главную
      </Link>
      <main className="pt-24 pb-16 sm:pt-32 sm:pb-24">
        <section className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">
            / поддержка
          </div>
          <h1 className="text-display mt-5 text-4xl uppercase sm:text-5xl md:text-6xl">
            Новое обращение
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Опиши свой вопрос — мы откроем чат и оператор ответит. Ссылку на
            диалог можно сохранить и вернуться к нему в любой момент.
          </p>

          <form onSubmit={onSubmit} className="mt-10 space-y-6">
            <div className="space-y-3">
              <label className="text-mono text-sm uppercase tracking-widest text-muted-foreground">
                Тема обращения
              </label>
              <Select value={topic} onValueChange={setTopic}>
                <SelectTrigger className="w-full h-14 text-base rounded-xl">
                  <SelectValue placeholder="Выбери тему" />
                </SelectTrigger>
                <SelectContent>
                  {TOPICS.map((t) => (
                    <SelectItem key={t} value={t} className="text-base">
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {isOther && (
              <div className="space-y-3">
                <label className="text-mono text-sm uppercase tracking-widest text-muted-foreground">
                  Своя тема
                </label>
                <Input
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  maxLength={200}
                  placeholder="Опиши кратко проблему"
                  required
                  className="h-14 text-base rounded-xl"
                />
              </div>
            )}
            <div className="space-y-3">
              <label className="text-mono text-sm uppercase tracking-widest text-muted-foreground">
                Сообщение
              </label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={4000}
                rows={6}
                placeholder="Расскажи, что произошло. Чем подробнее — тем быстрее поможем."
                required
                className="text-lg rounded-xl py-3 px-4"
              />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full h-14 text-lg font-semibold rounded-2xl"
            >
              {submitting ? "Создаём…" : "Создать обращение"}
            </Button>
          </form>
        </section>
      </main>
      <Footer d={d} locale={locale} />
    </div>
  );
}
