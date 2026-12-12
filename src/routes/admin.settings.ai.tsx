import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Sparkles, Loader2, Save, Send, Trash2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getAiSettings,
  saveAiSettings,
  previewAiReply,
  type AiSettingsView,
  type AiPreviewResult,
} from "@/lib/ai.functions";
import { TOPICS } from "@/lib/topics";

export const Route = createFileRoute("/admin/settings/ai")({
  component: AiSettingsPage,
});

const MODES: Array<{ value: AiSettingsView["mode"]; title: string; hint: string }> = [
  { value: "off", title: "Выключен", hint: "Боты работают как раньше: сразу оператор." },
  {
    value: "test",
    title: "Только тестовые",
    hint: "ИИ отвечает только Telegram ID из списка ниже.",
  },
  {
    value: "all",
    title: "Все клиенты",
    hint: "ИИ первым отвечает всем клиентам в Telegram-ботах.",
  },
];

const MODELS = [
  {
    value: "deepseek/deepseek-v4.1-flash-1017",
    title: "DeepSeek V4.1 Flash — $0.03 / $0.26 (самая дешёвая)",
  },
  { value: "z-ai/glm-5.3-flash", title: "GLM 5.3 Flash — $0.04 / $0.08" },
  { value: "z-ai/glm-5.3", title: "GLM 5.3 — $0.07 / $1.40, без картинок" },
  { value: "anthropic/claude-haiku-5.5", title: "Claude Haiku 5.5 — $0.10 / $0.50" },
  { value: "moonshotai/kimi-k3.1-pro", title: "Kimi K3.1 Pro — $0.24 / $8.15" },
  { value: "qwen/qwen4-max", title: "Qwen 4 Max — $1.43 / $4.28" },
  { value: "anthropic/claude-sonnet-5.5", title: "Claude Sonnet 5.5 — $2 / $10" },
  { value: "anthropic/claude-opus-5.5", title: "Claude Opus 5.5 — $4 / $20, самая умная" },
];

