import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Attachment = { url: string; name: string; type: string; size: number };

export const relayOperatorMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (data: { ticketId: string; body: string; attachments?: Attachment[] }) => data,
  )
  .handler(async ({ data, context }) => {
    // Caller must have access to the ticket via RLS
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
    if (bot !== "horda") {
      return { ok: false, skipped: true as const };
    }

    const { tgSendMessage, tgSendDocument } = await import("./telegram.server");

    if (data.body && data.body.trim()) {
      await tgSendMessage(bot, Number(ticket.telegram_chat_id), data.body);
    }
    for (const a of data.attachments ?? []) {
      await tgSendDocument(bot, Number(ticket.telegram_chat_id), a.url, a.name);
    }
    return { ok: true as const };
  });
