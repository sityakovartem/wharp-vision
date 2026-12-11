import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isBotKey, type BotKey } from "./telegram.server";

export const setupTelegramWebhook = createServerFn({ method: "POST" })
  .inputValidator((data: { bot: BotKey }) => {
    if (!isBotKey(data?.bot)) throw new Error("Invalid bot");
    return data;
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const { getBotToken, deriveWebhookSecret } = await import("./telegram.server");
    const token = await getBotToken(data.bot);
    const secret = deriveWebhookSecret(token);

    const baseUrl = (process.env.PUBLIC_APP_URL ?? "").replace(/\/+$/, "");
    if (!baseUrl) throw new Error("PUBLIC_APP_URL is not set");
    const webhookUrl = `${baseUrl}/api/public/telegram/${data.bot}`;

    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: webhookUrl,
        secret_token: secret,
        allowed_updates: [
          "message",
          "edited_message",
          "callback_query",
          "my_chat_member",
        ],
        drop_pending_updates: false,
      }),
    });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, body, webhookUrl };
  });
