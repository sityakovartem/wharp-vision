import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function ensureAdmin(context: any): Promise<void> {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!data) throw new Error("Forbidden");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function adminClient(): Promise<any> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export type AiSettingsView = {
  mode: "off" | "test" | "all";
  testTelegramIds: string;
  cheapModel: string;
  strongModel: string;
  hasKey: boolean;
  keyPreview: string | null;
  knowledge: string;
  maxAiReplies: number;
  pilotRemaining: number;
  updatedAt: string | null;
  stats: { aiActive: number; handedOff7d: number; answered7d: number; pilotTickets: number };
};

export const getAiSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AiSettingsView> => {
    await ensureAdmin(context);
    const admin = await adminClient();
    const { data } = await admin
      .from("ai_settings")
      .select(
        "mode, test_telegram_ids, cheap_model, strong_model, api_key, knowledge, max_ai_replies, pilot_remaining, updated_at",
      )
      .eq("id", 1)
      .maybeSingle();
    const key: string | null = data?.api_key || process.env.OPENROUTER_API_KEY || null;
    const since = new Date(Date.now() - 7 * 86400_000).toISOString();
    const [active, handed, answered, pilot] = await Promise.all([
      admin
        .from("support_tickets")
        .select("id", { count: "exact", head: true })
        .eq("status", "open")
        .eq("ai_active", true)
        .eq("ai_handed_off", false),
      admin
        .from("support_tickets")
        .select("id", { count: "exact", head: true })
        .eq("ai_handed_off", true)
        .gte("created_at", since)
        .neq("ai_handoff_reason", "Оператор вступил в разговор"),
      admin
        .from("support_tickets")
        .select("id", { count: "exact", head: true })
        .gt("ai_replies", 0)
        .eq("ai_handed_off", false)
        .gte("created_at", since),
      admin
        .from("support_tickets")
        .select("id", { count: "exact", head: true })
        .eq("ai_pilot", true),
    ]);
    return {
      mode: data?.mode ?? "off",
      testTelegramIds: ((data?.test_telegram_ids ?? []) as number[]).join(", "),
      cheapModel: data?.cheap_model ?? "deepseek/deepseek-v4.1-flash-1017",
      strongModel: data?.strong_model ?? "z-ai/glm-5.3",
      hasKey: !!key,
      keyPreview: key ? `${key.slice(0, 10)}…${key.slice(-4)}` : null,
      knowledge: data?.knowledge ?? "",
      maxAiReplies: data?.max_ai_replies ?? 6,
      pilotRemaining: data?.pilot_remaining ?? 0,
      updatedAt: data?.updated_at ?? null,
      stats: {
        aiActive: active.count ?? 0,
        handedOff7d: handed.count ?? 0,
        answered7d: answered.count ?? 0,
        pilotTickets: pilot.count ?? 0,
      },
    };
  });

export const saveAiSettings = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      mode: string;
      testTelegramIds: string;
      cheapModel: string;
      strongModel: string;
      knowledge: string;
      maxAiReplies: number;
      apiKey?: string;
      clearKey?: boolean;
      pilotRemaining?: number;
    }) => {
      if (!["off", "test", "all"].includes(d?.mode)) throw new Error("Неверный режим");
      const MODEL_RE = /^~?[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9.:_-]*$/i;
      const cheapModel = String(d?.cheapModel ?? "").trim();
      const strongModel = String(d?.strongModel ?? "").trim();
      if (!MODEL_RE.test(cheapModel) || !MODEL_RE.test(strongModel))
        throw new Error(
          "Модель указывается так: компания/модель, например deepseek/deepseek-v4.1-flash",
        );
      const ids = String(d?.testTelegramIds ?? "")
        .split(/[\s,;]+/)
        .filter(Boolean)
        .map((x) => {
          if (!/^\d{3,15}$/.test(x)) throw new Error(`Неверный Telegram ID: ${x}`);
          return Number(x);
        });
      const max = Math.round(Number(d?.maxAiReplies));
      if (!Number.isFinite(max) || max < 1 || max > 30)
        throw new Error("Лимит ответов: от 1 до 30");
      let pilot: number | undefined;
      if (d?.pilotRemaining !== undefined && d?.pilotRemaining !== null) {
        pilot = Math.round(Number(d.pilotRemaining));
        if (!Number.isFinite(pilot) || pilot < 0 || pilot > 500)
          throw new Error("Пилот: от 0 до 500 обращений");
      }
      const key = (d?.apiKey ?? "").trim();
      if (key && !/^sk-or-[A-Za-z0-9_-]{20,}$/.test(key))
        throw new Error("Ключ не похож на ключ OpenRouter (sk-or-…)");
      return {
        mode: d.mode as "off" | "test" | "all",
        ids,
        cheapModel,
        strongModel,
        knowledge: String(d?.knowledge ?? "").slice(0, 60_000),
        max,
        key,
        clearKey: !!d?.clearKey,
        pilot,
      };
    },
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const admin = await adminClient();
    const row: Record<string, unknown> = {
      id: 1,
      mode: data.mode,
      test_telegram_ids: data.ids,
      cheap_model: data.cheapModel,
      strong_model: data.strongModel,
      knowledge: data.knowledge,
      max_ai_replies: data.max,
      updated_at: new Date().toISOString(),
      updated_by: context.userId,
    };
    if (data.key) row.api_key = data.key;
    if (data.clearKey) row.api_key = null;
    if (data.pilot !== undefined) row.pilot_remaining = data.pilot;
    const { error } = await admin.from("ai_settings").upsert(row, { onConflict: "id" });
    if (error) throw new Error(error.message);
    const { invalidateAiSettingsCache } = await import("./ai-support.server");
    invalidateAiSettingsCache();
    return { ok: true as const };
  });

