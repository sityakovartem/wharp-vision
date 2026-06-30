import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "crypto";
import {
  deriveWebhookSecret,
  getBotToken,
  tgSendMessage,
  tgAnswerCallback,
  tgEditReplyMarkup,
  topicsKeyboard,
  chattingKeyboard,
  removeKeyboard,
  ratingKeyboard,
  type BotKey,
} from "@/lib/telegram.server";
import { TOPICS } from "@/lib/topics";

const BOT: BotKey = "horda";
const SERVICE = "horda";
const CLOSE_BUTTON = "❌ Закрыть обращение";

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

type TgCallback = {
  id: string;
  from?: TgUser;
  message?: TgMessage;
  data?: string;
};

type Session = {
  chat_id: number;
  bot: string;
  state: string;
  topic: string | null;
  rated_ticket_id: string | null;
};

function displayName(u?: TgUser): string {
  if (!u) return "—";
  const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
  return u.username ? `@${u.username}` : name || String(u.id);
}

async function getSession(admin: any, chatId: number): Promise<Session | null> {
  const { data } = await admin
    .from("telegram_sessions")
    .select("*")
    .eq("chat_id", chatId)
    .eq("bot", BOT)
    .maybeSingle();
  return (data as Session | null) ?? null;
}

async function setSession(
  admin: any,
  chatId: number,
  patch: Partial<Omit<Session, "chat_id" | "bot">>,
): Promise<void> {
  await admin.from("telegram_sessions").upsert(
    {
      chat_id: chatId,
      bot: BOT,
      state: patch.state ?? "idle",
      topic: patch.topic ?? null,
      rated_ticket_id: patch.rated_ticket_id ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "chat_id,bot" },
  );
}

async function findOpenTicket(
  admin: any,
  chatId: number,
): Promise<{ id: string } | null> {
  const { data } = await admin
    .from("support_tickets")
    .select("id")
    .eq("telegram_chat_id", chatId)
    .eq("telegram_bot", BOT)
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { id: string } | null) ?? null;
}

async function closeOpenTickets(admin: any, chatId: number): Promise<void> {
  await admin
    .from("support_tickets")
    .update({ status: "closed", closed_at: new Date().toISOString() })
    .eq("telegram_chat_id", chatId)
    .eq("telegram_bot", BOT)
    .eq("status", "open");
}

async function startFlow(admin: any, chatId: number): Promise<void> {
  await closeOpenTickets(admin, chatId);
  await setSession(admin, chatId, { state: "awaiting_topic" });
  await tgSendMessage(
    BOT,
    chatId,
    "👋 Здравствуйте! Я бот поддержки Хорда ВПН.\n\nВыберите тему обращения кнопкой ниже или нажмите «Другая», чтобы описать свою.",
    { reply_markup: topicsKeyboard(TOPICS) },
  );
}

async function handleMessage(admin: any, msg: TgMessage): Promise<void> {
  const chatId = msg.chat.id;
  const user = msg.from;
  const text = (msg.text ?? msg.caption ?? "").trim();
  const isStart = text === "/start" || text.startsWith("/start ");
  const isClose = text === "/close" || text === CLOSE_BUTTON;

  if (isStart) {
    await startFlow(admin, chatId);
    return;
  }

  if (isClose) {
    const open = await findOpenTicket(admin, chatId);
    if (open) {
      await admin
        .from("support_tickets")
        .update({ status: "closed", closed_at: new Date().toISOString() })
        .eq("id", open.id);
      await tgSendMessage(
        BOT,
        chatId,
        "Обращение закрыто. Спасибо!",
        { reply_markup: removeKeyboard() },
      );
      await tgSendMessage(
        BOT,
        chatId,
        "Пожалуйста, оцените работу оператора:",
        { reply_markup: ratingKeyboard(open.id) },
      );
      await setSession(admin, chatId, {
        state: "awaiting_rating",
        rated_ticket_id: open.id,
      });
    } else {
      await tgSendMessage(BOT, chatId, "Нет открытых обращений. Нажмите /start, чтобы создать новое.");
    }
    return;
  }

  const session = await getSession(admin, chatId);
  const state = session?.state ?? "idle";

  if (state === "idle") {
    await startFlow(admin, chatId);
    return;
  }

  if (state === "awaiting_topic") {
    // Maybe the user typed a topic name instead of pressing a button
    const matched = TOPICS.find((t) => t.toLowerCase() === text.toLowerCase());
    if (matched && matched !== "Другая") {
      await setSession(admin, chatId, { state: "awaiting_message", topic: matched });
      await tgSendMessage(
        BOT,
        chatId,
        `Тема: «${matched}».\nТеперь подробно опишите проблему одним сообщением.`,
      );
      return;
    }
    await tgSendMessage(
      BOT,
      chatId,
      "Пожалуйста, выберите тему кнопкой ниже.",
      { reply_markup: topicsKeyboard(TOPICS) },
    );
    return;
  }

  if (state === "awaiting_custom_topic") {
    if (!text) {
      await tgSendMessage(BOT, chatId, "Опишите тему текстом.");
      return;
    }
    const topic = text.slice(0, 100);
    await setSession(admin, chatId, { state: "awaiting_message", topic });
    await tgSendMessage(
      BOT,
      chatId,
      `Тема: «${topic}».\nТеперь подробно опишите проблему одним сообщением.`,
    );
    return;
  }

  if (state === "awaiting_message") {
    if (!text) {
      await tgSendMessage(BOT, chatId, "Опишите проблему текстом.");
      return;
    }
    const topic = session?.topic ?? "Telegram";
    const subject = text.slice(0, 80);
    const { data: created, error: insErr } = await admin
      .from("support_tickets")
      .insert({
        service: SERVICE,
        source: "telegram",
        telegram_chat_id: chatId,
        telegram_user_id: user?.id ?? null,
        telegram_username: user?.username ?? null,
        telegram_bot: BOT,
        client_id: displayName(user),
        subject,
        topic,
        status: "open",
      })
      .select("id")
      .single();
    if (insErr || !created) {
      console.error("[tg/horda] ticket insert error", insErr);
      await tgSendMessage(BOT, chatId, "Не удалось создать обращение. Попробуйте позже.");
      return;
    }
    await admin.from("support_messages").insert({
      ticket_id: created.id,
      sender: "user",
      body: text,
    });
    await setSession(admin, chatId, { state: "chatting", topic });
    await tgSendMessage(
      BOT,
      chatId,
      "✅ Обращение создано. Оператор скоро ответит — пишите сюда любые уточнения.\n\nКнопкой ниже вы можете закрыть обращение в любой момент.",
      { reply_markup: chattingKeyboard() },
    );
    return;
  }

  if (state === "chatting") {
    if (!text) {
      await tgSendMessage(BOT, chatId, "Отправьте текстовое сообщение. Файлы пока не поддерживаются.");
      return;
    }
    const open = await findOpenTicket(admin, chatId);
    if (!open) {
      // Ticket got closed elsewhere — restart
      await startFlow(admin, chatId);
      return;
    }
    await admin.from("support_messages").insert({
      ticket_id: open.id,
      sender: "user",
      body: text,
    });
    return;
  }

  if (state === "awaiting_rating") {
    // User typed a comment after rating, or skipped rating; save as comment if ticket already rated
    if (session?.rated_ticket_id && text) {
      const { data: t } = await admin
        .from("support_tickets")
        .select("rating")
        .eq("id", session.rated_ticket_id)
        .maybeSingle();
      if ((t as { rating: number | null } | null)?.rating) {
        await admin
          .from("support_tickets")
          .update({ rating_comment: text.slice(0, 1000) })
          .eq("id", session.rated_ticket_id);
        await tgSendMessage(BOT, chatId, "Спасибо за отзыв! Нажмите /start, чтобы создать новое обращение.");
        await setSession(admin, chatId, { state: "idle" });
        return;
      }
    }
    await tgSendMessage(BOT, chatId, "Нажмите /start, чтобы создать новое обращение.");
    return;
  }
}

