// Server-only Telegram helpers. Never import from client code.
import { createHash } from "crypto";

export type BotKey = "horda";

export const BOT_TOKEN_ENV: Record<BotKey, string> = {
  horda: "TELEGRAM_HORDA_BOT_TOKEN",
};

export const BOT_SERVICE: Record<BotKey, string> = {
  horda: "horda",
};

export function getBotToken(bot: BotKey): string {
  const name = BOT_TOKEN_ENV[bot];
  const token = process.env[name];
  if (!token) throw new Error(`${name} is not configured`);
  return token;
}

export function deriveWebhookSecret(botToken: string): string {
  return createHash("sha256")
    .update(`telegram-webhook:${botToken}`)
    .digest("base64url");
}

type SendOpts = { parse_mode?: "HTML" | "Markdown" };

export async function tgSendMessage(
  bot: BotKey,
  chatId: number,
  text: string,
  opts: SendOpts = {},
): Promise<void> {
  const token = getBotToken(bot);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: text.slice(0, 4000),
      ...opts,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[telegram] sendMessage failed [${res.status}]: ${body}`);
  }
}

export async function tgSendDocument(
  bot: BotKey,
  chatId: number,
  fileUrl: string,
  caption?: string,
): Promise<void> {
  const token = getBotToken(bot);
  const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      document: fileUrl,
      caption: caption?.slice(0, 1000),
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    console.error(`[telegram] sendDocument failed [${res.status}]: ${body}`);
  }
}
