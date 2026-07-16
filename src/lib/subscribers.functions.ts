import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isBotKey, type BotKey, tgSendMessage } from "./telegram.server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function ensureAdmin(context: any): Promise<void> {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (!data) throw new Error("Forbidden");
}

export type SubscriberRow = {
  chat_id: number;
  bot: string;
  username: string | null;
  first_name: string | null;
  last_name: string | null;
  source_key: string | null;
  blocked: boolean;
  subscribed_at: string;
};

export const listSubscribers = createServerFn({ method: "POST" })
  .inputValidator((d: {
    bot: BotKey;
    q?: string;
    blocked?: "all" | "active" | "blocked";
    offset?: number;
    limit?: number;
  }) => {
    if (!isBotKey(d?.bot)) throw new Error("Invalid bot");
    return {
      bot: d.bot,
      q: (d.q ?? "").trim().slice(0, 100),
      blocked: d.blocked ?? "active",
      offset: Math.max(0, d.offset ?? 0),
      limit: Math.min(200, Math.max(10, d.limit ?? 50)),
    };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ rows: SubscriberRow[]; total: number }> => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let qb: any = (supabaseAdmin as any)
      .from("telegram_subscribers")
      .select("chat_id,bot,username,first_name,last_name,source_key,blocked,subscribed_at", { count: "exact" })
      .eq("bot", data.bot);
    if (data.blocked === "active") qb = qb.eq("blocked", false);
    else if (data.blocked === "blocked") qb = qb.eq("blocked", true);
    if (data.q) {
      const term = data.q.replace(/[%_]/g, "\\$&");
      if (/^\d+$/.test(term)) qb = qb.eq("chat_id", Number(term));
      else qb = qb.or(`username.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`);
    }
    qb = qb.order("subscribed_at", { ascending: false }).range(data.offset, data.offset + data.limit - 1);
    const { data: rows, count, error } = await qb;
    if (error) throw new Error(error.message);
    return { rows: (rows ?? []) as SubscriberRow[], total: count ?? 0 };
  });

export type BroadcastBatchResult = {
  sent: number;
  failed: number;
  blockedNow: number;
  processed: number;
  total: number;
  nextOffset: number;
  hasMore: boolean;
};

