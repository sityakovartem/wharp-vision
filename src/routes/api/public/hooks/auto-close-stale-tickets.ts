import { createFileRoute } from "@tanstack/react-router";
import { tgSendMessage, isBotKey, type BotKey } from "@/lib/telegram.server";

const STALE_HOURS = 36;
const PAGE_SIZE = 500;
// Если последний ответ оператора старше этого срока, закрываем без сообщения клиенту.
const SILENT_AFTER_DAYS = 7;

function autoClosedKeyboard(ticketId: string) {
  return {
    inline_keyboard: [
      [
        { text: "🔄 Возобновить", callback_data: `resume:${ticketId}` },
        { text: "✅ Закрыть", callback_data: `confirm_close:${ticketId}` },
      ],
    ],
  };
}

type RunResult = { closed: number; checked: number; closedSilently: number; skipped?: string };

// Первый проход после исправления длинный (тысячи старых обращений), и cron может
// запустить следующий, пока идёт предыдущий. Второй параллельный проход не нужен.
let running = false;

async function run(): Promise<RunResult> {
  if (running) return { closed: 0, checked: 0, closedSilently: 0, skipped: "already running" };
  running = true;
  try {
    return await runOnce();
  } finally {
    running = false;
  }
}

async function runOnce(): Promise<RunResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = supabaseAdmin as any;

  const threshold = new Date(Date.now() - STALE_HOURS * 3600 * 1000).toISOString();

  // Берём ВСЕ подходящие открытые обращения постранично (по id), а не одни и те же первые 500:
  // раньше выборка без сортировки каждый раз упиралась в 500 обращений, где ждёт клиент,
  // и до остальных автозакрытие не доходило.
  type Row = {
    id: string;
    telegram_chat_id: number | null;
    telegram_bot: string | null;
    topic: string | null;
    ai_active: boolean | null;
    ai_handed_off: boolean | null;
  };
  const list: Row[] = [];
  let lastId: string | null = null;
  for (;;) {
    let q = admin
      .from("support_tickets")
      .select("id, telegram_chat_id, telegram_bot, topic, ai_active, ai_handed_off")
      .eq("status", "open")
      .eq("source", "telegram")
      .in("telegram_bot", ["horda", "hit"])
      .lt("updated_at", threshold)
      .order("id", { ascending: true })
      .limit(PAGE_SIZE);
    if (lastId) q = q.gt("id", lastId);
    const { data: page, error } = await q;
    if (error) throw new Error(`select tickets: ${error.message}`);
    const rows = (page ?? []) as Row[];
    list.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    lastId = rows[rows.length - 1].id;
  }

  let closed = 0;
  let closedSilently = 0;
  for (const t of list) {
    if (!t.telegram_chat_id || !isBotKey(t.telegram_bot)) continue;
    const bot = t.telegram_bot as BotKey;

    const { data: last } = await admin
      .from("support_messages")
      .select("sender, body, created_at")
      .eq("ticket_id", t.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!last || last.sender !== "operator") continue;
    // Последним писал ИИ, а обращение уже не у него («передаю специалисту», «подождите»):
    // смотрим последнее сообщение живых людей — если это клиент, ждёт он, а не мы.
    if (String(last.body ?? "").startsWith("[ИИ]") && !(t.ai_active && !t.ai_handed_off)) {
      const { data: lastHuman } = await admin
        .from("support_messages")
        .select("sender")
        .eq("ticket_id", t.id)
        .not("body", "like", "[ИИ]%")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!lastHuman || lastHuman.sender !== "operator") continue;
    }
    const ageMs = Date.now() - new Date(last.created_at as string).getTime();
    if (ageMs < STALE_HOURS * 3600 * 1000) continue;

    await admin
      .from("support_tickets")
      .update({ status: "closed", closed_at: new Date().toISOString(), closed_by_kind: "auto", closed_by_user_id: null })
      .eq("id", t.id);

    // Совсем старые обращения закрываем молча: клиенту незачем получать сообщение
    // про вопрос, который он задавал недели назад.
    if (ageMs > SILENT_AFTER_DAYS * 24 * 3600 * 1000) {
      closedSilently += 1;
      continue;
    }

    const chatId = Number(t.telegram_chat_id);
    await tgSendMessage(
      bot,
      chatId,
      `Обращение автоматически закрыто, так как мы не получили ваш ответ в течение ${STALE_HOURS} часов.\n\nЕсли вопрос всё ещё актуален — нажмите «Возобновить». Если решён — нажмите «Закрыть» и оставьте оценку.`,
      { reply_markup: autoClosedKeyboard(t.id) },
    );

    await admin.from("telegram_sessions").upsert(
      {
        chat_id: chatId,
        bot,
        state: "auto_closed",
        topic: t.topic ?? null,
        rated_ticket_id: t.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "chat_id,bot" },
    );

    closed += 1;
  }

  return { checked: list.length, closed, closedSilently };
}

export const Route = createFileRoute("/api/public/hooks/auto-close-stale-tickets")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const result = await run();
          return Response.json({ ok: true, ...result });
        } catch (err) {
          console.error("[auto-close] error", err);
          return Response.json({ ok: false, error: String(err) }, { status: 500 });
        }
      },
      GET: async () => {
        try {
          const result = await run();
          return Response.json({ ok: true, ...result });
        } catch (err) {
          console.error("[auto-close] error", err);
          return Response.json({ ok: false, error: String(err) }, { status: 500 });
        }
      },
    },
  },
});