async function handleCallback(admin: any, cb: TgCallback): Promise<void> {
  const data = cb.data ?? "";
  const chatId = cb.message?.chat?.id;
  const messageId = cb.message?.message_id;
  if (!chatId || !messageId) {
    await tgAnswerCallback(BOT, cb.id);
    return;
  }

  if (data.startsWith("topic:")) {
    const idx = Number(data.slice("topic:".length));
    const topic = TOPICS[idx];
    if (!topic) {
      await tgAnswerCallback(BOT, cb.id, "Неизвестная тема");
      return;
    }
    await tgAnswerCallback(BOT, cb.id, topic);
    await tgEditReplyMarkup(BOT, chatId, messageId, null);
    if (topic === "Другая") {
      await setSession(admin, chatId, { state: "awaiting_custom_topic" });
      await tgSendMessage(BOT, chatId, "Опишите тему обращения одним коротким сообщением.");
    } else {
      await setSession(admin, chatId, { state: "awaiting_message", topic });
      await tgSendMessage(
        BOT,
        chatId,
        `Тема: «${topic}».\nТеперь подробно опишите проблему одним сообщением.`,
      );
    }
    return;
  }

  if (data.startsWith("rate:")) {
    const [, ticketId, nStr] = data.split(":");
    const n = Number(nStr);
    if (!ticketId || !Number.isFinite(n) || n < 1 || n > 5) {
      await tgAnswerCallback(BOT, cb.id, "Неверная оценка");
      return;
    }
    await admin
      .from("support_tickets")
      .update({ rating: n })
      .eq("id", ticketId);
    await tgAnswerCallback(BOT, cb.id, `Оценка: ${n}`);
    await tgEditReplyMarkup(BOT, chatId, messageId, null);
    await tgSendMessage(
      BOT,
      chatId,
      `Спасибо за оценку (${"⭐".repeat(n)})!\n\nЕсли хотите оставить комментарий — напишите его одним сообщением. Или нажмите /start, чтобы создать новое обращение.`,
    );
    await setSession(admin, chatId, {
      state: "awaiting_rating",
      rated_ticket_id: ticketId,
    });
    return;
  }

  await tgAnswerCallback(BOT, cb.id);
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

        const update = (await request.json().catch(() => null)) as
          | {
              update_id?: number;
              message?: TgMessage;
              edited_message?: TgMessage;
              callback_query?: TgCallback;
            }
          | null;
        if (!update) return Response.json({ ok: true });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const admin = supabaseAdmin as unknown as {
          from: (t: string) => any;
        };

        try {
          if (update.callback_query) {
            await handleCallback(admin, update.callback_query);
          } else {
            const msg = update.message ?? update.edited_message;
            if (msg?.chat?.id) await handleMessage(admin, msg);
          }
        } catch (err) {
          console.error("[tg/horda] handler error", err);
        }

        return Response.json({ ok: true });
      },
      GET: async () => new Response("OK"),
    },
  },
});
