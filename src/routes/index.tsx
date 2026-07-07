import { useEffect, useState, useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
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
import {
  Headset,
  ListChecks,
  MessageSquareText,
  Clock,
  Send,
} from "lucide-react";

import { parseService, SERVICE_LABELS, type ServiceKey } from "@/lib/services";
import { getTopicCounts } from "@/lib/topics.functions";
import { TOPICS } from "@/lib/topics";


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
    const title = "Поддержка";
    const description =
      "Создайте обращение в поддержку. Опишите вопрос — оператор ответит в чате по уникальной ссылке, которую можно открыть в любой момент.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex, nofollow" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
      ],
    };
  },
});

type Welcome = { title: string; body: string };

function SupportPage() {
  const navigate = useNavigate();
  const { client, service } = Route.useSearch() as { client?: string; service: ServiceKey };
  const clientRef = (client ?? "").trim().slice(0, 100) || null;
  const [topic, setTopic] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [welcome, setWelcome] = useState<Welcome | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("service_welcome")
        .select("title,body")
        .eq("service", service)
        .maybeSingle();
      if (data) setWelcome({ title: data.title ?? "", body: data.body ?? "" });
      else setWelcome({ title: "", body: "" });
    })();
  }, [service]);

  const fetchCounts = useServerFn(getTopicCounts);
  const { data: counts } = useQuery({
    queryKey: ["topic-counts"],
    queryFn: () => fetchCounts(),
    staleTime: 60_000,
  });

  const sortedTopics = useMemo(() => {
    const c = counts ?? {};
    const rest = TOPICS.filter((t) => t !== "Другая");
    rest.sort((a, b) => (c[b] ?? 0) - (c[a] ?? 0));
    return [...rest, "Другая"];
  }, [counts]);

  const isOther = topic === "Другая";
  const subject = isOther ? customSubject.trim() : topic;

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

  const heading = welcome?.title || `Поддержка ${SERVICE_LABELS[service]}`;
  const intro =
    welcome?.body ||
    `Вы попали в чат поддержки ${SERVICE_LABELS[service]}. Опишите свой вопрос — оператор ответит в чате.`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="pt-16 pb-16 sm:pt-24 sm:pb-24">
        <section className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="rounded-3xl bg-white shadow-xl shadow-slate-200/60 ring-1 ring-slate-200 p-6 sm:p-10">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-slate-500">
              <Headset className="h-4 w-4 text-primary" />
              Чат поддержки
            </div>
            <h1 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
              {heading}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 whitespace-pre-line">
              {intro}
            </p>

            <form onSubmit={onSubmit} className="mt-8 space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Тема обращения <span className="text-red-500">*</span>
                </label>
                <Select value={topic} onValueChange={setTopic}>
                  <SelectTrigger className="w-full h-12 text-base rounded-xl bg-white border-slate-300 text-slate-900 hover:border-slate-400">
                    <SelectValue placeholder="Выберите тему" />
                  </SelectTrigger>
                  <SelectContent>
                    {sortedTopics.map((t) => (
                      <SelectItem key={t} value={t} className="text-base">
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {isOther && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">
                    Своя тема
                  </label>
                  <Input
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    maxLength={200}
                    placeholder="Опишите кратко проблему"
                    className="h-12 text-base rounded-xl bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              )}
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Сообщение <span className="text-red-500">*</span>
                </label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={4000}
                  rows={6}
                  placeholder="Расскажите, что произошло. Чем подробнее — тем быстрее поможем."
                  className="text-base rounded-xl py-3 px-4 bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 text-base font-semibold rounded-xl bg-slate-900 hover:bg-slate-800 text-white"
              >
                {submitting ? "Создаём…" : "Отправить обращение"}
              </Button>
            </form>
          </div>
          <p className="mt-4 text-center text-xs text-slate-400">
            Ссылку на чат можно сохранить и вернуться к нему в любой момент.
          </p>
        </section>
      </main>
    </div>
  );
}
