// Server-only Telegram helpers. Never import from client code.
import { createHash } from "crypto";

export type BotKey = "horda" | "hit";

export const BOT_KEYS: BotKey[] = ["horda", "hit"];

export const BOT_LABEL: Record<BotKey, string> = {
  horda: "Хорда ВПН",
  hit: "HitVPN",
};

export const BOT_TOKEN_ENV: Record<BotKey, string> = {
  horda: "TELEGRAM_HORDA_BOT_TOKEN",
  hit: "TELEGRAM_HIT_BOT_TOKEN",
};

export const BOT_SERVICE: Record<BotKey, string> = {
  horda: "horda",
  hit: "hit",
};

export function isBotKey(v: unknown): v is BotKey {
  return v === "horda" || v === "hit";
}

// Read bot token: DB (bot_configs) first, env fallback.
export async function getBotToken(bot: BotKey): Promise<string> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await (supabaseAdmin as unknown as {
      from: (t: string) => {
        select: (c: string) => {
          eq: (c: string, v: string) => {
            maybeSingle: () => Promise<{ data: { token: string | null } | null }>;
          };
        };
      };
    })
      .from("bot_configs")
      .select("token")
      .eq("bot", bot)
      .maybeSingle();
    if (data?.token) return data.token;
  } catch (err) {
    console.error("[telegram] failed to read bot_configs", err);
  }
  const envName = BOT_TOKEN_ENV[bot];
  const token = process.env[envName];
  if (!token) throw new Error(`Bot token for "${bot}" is not configured`);
  return token;
}

export function deriveWebhookSecret(botToken: string): string {
  return createHash("sha256")
    .update(`telegram-webhook:${botToken}`)
    .digest("base64url");
}

type ReplyMarkup = Record<string, unknown>;

type SendOpts = {
  parse_mode?: "HTML" | "Markdown";
  reply_markup?: ReplyMarkup;
};

async function tgCall(bot: BotKey, method: string, payload: unknown): Promise<unknown> {
  const token = await getBotToken(bot);
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[telegram] ${method} failed [${res.status}]: ${body}`);
  }
  return res.json().catch(() => null);
}

export async function tgSendMessage(
  bot: BotKey,
  chatId: number,
  text: string,
  opts: SendOpts = {},
): Promise<{ ok: boolean; error?: string }> {
  const r = (await tgCall(bot, "sendMessage", {
    chat_id: chatId,
    text: text.slice(0, 4000),
    ...opts,
  })) as { ok?: boolean; description?: string } | null;
  return { ok: !!r?.ok, error: r?.description };
}

export async function tgSendDocument(
  bot: BotKey,
  chatId: number,
  fileUrl: string,
  caption?: string,
): Promise<void> {
  await tgCall(bot, "sendDocument", {
    chat_id: chatId,
    document: fileUrl,
    caption: caption?.slice(0, 1000),
  });
}

export async function tgAnswerCallback(
  bot: BotKey,
  callbackId: string,
  text?: string,
): Promise<void> {
  await tgCall(bot, "answerCallbackQuery", {
    callback_query_id: callbackId,
    text: text?.slice(0, 200),
  });
}

export async function tgEditReplyMarkup(
  bot: BotKey,
  chatId: number,
  messageId: number,
  reply_markup: ReplyMarkup | null,
): Promise<void> {
  await tgCall(bot, "editMessageReplyMarkup", {
    chat_id: chatId,
    message_id: messageId,
    reply_markup: reply_markup ?? { inline_keyboard: [] },
  });
}

// Builds inline keyboard for topic selection (2 columns).
export function topicsKeyboard(topics: readonly string[]): ReplyMarkup {
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < topics.length; i += 2) {
    const row = [topics[i], topics[i + 1]]
      .filter((t): t is string => Boolean(t))
      .map((t, j) => ({
        text: t,
        callback_data: `topic:${i + j}`,
      }));
    rows.push(row);
  }
  return { inline_keyboard: rows };
}

export function ratingKeyboard(ticketId: string): ReplyMarkup {
  return {
    inline_keyboard: [
      [1, 2, 3, 4, 5].map((n) => ({
        text: `${n} ⭐`,
        callback_data: `rate:${ticketId}:${n}`,
      })),
    ],
  };
}

// Persistent reply keyboard with a "close ticket" button — shown while chatting.
export function chattingKeyboard(): ReplyMarkup {
  return {
    keyboard: [[{ text: "❌ Закрыть обращение" }]],
    resize_keyboard: true,
    is_persistent: true,
  };
}

export function removeKeyboard(): ReplyMarkup {
  return { remove_keyboard: true };
}
