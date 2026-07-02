import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function clientIp(): string | null {
  const hdrs = [
    "cf-connecting-ip",
    "x-real-ip",
    "x-forwarded-for",
  ];
  for (const h of hdrs) {
    const v = getRequestHeader(h);
    if (v) return v.split(",")[0]!.trim();
  }
  return null;
}

/** Called every ~30–60s while an operator/admin has the panel open. */
export const heartbeat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ip = clientIp();
    const ua = getRequestHeader("user-agent") ?? "";
    const { error } = await context.supabase.rpc("record_user_activity", {
      _ip: ip ?? "",
      _ua: ua,
    });

    if (error) throw new Error(error.message);
    return { ok: true };
  });

async function ensureAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error || !data) throw new Error("Forbidden");
}

export type ActivityDailyRow = {
  user_id: string;
  minutes_online: number;
  tickets_closed: number;
  first_seen: string | null;
  last_seen: string | null;
};

/** Aggregated stats for one day-window [from, to). */
export const getActivityDaily = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { from: string; to: string }) => d)
  .handler(async ({ context, data }): Promise<ActivityDailyRow[]> => {
    await ensureAdmin(context.supabase, context.userId);
    const { data: rows, error } = await context.supabase.rpc(
      "get_user_activity_daily",
      { _from: data.from, _to: data.to },
    );
    if (error) throw new Error(error.message);
    return (rows ?? []) as ActivityDailyRow[];
  });

export type UserSession = {
  started_at: string;
  ended_at: string;
  minutes: number;
  ips: string[];
  user_agents: string[];
};

/**
 * Full activity for one user across [from, to). Groups minute-pings into
 * sessions (gap > 5 min = new session).
 */
export const getUserActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; days?: number }) => d)
  .handler(async ({ context, data }) => {
    await ensureAdmin(context.supabase, context.userId);
    const days = Math.min(60, Math.max(1, data.days ?? 14));
    const from = new Date(Date.now() - days * 86400_000).toISOString();

    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const { data: rows, error } = await supabaseAdmin
      .from("user_activity")
      .select("minute, ip, user_agent")
      .eq("user_id", data.user_id)
      .gte("minute", from)
      .order("minute", { ascending: true });
    if (error) throw new Error(error.message);

    const list = (rows ?? []) as Array<{
      minute: string;
      ip: string | null;
      user_agent: string | null;
    }>;

    const sessions: UserSession[] = [];
    const GAP_MS = 5 * 60_000;
    let cur: {
      start: number;
      end: number;
      ips: Set<string>;
      uas: Set<string>;
      count: number;
    } | null = null;

    for (const r of list) {
      const t = new Date(r.minute).getTime();
      if (!cur || t - cur.end > GAP_MS) {
        if (cur) {
          sessions.push({
            started_at: new Date(cur.start).toISOString(),
            ended_at: new Date(cur.end + 60_000).toISOString(),
            minutes: cur.count,
            ips: Array.from(cur.ips),
            user_agents: Array.from(cur.uas),
          });
        }
        cur = {
          start: t,
          end: t,
          ips: new Set(),
          uas: new Set(),
          count: 0,
        };
      }
      cur.end = t;
      cur.count += 1;
      if (r.ip) cur.ips.add(r.ip);
      if (r.user_agent) cur.uas.add(r.user_agent);
    }
    if (cur) {
      sessions.push({
        started_at: new Date(cur.start).toISOString(),
        ended_at: new Date(cur.end + 60_000).toISOString(),
        minutes: cur.count,
        ips: Array.from(cur.ips),
        user_agents: Array.from(cur.uas),
      });
    }

    sessions.reverse(); // newest first
    return { sessions };
  });
