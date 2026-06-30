import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Attachment = { url: string; name: string; type: string; size: number };

export const relayOperatorMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: { ticketId: string; body: string; attachments?: Attachment[] }) => data,
  )
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("support_tickets")
      .select("id, telegram_chat_id, telegram_bot, source")
      .eq("id", data.ticketId)
      .maybeSingle();
    if (error) throw error;
    if (!ticket || ticket.source !== "telegram" || !ticket.telegram_chat_id) {
      return { ok: false, skipped: true as const };
    }
    const bot = ticket.telegram_bot;
    if (bot !== "horda" && bot !== "hit") return { ok: false, skipped: true as const };

    const { tgSendMessage, tgSendDocument } = await import("./telegram.server");

    if (data.body && data.body.trim()) {
      await tgSendMessage(bot, Number(ticket.telegram_chat_id), data.body);
    }
    for (const a of data.attachments ?? []) {
      await tgSendDocument(bot, Number(ticket.telegram_chat_id), a.url, a.name);
    }
    return { ok: true as const };
  });

export const relayTicketClosed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { ticketId: string }) => data)
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("support_tickets")
      .select("id, telegram_chat_id, telegram_bot, source")
      .eq("id", data.ticketId)
      .maybeSingle();
    if (error) throw error;
    if (!ticket || ticket.source !== "telegram" || !ticket.telegram_chat_id) {
      return { ok: false, skipped: true as const };
    }
    const bot = ticket.telegram_bot;
    if (bot !== "horda" && bot !== "hit") return { ok: false, skipped: true as const };

    const { tgSendMessage, ratingKeyboard, removeKeyboard } = await import(
      "./telegram.server"
    );
    const chatId = Number(ticket.telegram_chat_id);

    await tgSendMessage(
      bot,
      chatId,
      "Обращение закрыто. Спасибо! Чтобы начать новое — нажмите /start.",
      { reply_markup: removeKeyboard() },
    );
    await tgSendMessage(
      bot,
      chatId,
      "Пожалуйста, оцените работу оператора:",
      { reply_markup: ratingKeyboard(ticket.id) },
    );

    // Reset session to idle
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (supabaseAdmin as unknown as {
      from: (t: string) => {
        upsert: (v: unknown, o?: unknown) => Promise<unknown>;
      };
    })
      .from("telegram_sessions")
      .upsert(
        {
          chat_id: chatId,
          bot,
          state: "awaiting_rating",
          topic: null,
          rated_ticket_id: ticket.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "chat_id,bot" },
      );

    return { ok: true as const };
  });
