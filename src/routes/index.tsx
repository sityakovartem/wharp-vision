import { useEffect, useState, useMemo } from "react";
import { useAutoResize } from "@/hooks/use-auto-resize";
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
  const messageRef = useAutoResize<HTMLTextAreaElement>(message);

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

  const heading = `Техническая поддержка сервиса ${SERVICE_LABELS[service]}`;
  const intro = welcome?.body || `Выберите тему, опишите проблему — оператор тех поддержки ответит в течении 30 минут.`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 text-slate-900">
      <main className="pt-12 pb-12 sm:pt-20 sm:pb-20">
        <section className="mx-auto max-w-2xl px-4 sm:px-6">
          <div className="relative rounded-3xl bg-white shadow-2xl shadow-slate-200/70 ring-1 ring-slate-200/80 overflow-hidden">
            {/* top accent bar */}
            <div className="h-1.5 w-full bg-blue-800" />

            <div className="p-6 sm:p-10 space-y-6">
              {/* header */}
              <div className="flex flex-col gap-1">
                <div className="inline-flex items-center gap-2 self-start rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-blue-800">
                  <Headset className="h-3.5 w-3.5" />
                  Чат поддержки
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
                  {heading}
                </h1>
                <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
                  {intro}
                </p>
                <div className="inline-flex items-center gap-1.5 self-start mt-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">
                  <Clock className="h-3.5 w-3.5" />
                  Среднее время ответа ~ 35 минут
                </div>
              </div>

              {/* form */}
              <form onSubmit={onSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <ListChecks className="h-4 w-4 text-blue-700" />
                    Тема обращения <span className="text-red-500">*</span>
                  </label>
                  <Select value={topic} onValueChange={setTopic}>
                    <SelectTrigger className="w-full h-12 text-base rounded-xl bg-slate-50 border-slate-200 text-slate-900 hover:border-blue-700/50 focus:border-blue-700 focus:ring-blue-700/20 transition-colors">
                      <SelectValue placeholder="Выберите тему" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200 bg-white shadow-lg text-slate-900 max-h-60 p-1.5">
                      {sortedTopics.map((t) => (
                        <SelectItem key={t} value={t} className="text-base rounded-lg focus:bg-blue-50 focus:text-blue-900 text-slate-900">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {isOther && (
                  <div className="space-y-2">
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <MessageSquareText className="h-4 w-4 text-blue-700" />
                      Своя тема
                    </label>
                    <Input
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      maxLength={200}
                      placeholder="Опишите кратко проблему"
                      className="h-12 text-base rounded-xl bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:ring-blue-700/20"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <MessageSquareText className="h-4 w-4 text-blue-700" />
                    Текст обращения <span className="text-red-500">*</span>
                  </label>
                  <Textarea
                    ref={messageRef}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={4000}
                    placeholder="Расскажите, что произошло. Чем подробнее — тем быстрее поможем."
                    className="text-base rounded-xl bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 hover:border-blue-700/50 focus:border-blue-700 focus:ring-0 focus-visible:ring-1 focus-visible:ring-blue-700/20 transition-colors min-h-[96px] max-h-60"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 text-base font-bold rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-lg shadow-blue-700/25 transition-all"
                >
                  {submitting ? "Создаём…" : "Отправить обращение"}
                </Button>
              </form>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400">
            Ссылку на чат можно сохранить и вернуться к нему в любой момент.
          </p>
        </section>
      </main>
    </div>
  );
}