const ACTION_LABEL: Record<string, { text: string; cls: string }> = {
  answer: { text: "Ответил сам", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  advise_and_handoff: {
    text: "Дал советы и передал оператору",
    cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  handoff: { text: "Сразу передал оператору", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
};

function AiSettingsPage() {
  const fetchSettings = useServerFn(getAiSettings);
  const save = useServerFn(saveAiSettings);
  const [s, setS] = useState<AiSettingsView | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [pilotInput, setPilotInput] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setS(await fetchSettings());
    } catch (e) {
      toast.error("Не удалось загрузить настройки ИИ");
      console.error(e);
    }
  }, [fetchSettings]);

  useEffect(() => {
    load();
  }, [load]);

  const onSave = async (opts: { clearKey?: boolean } = {}) => {
    if (!s) return;
    if (s.mode !== "off" && !s.hasKey && !apiKey.trim()) {
      toast.error("Чтобы включить ИИ, вставьте ключ API");
      return;
    }
    setBusy(true);
    try {
      await save({
        data: {
          mode: s.mode,
          testTelegramIds: s.testTelegramIds,
          cheapModel: s.cheapModel,
          strongModel: s.strongModel,
          knowledge: s.knowledge,
          maxAiReplies: s.maxAiReplies,
          apiKey: apiKey.trim() || undefined,
          clearKey: opts.clearKey,
          pilotRemaining: pilotInput ?? undefined,
        },
      });
      toast.success("Сохранено");
      setApiKey("");
      setPilotInput(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  if (!s) {
    return (
      <div className="grid place-items-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2">
          <Sparkles className="h-5 w-5" /> ИИ-помощник в Telegram
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          ИИ первым отвечает клиентам. Простые вопросы решает сам, внизу чата у клиента есть кнопка
          «Позвать оператора» (рядом с «Закрыть обращение»). Сложные и непонятные обращения передаёт
          сотрудникам. Если оператор написал в обращение сам, ИИ в нём больше не отвечает.
        </p>
        <div className="flex flex-wrap gap-2 mt-3 text-xs">
          <Badge variant="secondary">Сейчас ведёт ИИ: {s.stats.aiActive}</Badge>
          <Badge variant="secondary">За 7 дней решил сам: {s.stats.answered7d}</Badge>
          <Badge variant="secondary">За 7 дней передал операторам: {s.stats.handedOff7d}</Badge>
        </div>
      </div>

      <section className="rounded-xl border p-4 space-y-3">
        <h3 className="font-medium">Режим</h3>
        <div className="grid sm:grid-cols-3 gap-2">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              onClick={() => setS({ ...s, mode: m.value })}
              className={cn(
                "rounded-lg border p-3 text-left transition-colors",
                s.mode === m.value ? "border-primary bg-primary/5" : "hover:border-primary/40",
              )}
            >
              <div className="text-sm font-medium">{m.title}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{m.hint}</div>
            </button>
          ))}
        </div>
        <div className="space-y-1">
          <label className="text-sm">Тестовые Telegram ID (через запятую)</label>
          <Input
            value={s.testTelegramIds}
            onChange={(e) => setS({ ...s, testTelegramIds: e.target.value })}
            placeholder="506205358"
          />
        </div>
        <div className="space-y-1">
          <label className="text-sm">
            Пилот на реальных клиентах: ИИ берёт следующие N новых обращений (в тестовом режиме)
          </label>
          <div className="flex items-center gap-3">
            <Input
              type="number"
              min={0}
              max={500}
              className="w-28"
              value={pilotInput ?? s.pilotRemaining}
              onChange={(e) => setPilotInput(Number(e.target.value))}
            />
            <span className="text-sm text-muted-foreground">
              Осталось мест: {s.pilotRemaining}. Уже в пилоте: {s.stats.pilotTickets} обращ.
            </span>
          </div>
        </div>
      </section>

      <section className="rounded-xl border p-4 space-y-3">
        <h3 className="font-medium">Ключ OpenRouter</h3>
        <p className="text-sm text-muted-foreground">
          {s.hasKey ? (
            <>
              Ключ сохранён: <code>{s.keyPreview}</code>
            </>
          ) : (
            "Ключ ещё не задан — ИИ выключен."
          )}
        </p>
        <div className="flex gap-2">
          <Input
            type="password"
            autoComplete="off"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-or-v1-…"
          />
          {s.hasKey && (
            <Button
              variant="outline"
              size="icon"
              title="Удалить ключ"
              onClick={() => onSave({ clearKey: true })}
              disabled={busy}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Чтобы экономить, вопрос сначала разбирает дешёвая модель. Простые вопросы она решает сама,
          а сложные передаёт умной модели. Выберите из списка или впишите любую модель с
          openrouter.ai (цены за 1 млн токенов: вход / выход). Сравнить модели удобно в окне
          «Проверить ИИ» ниже: там видно ответ и его стоимость.
        </p>
        <datalist id="ai-models">
          {MODELS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.title}
            </option>
          ))}
        </datalist>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-sm">Дешёвая модель (разбирает все вопросы)</label>
            <Input
              list="ai-models"
              value={s.cheapModel}
              onChange={(e) => setS({ ...s, cheapModel: e.target.value })}
              placeholder="компания/модель"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm">Умная модель (только сложные вопросы)</label>
            <Input
              list="ai-models"
              value={s.strongModel}
              onChange={(e) => setS({ ...s, strongModel: e.target.value })}
              placeholder="компания/модель"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm">Сколько раз ИИ отвечает в одном обращении</label>
            <Input
              type="number"
              min={1}
              max={30}
              value={s.maxAiReplies}
              onChange={(e) => setS({ ...s, maxAiReplies: Number(e.target.value) })}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border p-4 space-y-3">
        <h3 className="font-medium">База знаний для ИИ</h3>
        <p className="text-sm text-muted-foreground">
          Всё, что ИИ должен знать: тарифы и цены, ссылки на приложения, инструкции по подключению,
          что делать при частых ошибках. ИИ также сам читает быстрые ответы сервиса и похожие
          решённые обращения.
        </p>
        <Textarea
          rows={12}
          value={s.knowledge}
          onChange={(e) => setS({ ...s, knowledge: e.target.value })}
          placeholder={
            "Например:\nТариф на месяц — 199 ₽, на год — 1490 ₽.\nПриложение для iPhone: …\nЕсли VPN подключён, но сайты не открываются: …"
          }
        />
      </section>

      <Button onClick={() => onSave()} disabled={busy} className="gap-1.5">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Сохранить
      </Button>

      <AiPlayground hasKey={s.hasKey} />
    </div>
  );
}