export const broadcastBatch = createServerFn({ method: "POST" })
  .inputValidator((d: { bot: BotKey; text: string; offset?: number; batchSize?: number }) => {
    if (!isBotKey(d?.bot)) throw new Error("Invalid bot");
    const text = (d?.text ?? "").trim();
    if (!text) throw new Error("Empty text");
    if (text.length > 4000) throw new Error("Text too long");
    return {
      bot: d.bot,
      text,
      offset: Math.max(0, d.offset ?? 0),
      batchSize: Math.min(200, Math.max(10, d.batchSize ?? 100)),
    };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<BroadcastBatchResult> => {
    await ensureAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adm: any = supabaseAdmin;
    const { count: total } = await adm
      .from("telegram_subscribers")
      .select("chat_id", { count: "exact", head: true })
      .eq("bot", data.bot)
      .eq("blocked", false);

    const totalCount = total ?? 0;
    const { data: rows, error } = await adm
      .from("telegram_subscribers")
      .select("chat_id")
      .eq("bot", data.bot)
      .eq("blocked", false)
      .order("chat_id", { ascending: true })
      .range(data.offset, data.offset + data.batchSize - 1);
    if (error) throw new Error(error.message);

    const list = (rows ?? []) as { chat_id: number }[];
    let sent = 0;
    let failed = 0;
    let blockedNow = 0;
    const blockedIds: number[] = [];

    // Run in chunks of 25 in parallel to respect Telegram ~30 msg/sec global limit.
    const CHUNK = 25;
    for (let i = 0; i < list.length; i += CHUNK) {
      const chunk = list.slice(i, i + CHUNK);
      const results = await Promise.all(
        chunk.map((r) => tgSendMessage(data.bot, r.chat_id, data.text)),
      );
      results.forEach((res, idx) => {
        if (res.ok) {
          sent++;
        } else {
          failed++;
          const err = (res.error ?? "").toLowerCase();
          if (err.includes("blocked") || err.includes("deactivated") || err.includes("chat not found") || err.includes("user is deactivated")) {
            blockedNow++;
            blockedIds.push(chunk[idx].chat_id);
          }
        }
      });
      // small pause between chunks
      if (i + CHUNK < list.length) await new Promise((r) => setTimeout(r, 1000));
    }

    if (blockedIds.length) {
      await adm
        .from("telegram_subscribers")
        .update({ blocked: true, updated_at: new Date().toISOString() })
        .eq("bot", data.bot)
        .in("chat_id", blockedIds);
    }

    const processed = data.offset + list.length;
    return {
      sent,
      failed,
      blockedNow,
      processed,
      total: totalCount,
      nextOffset: processed,
      hasMore: list.length === data.batchSize,
    };
  });

export type ClosedTicketRow = {
  id: string;
  subject: string | null;
  topic: string | null;
  service: string;
  source: string | null;
  telegram_username: string | null;
  telegram_chat_id: number | null;
  telegram_bot: string | null;
  created_at: string;
  closed_at: string | null;
  rating: number | null;
  operator_id: string | null;
};

export const listClosedTickets = createServerFn({ method: "POST" })
  .inputValidator((d: {
    service?: string;
    q?: string;
    offset?: number;
    limit?: number;
  }) => ({
    service: d?.service && d.service !== "all" ? d.service : null,
    q: (d?.q ?? "").trim().slice(0, 100),
    offset: Math.max(0, d?.offset ?? 0),
    limit: Math.min(200, Math.max(10, d?.limit ?? 50)),
  }))
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ rows: ClosedTicketRow[]; total: number }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });

    let allowedServices: string[] | null = null; // null = all
    if (!isAdmin) {
      const { data: opSvcs } = await context.supabase.rpc("operator_services", {
        _user_id: context.userId,
      });
      const list = (opSvcs ?? []) as string[];
      if (!list.length) throw new Error("Forbidden");
      allowedServices = list;
    }

    let serviceFilter: string | null = data.service;
    if (allowedServices) {
      if (serviceFilter && !allowedServices.includes(serviceFilter)) {
        throw new Error("Forbidden");
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let qb: any = (supabaseAdmin as any)
      .from("support_tickets")
      .select(
        "id,subject,topic,service,source,telegram_username,telegram_chat_id,telegram_bot,created_at,closed_at,rating,operator_id",
        { count: "exact" },
      )
      .eq("status", "closed");
    if (serviceFilter) {
      qb = qb.eq("service", serviceFilter);
    } else if (allowedServices) {
      qb = qb.in("service", allowedServices);
    }
    if (data.q) {
      const term = data.q.replace(/[%_]/g, "\\$&");
      qb = qb.or(
        `subject.ilike.%${term}%,topic.ilike.%${term}%,telegram_username.ilike.%${term}%`,
      );
    }
    qb = qb.order("closed_at", { ascending: false, nullsFirst: false }).range(data.offset, data.offset + data.limit - 1);
    const { data: rows, count, error } = await qb;
    if (error) throw new Error(error.message);
    return { rows: (rows ?? []) as ClosedTicketRow[], total: count ?? 0 };
  });

export type UserTicketRow = {
  id: string;
  subject: string | null;
  topic: string | null;
  service: string;
  status: string;
  telegram_username: string | null;
  telegram_bot: string | null;
  created_at: string;
  closed_at: string | null;
  rating: number | null;
};

export const listTicketsByTelegramUserId = createServerFn({ method: "POST" })
  .inputValidator((d: { tg_user_id: number; limit?: number }) => {
    const id = Number(d?.tg_user_id);
    if (!Number.isFinite(id) || id <= 0) throw new Error("bad tg_user_id");
    return { tg_user_id: id, limit: Math.min(200, Math.max(10, d?.limit ?? 100)) };
  })
  .middleware([requireSupabaseAuth])
  .handler(async ({ data, context }): Promise<{ rows: UserTicketRow[]; total: number }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    let allowedServices: string[] | null = null;
    if (!isAdmin) {
      const { data: opSvcs } = await context.supabase.rpc("operator_services", {
        _user_id: context.userId,
      });
      const list = (opSvcs ?? []) as string[];
      if (!list.length) throw new Error("Forbidden");
      allowedServices = list;
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let qb: any = (supabaseAdmin as any)
      .from("support_tickets")
      .select(
        "id,subject,topic,service,status,telegram_username,telegram_bot,created_at,closed_at,rating",
        { count: "exact" },
      )
      .eq("telegram_user_id", data.tg_user_id);
    if (allowedServices) qb = qb.in("service", allowedServices);
    qb = qb.order("created_at", { ascending: false }).limit(data.limit);
    const { data: rows, count, error } = await qb;
    if (error) throw new Error(error.message);
    return { rows: (rows ?? []) as UserTicketRow[], total: count ?? 0 };
  });

