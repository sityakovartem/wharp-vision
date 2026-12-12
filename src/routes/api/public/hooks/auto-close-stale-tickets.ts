import { createFileRoute } from "@tanstack/react-router";
import { tgSendMessage, isBotKey, type BotKey } from "@/lib/telegram.server";

const STALE_HOURS = 36;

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

async function run(): Promise<{ closed: number; checked: number }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = supabaseAdmin as any;

  const threshold = new Date(Date.now() - STALE_HOURS * 3600 * 1000).toISOString();

  const { data: tickets } = await admin
    .from("support_tickets")
    .select("id, telegram_chat_id, telegram_bot, topic, ai_active, ai_handed_off")
    .eq("status", "open")
    .eq("source", "telegram")
    .in("telegram_bot", ["horda", "hit"])
    .lt("updated_at", threshold)
    .limit(500);

  const list = (tickets ?? []) as Array<{
    id: string;
    telegram_chat_id: number | null;
    telegram_bot: string | null;
    topic: string | null;
    ai_active: boolean | null;
    ai_handed_off: boolean | null;
  }>;

  let closed = 0;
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

  return { checked: list.length, closed };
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
