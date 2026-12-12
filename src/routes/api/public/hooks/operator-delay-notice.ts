import { createFileRoute } from "@tanstack/react-router";

// Если клиент написал, а сотрудник не отвечает больше часа, ИИ один раз (на каждое
// неотвеченное сообщение клиента) просит подождать. Вызывается cron'ом каждые 10 минут.
// Окно 1–24 часа: старые неотвеченные обращения не тревожим.
const DELAY_MIN_MS = 60 * 60 * 1000;
const DELAY_MAX_MS = 24 * 60 * 60 * 1000;

async function run(): Promise<{ checked: number; notified: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { tgSendMessage, chattingKeyboard, isBotKey } = await import("@/lib/telegram.server");
  const { isAiEnabledForTicket, loadAiSettings, OPERATOR_DELAY_TEXT, AI_PREFIX } =
    await import("@/lib/ai-support.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = supabaseAdmin as any;

  const settings = await loadAiSettings(admin);
  if (!settings || settings.mode === "off") return { checked: 0, notified: 0 };
  let query = admin
    .from("support_tickets")
    .select("id, telegram_chat_id, telegram_bot, telegram_user_id, ai_active, ai_handed_off")
    .eq("status", "open")
    .eq("source", "telegram")
    .in("telegram_bot", ["horda", "hit"]);
  // В тестовом режиме смотрим только обращения тестовых аккаунтов и пилотные.
  if (settings.mode === "test") {
    const ids = settings.test_telegram_ids.length ? settings.test_telegram_ids.join(",") : "0";
    query = query.or(`telegram_user_id.in.(${ids}),ai_pilot.eq.true`);
  }
  // Сообщения старше суток не трогаем, поэтому достаточно свежих обращений.
  const { data: tickets } = await query.order("updated_at", { ascending: false }).limit(2000);

  const list = (tickets ?? []) as Array<{
    id: string;
    telegram_chat_id: number | null;
    telegram_bot: string | null;
    telegram_user_id: number | null;
    ai_active: boolean | null;
    ai_handed_off: boolean | null;
  }>;

  let notified = 0;
  for (const t of list) {
    if (!t.telegram_chat_id || !isBotKey(t.telegram_bot)) continue;
    // ИИ сам ведёт диалог — это не «ожидание сотрудника».
    if (t.ai_active && !t.ai_handed_off) continue;
    if (!(await isAiEnabledForTicket(admin, t.telegram_user_id, t.id))) continue;

    const { data: last } = await admin
      .from("support_messages")
      .select("sender, created_at")
      .eq("ticket_id", t.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!last || last.sender !== "user") continue;
    const age = Date.now() - new Date(last.created_at as string).getTime();
    if (age < DELAY_MIN_MS || age > DELAY_MAX_MS) continue;

    await admin
      .from("support_messages")
      .insert({ ticket_id: t.id, sender: "operator", body: `${AI_PREFIX}${OPERATOR_DELAY_TEXT}` });
    await tgSendMessage(t.telegram_bot, Number(t.telegram_chat_id), OPERATOR_DELAY_TEXT, {
      reply_markup: chattingKeyboard(),
    });
    notified += 1;
  }
  return { checked: list.length, notified };
}

async function handle(): Promise<Response> {
  try {
    const result = await run();
    if (result.notified) console.log("[operator-delay]", JSON.stringify(result));
    return Response.json({ ok: true, ...result });
  } catch (err) {
    console.error("[operator-delay] error", err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/hooks/operator-delay-notice")({
  server: {
    handlers: {
      POST: handle,
      GET: handle,
    },
  },
});
