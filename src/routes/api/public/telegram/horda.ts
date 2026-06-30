import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "crypto";
import {
  deriveWebhookSecret,
  getBotToken,
  tgSendMessage,
  type BotKey,
} from "@/lib/telegram.server";

const BOT: BotKey = "horda";
const SERVICE = "horda";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

type TgUser = {
  id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
};

type TgMessage = {
  message_id: number;
  chat: { id: number };
  from?: TgUser;
  text?: string;
  caption?: string;
};

function displayName(u?: TgUser): string {
  if (!u) return "—";
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
  return u.username ? `@${u.username}` : name || String(u.id);
}

export const Route = createFileRoute("/api/public/telegram/horda")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let token: string;
        try {
          token = getBotToken(BOT);
        } catch (err) {
          console.error(err);
          return new Response("Bot not configured", { status: 500 });
        }

        const expected = deriveWebhookSecret(token);
        const actual = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
        if (!safeEqual(actual, expected)) {
          return new Response("Unauthorized", { status: 401 });
        }

        const update = await request.json().catch(() => null) as
          | { update_id?: number; message?: TgMessage; edited_message?: TgMessage }
          | null;
        if (!update) return Response.json({ ok: true });

        const msg = update.message ?? update.edited_message;
        if (!msg?.chat?.id) return Response.json({ ok: true });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const chatId = msg.chat.id;
        const user = msg.from;
        const username = user?.username ?? null;
        const text = (msg.text ?? msg.caption ?? "").trim();

        const isStart = text === "/start" || text.startsWith("/start ");

        if (isStart) {
          // Close any existing open ticket for this chat
          await supabaseAdmin
            .from("support_tickets")
            .update({ status: "closed", closed_at: new Date().toISOString() })
            .eq("telegram_chat_id", chatId)
            .eq("telegram_bot", BOT)
            .eq("status", "open");

          await tgSendMessage(
            BOT,
            chatId,
            "Здравствуйте! Опишите вашу проблему — оператор ответит в этом чате.",
          );
          return Response.json({ ok: true });
        }

        if (!text) {
          await tgSendMessage(
            BOT,
            chatId,
            "Пожалуйста, опишите проблему текстом. Файлы пока не поддерживаются.",
          );
          return Response.json({ ok: true });
        }

        // Find latest open ticket for this chat
        const { data: existing } = await supabaseAdmin
          .from("support_tickets")
          .select("id")
          .eq("telegram_chat_id", chatId)
          .eq("telegram_bot", BOT)
          .eq("status", "open")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        let ticketId = existing?.id as string | undefined;

        if (!ticketId) {
          // Create new ticket with this first message
          const subject = text.slice(0, 80);
          const { data: created, error: insErr } = await supabaseAdmin
            .from("support_tickets")
            .insert({
              service: SERVICE,
              source: "telegram",
              telegram_chat_id: chatId,
              telegram_user_id: user?.id ?? null,
              telegram_username: username,
              telegram_bot: BOT,
              client_id: displayName(user),
              subject,
              topic: "Telegram",
              status: "open",
            })
            .select("id")
            .single();
          if (insErr || !created) {
            console.error("[tg/horda] ticket insert error", insErr);
            await tgSendMessage(BOT, chatId, "Не удалось создать обращение. Попробуйте позже.");
            return Response.json({ ok: true });
          }
          ticketId = created.id;
        }

        const { error: msgErr } = await supabaseAdmin
          .from("support_messages")
          .insert({
            ticket_id: ticketId,
            sender: "user",
            body: text,
          });
        if (msgErr) {
          console.error("[tg/horda] message insert error", msgErr);
        }

        return Response.json({ ok: true });
      },
      GET: async () => new Response("OK"),
    },
  },
});
