import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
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
import { toast } from "sonner";

import { parseService, type ServiceKey } from "@/lib/services";

export const Route = createFileRoute("/")({
  component: SupportPage,
  validateSearch: (s: Record<string, unknown>) => {
    const rawClient = s.client ?? s.id;
    const rawService = s.service;

    let service: ServiceKey = "wharp";
    let serviceClient: string | undefined;
    if (typeof rawService === "string") {
      const idx = rawService.indexOf("_");
      const head = idx === -1 ? rawService : rawService.slice(0, idx);
      const tail = idx === -1 ? "" : rawService.slice(idx + 1).trim();
      service = parseService(head, "wharp");
      if (tail) serviceClient = tail;
    } else {
      service = parseService(rawService, "wharp");
    }

    const explicitClient =
      typeof rawClient === "string"
        ? rawClient
        : rawClient != null
        ? String(rawClient)
        : undefined;

    return {
      client: explicitClient ?? serviceClient,
      service,
    };
  },
  head: () => {
    const title = "Поддержка wharp";
    const description =
      "Создайте обращение в поддержку wharp. Опишите вопрос — оператор ответит в чате по уникальной ссылке, которую можно открыть в любой момент.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex, nofollow" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: "https://support.wharp.pro/" },
      ],
      links: [{ rel: "canonical", href: "https://support.wharp.pro/" }],
    };
  },
});

const TOPICS = [
  "Не работает ВПН",
  "Не могу оплатить",
  "Низкая скорость",
  "Не открываются сайты",
  "Не работает YouTube",
  "Не работают соцсети (Instagram, Facebook)",
  "Не работает Telegram",
  "Не работает WhatsApp",
  "Проблема с подключением",
  "Постоянные обрывы соединения",
  "Не подключается на iPhone / iPad",
  "Не подключается на Android",
  "Не подключается на Windows",
  "Не подключается на macOS",
  "Проблема с роутером",
  "Не приходит чек / квитанция",
  "Вернуть деньги",
  "Сменить тариф",
  "Продлить подписку",
  "Перенести подписку на другое устройство",
  "Вопрос по конфиденциальности",
  "Сотрудничество",
  "Другая",
];

function SupportPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const clientRef = (search.client ?? "").trim().slice(0, 100) || null;
  const service = search.service;
  const [topic, setTopic] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [autoCreating, setAutoCreating] = useState(false);

  const isOther = topic === "Другая";
  const subject = isOther ? customSubject.trim() : topic;

  useEffect(() => {
    if (!search.auto) return;
    if (autoCreating) return;
    setAutoCreating(true);
    (async () => {
      try {
        const { data: ticket, error: tErr } = await supabase
          .from("support_tickets")
          .insert({
            subject: "Быстрое обращение",
            topic: "Быстрое обращение",
            client_id: clientRef,
            service,
          })
          .select("id")
          .single();
        if (tErr || !ticket) throw tErr ?? new Error("ticket");
        navigate({ to: "/support/$id", params: { id: ticket.id } });
      } catch (err) {
        console.error(err);
        toast.error("Не удалось создать обращение. Попробуйте ещё раз.");
        setAutoCreating(false);
      }
    })();
  }, [search.auto, clientRef, service, navigate]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      toast.error("Опишите, пожалуйста, свой вопрос");
      return;
    }
    if (trimmed.length > 4000) {
      toast.error("Слишком длинное сообщение (максимум 4000 символов)");
      return;
    }
    if (!topic) {
      toast.error("Выберите тему обращения");
      return;
    }
    if (isOther && !subject) {
      toast.error("Укажите тему обращения");
      return;
    }
    setSubmitting(true);
    try {
      const { data: ticket, error: tErr } = await supabase
        .from("support_tickets")
        .insert({
          subject: subject.slice(0, 200) || null,
          topic: topic.slice(0, 100),
          client_id: clientRef,
          service,
        })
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
      toast.error("Не удалось создать обращение. Попробуйте ещё раз.");
      setSubmitting(false);
    }
  };

  if (autoCreating) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">
            / поддержка
          </div>
          <h1 className="text-display text-2xl uppercase">
            Создаём обращение…
          </h1>
          <p className="text-muted-foreground">
            Подождите, открываем чат с оператором
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground relative">
      <main className="pt-24 pb-16 sm:pt-32 sm:pb-24">
        <section className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="text-mono text-xs uppercase tracking-widest text-primary">
            / поддержка
          </div>
          <h1 className="text-display mt-5 text-4xl uppercase sm:text-5xl md:text-6xl">
            Новое обращение
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            Опишите свой вопрос — мы откроем чат и оператор ответит. Ссылку на
            диалог можно сохранить и вернуться к нему в любой момент.
          </p>

          <form onSubmit={onSubmit} className="mt-10 space-y-6">
            <div className="space-y-3">
              <label className="text-mono text-sm uppercase tracking-widest text-muted-foreground">
                Тема обращения <span className="text-destructive">*</span>
              </label>
              <Select value={topic} onValueChange={setTopic}>
                <SelectTrigger className="w-full h-14 text-base rounded-xl">
                  <SelectValue placeholder="Выберите тему" />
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
                  placeholder="Опишите кратко проблему"
                  className="h-14 text-base rounded-xl"
                />
              </div>
            )}
            <div className="space-y-3">
              <label className="text-mono text-sm uppercase tracking-widest text-muted-foreground">
                Сообщение <span className="text-destructive">*</span>
              </label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={4000}
                rows={6}
                placeholder="Расскажите, что произошло. Чем подробнее — тем быстрее поможем."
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
    </div>
  );
}
