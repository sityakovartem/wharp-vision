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
  filename?: string,
): Promise<{ ok: boolean; error?: string }> {
  const token = await getBotToken(bot);
  // Prefer multipart upload: signed/private URLs and unusual
  // content-dispositions often make Telegram's URL fetcher fail
  // (especially for PDFs). Fetch bytes ourselves and stream them.
  try {
    const fileRes = await fetch(fileUrl);
    if (!fileRes.ok) throw new Error(`fetch ${fileRes.status}`);
    const contentType =
      fileRes.headers.get("content-type") ?? "application/octet-stream";
    const bytes = await fileRes.arrayBuffer();
    const form = new FormData();
    form.append("chat_id", String(chatId));
    if (caption) form.append("caption", caption.slice(0, 1000));
    const name = filename || fileUrl.split("/").pop()?.split("?")[0] || "file";
    form.append("document", new Blob([bytes], { type: contentType }), name);
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendDocument`,
      { method: "POST", body: form },
    );
    if (res.ok) return { ok: true };
    const body = await res.text().catch(() => "");
    console.error(`[telegram] sendDocument multipart failed [${res.status}]: ${body}`);
  } catch (err) {
    console.error("[telegram] sendDocument multipart error", err);
  }
  // Fallback: let Telegram fetch the URL itself.
  const r = (await tgCall(bot, "sendDocument", {
    chat_id: chatId,
    document: fileUrl,
    caption: caption?.slice(0, 1000),
  })) as { ok?: boolean; description?: string } | null;
  return { ok: !!r?.ok, error: r?.description };
}

// Fetch file metadata (file_path) by file_id.
export async function tgGetFilePath(bot: BotKey, fileId: string): Promise<string | null> {
  const r = (await tgCall(bot, "getFile", { file_id: fileId })) as
    | { ok?: boolean; result?: { file_path?: string } }
    | null;
  return r?.result?.file_path ?? null;
}

// Download file bytes from Telegram CDN using bot token.
export async function tgDownloadFile(
  bot: BotKey,
  filePath: string,
): Promise<{ bytes: ArrayBuffer; contentType: string } | null> {
  const token = await getBotToken(bot);
  const res = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`);
  if (!res.ok) {
    console.error(`[telegram] file download failed [${res.status}]`);
    return null;
  }
  const contentType = res.headers.get("content-type") ?? "application/octet-stream";
  const bytes = await res.arrayBuffer();
  return { bytes, contentType };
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

// Builds inline keyboard for topic selection: one topic per row + pagination.
export const TOPICS_PAGE_SIZE = 8;
export function topicsKeyboard(topics: readonly string[], page = 0): ReplyMarkup {
  const pageSize = TOPICS_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(topics.length / pageSize));
  const current = Math.min(Math.max(0, page), totalPages - 1);
  const start = current * pageSize;
  const slice = topics.slice(start, start + pageSize);
  const rows: { text: string; callback_data: string }[][] = slice.map((t, j) => [
    { text: t, callback_data: `topic:${start + j}` },
  ]);
  if (totalPages > 1) {
    const nav: { text: string; callback_data: string }[] = [];
    nav.push({
      text: current > 0 ? "‹ Назад" : " ",
      callback_data: current > 0 ? `topicpg:${current - 1}` : "topicpg:noop",
    });
    nav.push({ text: `${current + 1}/${totalPages}`, callback_data: "topicpg:noop" });
    nav.push({
      text: current < totalPages - 1 ? "Вперёд ›" : " ",
      callback_data: current < totalPages - 1 ? `topicpg:${current + 1}` : "topicpg:noop",
    });
    rows.push(nav);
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

export const CALL_OPERATOR_BUTTON = "👤 Позвать оператора";

// Persistent reply keyboard with a "close ticket" button — shown while chatting.
// While the AI is answering, it also has a "call operator" button.
export function chattingKeyboard(withOperatorButton = false): ReplyMarkup {
  return {
    keyboard: withOperatorButton
      ? [[{ text: CALL_OPERATOR_BUTTON }], [{ text: "❌ Закрыть обращение" }]]
      : [[{ text: "❌ Закрыть обращение" }]],
    resize_keyboard: true,
    is_persistent: true,
  };
}

export function removeKeyboard(): ReplyMarkup {
  return { remove_keyboard: true };
}

// "печатает…" в чате (держится ~5 секунд).
export async function tgSendChatAction(
  bot: BotKey,
  chatId: number,
  action: "typing" = "typing",
): Promise<void> {
  try {
    await tgCall(bot, "sendChatAction", { chat_id: chatId, action });
  } catch {
    /* ignore */
  }
}