type ChatMsg = { sender: "user" | "operator"; body: string };

function AiPlayground({ hasKey }: { hasKey: boolean }) {
  const preview = useServerFn(previewAiReply);
  const [service, setService] = useState("hit");
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [chat, setChat] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<AiPreviewResult | null>(null);

  const send = async () => {
    const text = draft.trim();
    if (!text) return;
    const next: ChatMsg[] = [...chat, { sender: "user", body: text }];
    setChat(next);
    setDraft("");
    setBusy(true);
    try {
      const r = await preview({ data: { service, topic, messages: next } });
      setLast(r);
      if (r.ok && r.action === "answer")
        setChat([...next, { sender: "operator", body: r.clientSees }]);
    } catch (e) {
      setLast({ ok: false, error: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-medium">Проверить ИИ</h3>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1"
          onClick={() => {
            setChat([]);
            setLast(null);
          }}
        >
          <RotateCcw className="h-4 w-4" /> Новый диалог
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Напишите сообщение как клиент — увидите, что ответит ИИ. Клиентам ничего не отправляется.
        {!hasKey && " Сначала сохраните ключ API."}
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        <select
          className="h-9 rounded-md border bg-background px-2 text-sm"
          value={service}
          onChange={(e) => setService(e.target.value)}
        >
          <option value="hit">HitVPN</option>
          <option value="horda">Хорда ВПН</option>
          <option value="polus">Полюс</option>
        </select>
        <select
          className="h-9 rounded-md border bg-background px-2 text-sm"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          {TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      {chat.length > 0 && (
        <div className="space-y-2 rounded-lg bg-muted/40 p-3 max-h-96 overflow-auto">
          {chat.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[85%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm",
                m.sender === "user" ? "bg-background" : "ml-auto bg-primary/10",
              )}
            >
              {m.body}
            </div>
          ))}
        </div>
      )}
      {last && (
        <div className="rounded-lg border p-3 text-sm space-y-2">
          {last.ok ? (
            <>
              <span
                className={cn(
                  "inline-block rounded px-2 py-0.5 text-xs font-medium",
                  ACTION_LABEL[last.action].cls,
                )}
              >
                {ACTION_LABEL[last.action].text}
              </span>
              {last.action !== "answer" && (
                <div className="whitespace-pre-wrap">
                  <div className="text-xs text-muted-foreground mb-1">Клиент увидит:</div>
                  {last.clientSees}
                </div>
              )}
              <div className="text-xs text-muted-foreground">
                {last.summary && (
                  <>
                    Выдержка для оператора: {last.summary}
                    <br />
                  </>
                )}
                Причина для сотрудников: {last.reason}
                <br />
                Время: {last.seconds} с · быстрых ответов в базе: {last.context.quickReplies} ·
                похожих обращений найдено: {last.context.similarTickets}
                {last.model && ` · модели: ${last.model}`}
                {last.usage && ` · стоимость: $${last.usage.cost.toFixed(4)}`}
              </div>
            </>
          ) : (
            <div className="text-destructive">{last.error}</div>
          )}
        </div>
      )}
      <div className="flex gap-2">
        <Textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!busy) send();
            }
          }}
          placeholder="Например: не подключается на айфоне, пишет ошибку"
        />
        <Button onClick={send} disabled={busy || !draft.trim()} className="self-end gap-1.5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </section>
  );
}
