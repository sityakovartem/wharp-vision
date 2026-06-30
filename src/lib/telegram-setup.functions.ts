import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type BotKey = "horda";

export const setupTelegramWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { bot: BotKey }) => data)
  .handler(async ({ data, context }) => {
    // Admin only
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");

    const { getBotToken, deriveWebhookSecret } = await import("./telegram.server");
    const token = getBotToken(data.bot);
    const secret = deriveWebhookSecret(token);

    const baseUrl =
      process.env.PUBLIC_APP_URL ||
      "https://project--32f1f900-773a-4cdc-aa01-9ff3e63d5492-dev.lovable.app";
    const webhookUrl = `${baseUrl}/api/public/telegram/${data.bot}`;

    const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: webhookUrl,
        secret_token: secret,
        allowed_updates: ["message", "edited_message"],
        drop_pending_updates: false,
      }),
    });
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, body, webhookUrl };
  });
