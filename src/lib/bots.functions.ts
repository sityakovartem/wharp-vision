import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { BOT_KEYS, isBotKey, type BotKey } from "./telegram.server";

async function ensureAdmin(context: {
  supabase: { rpc: (n: string, p: unknown) => Promise<{ data: unknown }> };
  userId: string;
}): Promise<void> {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!data) throw new Error("Forbidden");
}

export type BotInfo = {
  bot: BotKey;
  hasToken: boolean;
  tokenPreview: string | null;
  updatedAt: string | null;
  webhookUrl: string | null;
  subscribers: number;
  blocked: number;
};

export const listBots = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<BotInfo[]> => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const out: BotInfo[] = [];
    for (const bot of BOT_KEYS) {
      const { data: cfg } = await (supabaseAdmin as unknown as {
        from: (t: string) => {
          select: (c: string) => {
            eq: (c: string, v: string) => {
              maybeSingle: () => Promise<{
                data: { token: string | null; updated_at: string | null; webhook_url: string | null } | null;
              }>;
            };
          };
        };
      })
        .from("bot_configs")
        .select("token, updated_at, webhook_url")
        .eq("bot", bot)
        .maybeSingle();

      const [{ count: total }, { count: blocked }] = await Promise.all([
        (supabaseAdmin as unknown as {
          from: (t: string) => {
            select: (c: string, o: unknown) => {
              eq: (c: string, v: string) => Promise<{ count: number | null }>;
            };
          };
        })
          .from("telegram_subscribers")
          .select("chat_id", { count: "exact", head: true })
          .eq("bot", bot),
        (supabaseAdmin as unknown as {
          from: (t: string) => {
            select: (c: string, o: unknown) => {
              eq: (c: string, v: string) => {
                eq: (c: string, v: boolean) => Promise<{ count: number | null }>;
              };
            };
          };
        })
          .from("telegram_subscribers")
          .select("chat_id", { count: "exact", head: true })
          .eq("bot", bot)
          .eq("blocked", true),
      ]);

      const tok = cfg?.token ?? null;
      out.push({
        bot,
        hasToken: !!tok,
        tokenPreview: tok ? `${tok.slice(0, 6)}…${tok.slice(-4)}` : null,
        updatedAt: cfg?.updated_at ?? null,
        webhookUrl: cfg?.webhook_url ?? null,
        subscribers: total ?? 0,
        blocked: blocked ?? 0,
      });
    }
    return out;
  });

export const saveBotToken = createServerFn({ method: "POST" })
  .inputValidator((d: { bot: BotKey; token: string }) => {
    if (!isBotKey(d?.bot)) throw new Error("Invalid bot");
    const t = (d?.token ?? "").trim();
    if (!/^\d+:[A-Za-z0-9_-]{30,}$/.test(t)) throw new Error("Invalid token format");
    return { bot: d.bot, token: t };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as unknown as {
      from: (t: string) => {
        upsert: (v: unknown, o?: unknown) => Promise<{ error: { message: string } | null }>;
      };
    })
      .from("bot_configs")
      .upsert(
        {
          bot: data.bot,
          token: data.token,
          updated_at: new Date().toISOString(),
          updated_by: context.userId,
        },
        { onConflict: "bot" },
      );
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const deleteBotToken = createServerFn({ method: "POST" })
  .inputValidator((d: { bot: BotKey }) => {
    if (!isBotKey(d?.bot)) throw new Error("Invalid bot");
    return d;
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }) => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (supabaseAdmin as unknown as {
      from: (t: string) => {
        delete: () => { eq: (c: string, v: string) => Promise<unknown> };
      };
    })
      .from("bot_configs")
      .delete()
      .eq("bot", data.bot);
    return { ok: true as const };
  });