export type AiPreviewResult =
  | {
      ok: true;
      action: "answer" | "advise_and_handoff" | "handoff";
      clientSees: string;
      reason: string;
      summary: string;
      seconds: number;
      model: string | null;
      usage: {
        input: number;
        output: number;
        cacheRead: number;
        cacheWrite: number;
        cost: number;
      } | null;
      context: { quickReplies: number; similarTickets: number };
    }
  | { ok: false; error: string };

/** Проверка ИИ из админки: ничего не отправляет клиентам и не сохраняет. */
export const previewAiReply = createServerFn({ method: "POST" })
  .inputValidator(
    (d: { service: string; topic: string; messages: Array<{ sender: string; body: string }> }) => {
      if (!["hit", "horda", "polus", "wharp"].includes(d?.service))
        throw new Error("Неверный сервис");
      const messages = (d?.messages ?? [])
        .filter((m) => typeof m?.body === "string" && m.body.trim())
        .slice(-20)
        .map((m) => ({
          sender: m.sender === "user" ? ("user" as const) : ("operator" as const),
          body: m.body.slice(0, 4000),
        }));
      if (messages.length === 0 || messages[messages.length - 1].sender !== "user")
        throw new Error("Нужно сообщение клиента");
      return { service: d.service, topic: String(d?.topic ?? "").slice(0, 100) || null, messages };
    },
  )
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<AiPreviewResult> => {
    await ensureAdmin(context);
    const admin = await adminClient();
    const ai = await import("./ai-support.server");
    ai.invalidateAiSettingsCache();
    const settings = await ai.loadAiSettings(admin);
    if (!settings || !ai.resolveApiKey(settings))
      return { ok: false, error: "Сначала сохраните ключ OpenRouter" };
    const last = data.messages[data.messages.length - 1].body;
    if (ai.isOperatorRequest(last)) {
      return {
        ok: true,
        action: "handoff",
        clientSees:
          "Передаю ваше обращение специалисту поддержки — он ответит здесь же. Пожалуйста, оставайтесь в этом чате.",
        reason: "Клиент попросил оператора (сработало без ИИ)",
        summary: "",
        seconds: 0,
        model: null,
        usage: null,
        context: { quickReplies: 0, similarTickets: 0 },
      };
    }
    const started = Date.now();
    try {
      const d = await ai.decideForDialog({
        admin,
        settings,
        service: data.service,
        topic: data.topic,
        dialog: data.messages.map((m) => ({
          sender: m.sender,
          body: m.sender === "operator" ? `${ai.AI_PREFIX}${m.body}` : m.body,
        })),
      });
      const clientSees =
        d.action === "answer"
          ? d.reply
          : d.action === "advise_and_handoff"
            ? `${d.reply}\n\nЯ также передал ваше обращение специалисту поддержки — он ответит здесь же.`
            : "Передаю ваше обращение специалисту поддержки — он ответит здесь же. Пожалуйста, оставайтесь в этом чате.";
      return {
        ok: true,
        action: d.action,
        clientSees,
        reason: d.reason,
        summary: d.summary,
        seconds: Math.round((Date.now() - started) / 100) / 10,
        model: d.model ?? null,
        usage: d.usage ?? null,
        context: d.context,
      };
    } catch (err) {
      const e = err as { status?: number; message?: string };
      if (e?.status === 401) return { ok: false, error: "Ключ API не подходит (ошибка 401)" };
      if (e?.status === 429)
        return {
          ok: false,
          error: "Слишком много запросов или закончились деньги на балансе (429)",
        };
      if (e?.status === 402)
        return { ok: false, error: "На балансе OpenRouter закончились деньги (402)" };
      return {
        ok: false,
        error: `Ошибка: ${e?.status ?? ""} ${(e?.message ?? String(err)).slice(0, 300)}`,
      };
    }
  });
