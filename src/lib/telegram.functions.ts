import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Attachment = { url: string; path?: string; name: string; type: string; size: number };

function attachmentObjectPath(a: Attachment): string | null {
  if (a.path) return a.path.replace(/^\/+/, "");
  const marker = "/support-attachments/";
  const idx = a.url.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(a.url.slice(idx + marker.length).split("?")[0]).replace(/^\/+/, "");
}

export const relayOperatorMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { ticketId: string; body: string; attachments?: Attachment[] }) => data)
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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Оператор вступил в разговор — ИИ в этом обращении больше не отвечает.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sbAdmin = supabaseAdmin as any;
    // ИИ вёл диалог сам и ещё не передавал — фиксируем причину передачи.
    await sbAdmin
      .from("support_tickets")
      .update({
        ai_handed_off: true,
        ai_active: false,
        ai_handoff_reason: "Оператор вступил в разговор",
      })
      .eq("id", ticket.id)
      .eq("ai_active", true)
      .eq("ai_handed_off", false);
    // Уже передано (ИИ помогал, пока ждали сотрудника) — просто выключаем ИИ, причину не трогаем.
    await sbAdmin
      .from("support_tickets")
      .update({ ai_active: false })
      .eq("id", ticket.id)
      .eq("ai_active", true);

    if (data.body && data.body.trim()) {
      await tgSendMessage(bot, Number(ticket.telegram_chat_id), data.body);
    }
    for (const a of data.attachments ?? []) {
      // Resolve a fetchable URL. The bucket is private, so mint a signed URL
      // from the object path derived from the stored public URL.
      let fileUrl = a.url;
      const objectPath = attachmentObjectPath(a);
      if (objectPath) {
        const { data: signed } = await supabaseAdmin.storage
          .from("support-attachments")
          .createSignedUrl(objectPath, 60 * 60 * 24 * 7);
        if (signed?.signedUrl) fileUrl = signed.signedUrl;
      }
      await tgSendDocument(bot, Number(ticket.telegram_chat_id), fileUrl, a.name, a.name);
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

    const { tgSendMessage, ratingKeyboard, removeKeyboard } = await import("./telegram.server");
    const chatId = Number(ticket.telegram_chat_id);

    await tgSendMessage(
      bot,
      chatId,
      "Обращение закрыто. Спасибо! Чтобы начать новое — нажмите /start.",
      { reply_markup: removeKeyboard() },
    );
    await tgSendMessage(bot, chatId, "Пожалуйста, оцените работу оператора:", {
      reply_markup: ratingKeyboard(ticket.id),
    });

    // Reset session to idle
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (
      supabaseAdmin as unknown as {
        from: (t: string) => {
          upsert: (v: unknown, o?: unknown) => Promise<unknown>;
        };
      }
    )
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

export const reopenTicket = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { ticketId: string }) => data)
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("support_tickets")
      .select("id, status, closed_at, created_at, telegram_chat_id, telegram_bot, source")
      .eq("id", data.ticketId)
      .maybeSingle();
    if (error) throw error;
    if (!ticket) return { ok: false as const, reason: "not_found" as const };

    if (ticket.source === "telegram" && ticket.telegram_chat_id && ticket.telegram_bot) {
      const sinceIso = ticket.closed_at ?? ticket.created_at;
      const { data: newer } = await context.supabase
        .from("support_tickets")
        .select("id")
        .eq("telegram_chat_id", ticket.telegram_chat_id)
        .eq("telegram_bot", ticket.telegram_bot)
        .neq("id", ticket.id)
        .gt("created_at", sinceIso)
        .limit(1)
        .maybeSingle();
      if (newer) return { ok: false as const, reason: "newer_exists" as const };
    }

    const { error: updErr } = await context.supabase
      .from("support_tickets")
      .update({ status: "open", closed_at: null, updated_at: new Date().toISOString() })
      .eq("id", data.ticketId);
    if (updErr) throw updErr;

    if (ticket.source === "telegram" && ticket.telegram_chat_id) {
      const bot = ticket.telegram_bot;
      if (bot === "horda" || bot === "hit") {
        const { tgSendMessage, chattingKeyboard } = await import("./telegram.server");
        const chatId = Number(ticket.telegram_chat_id);
        await tgSendMessage(
          bot,
          chatId,
          "🔄 Ваше обращение вновь открыто оператором. Продолжайте переписку — пишите сюда любые уточнения.",
          { reply_markup: chattingKeyboard() },
        );
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await (
          supabaseAdmin as unknown as {
            from: (t: string) => { upsert: (v: unknown, o?: unknown) => Promise<unknown> };
          }
        )
          .from("telegram_sessions")
          .upsert(
            {
              chat_id: chatId,
              bot,
              state: "chatting",
              topic: null,
              rated_ticket_id: null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "chat_id,bot" },
          );
      }
    }
    return { ok: true as const };
  });

// Hit only: send the client a link to pay for their subscription.
export const sendHitPaymentLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { ticketId: string }) => data)
  .handler(async ({ data, context }) => {
    const { data: ticket, error } = await context.supabase
      .from("support_tickets")
      .select("id, telegram_chat_id, telegram_user_id, telegram_bot, source")
      .eq("id", data.ticketId)
      .maybeSingle();
    if (error) throw error;
    if (
      !ticket ||
      ticket.source !== "telegram" ||
      ticket.telegram_bot !== "hit" ||
      !ticket.telegram_chat_id ||
      !ticket.telegram_user_id
    ) {
      return { ok: false as const, reason: "not_hit" as const };
    }

    const url = `https://oplata.uk/?id=${encodeURIComponent(String(ticket.telegram_user_id))}`;
    const text = `Оплатить подписку можно по данной ссылке:\n${url}`;

    const { tgSendMessage } = await import("./telegram.server");
    const sent = await tgSendMessage("hit", Number(ticket.telegram_chat_id), text, {
      reply_markup: { inline_keyboard: [[{ text: "💳 Оплатить подписку", url }]] },
    });
    if (!sent.ok) {
      return { ok: false as const, reason: "telegram" as const, error: sent.error };
    }

    // Keep a copy in the ticket chat so operators see what was sent.
    const { error: insErr } = await context.supabase.from("support_messages").insert({
      ticket_id: ticket.id,
      sender: "operator",
      body: text,
      attachments: [],
    });
    if (insErr) console.error("[payment link] failed to save message", insErr);

    return { ok: true as const };
  });
