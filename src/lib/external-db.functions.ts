import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isServiceKey, type ServiceKey } from "@/lib/services";
import type { QueryResult } from "@/lib/external-db/client.server";

async function ensureAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error || !data) throw new Error("Forbidden");
}

function maskDsn(dsn: string): string {
  try {
    // postgresql://user:pass@host:port/db?...
    return dsn.replace(/(:\/\/[^:@/]+:)([^@]+)(@)/, "$1***$3");
  } catch {
    return "***";
  }
}

export type ServiceDbConfigDto = {
  service: ServiceKey;
  dsn_masked: string;
  has_dsn: boolean;
  enabled: boolean;
  note: string | null;
  updated_at: string | null;
};

export const listServiceDbConfigs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<ServiceDbConfigDto[]> => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const services: ServiceKey[] = ["wharp", "horda", "hit", "polus"];
    const { data, error } = await supabaseAdmin
      .from("service_db_configs")
      .select("service, dsn, enabled, note, updated_at");
    if (error) throw new Error(error.message);
    const byService = new Map((data ?? []).map((r: any) => [r.service, r]));
    return services.map((s) => {
      const r: any = byService.get(s);
      return {
        service: s,
        dsn_masked: r?.dsn ? maskDsn(r.dsn) : "",
        has_dsn: !!r?.dsn,
        enabled: r?.enabled ?? false,
        note: r?.note ?? null,
        updated_at: r?.updated_at ?? null,
      };
    });
  });

export const saveServiceDbConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { service: string; dsn?: string; enabled?: boolean; note?: string | null }) => {
    if (!isServiceKey(input.service)) throw new Error("bad service");
    return input;
  })
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    type Patch = {
      service: string;
      dsn?: string;
      enabled?: boolean;
      note?: string | null;
      updated_at: string;
      updated_by: string | null;
    };
    const patch: Patch = {
      service: data.service,
      updated_at: new Date().toISOString(),
      updated_by: context.userId,
    };
    if (typeof data.dsn === "string" && data.dsn.trim().length > 0) {
      patch.dsn = data.dsn.trim();
    }
    if (typeof data.enabled === "boolean") patch.enabled = data.enabled;
    if (data.note !== undefined) patch.note = data.note;

    const { data: existing } = await supabaseAdmin
      .from("service_db_configs")
      .select("service")
      .eq("service", data.service)
      .maybeSingle();

    if (!existing && !patch.dsn) throw new Error("Укажите строку подключения");

    if (existing) {
      const { error } = await supabaseAdmin
        .from("service_db_configs")
        .update(patch)
        .eq("service", data.service);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin
        .from("service_db_configs")
        .insert(patch as Patch & { dsn: string });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const deleteServiceDbConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { service: string }) => {
    if (!isServiceKey(input.service)) throw new Error("bad service");
    return input;
  })
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("service_db_configs")
      .delete()
      .eq("service", data.service);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const testServiceDbConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { service: string; dsn?: string }) => {
    if (!isServiceKey(input.service)) throw new Error("bad service");
    return input;
  })
  .handler(async ({ data, context }) => {
    await ensureAdmin(context.supabase, context.userId);
    const { pingDsn } = await import("@/lib/external-db/client.server");

    let dsn = data.dsn?.trim();
    if (!dsn) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row } = await supabaseAdmin
        .from("service_db_configs")
        .select("dsn")
        .eq("service", data.service)
        .maybeSingle();
      dsn = row?.dsn ?? undefined;
    }
    if (!dsn) return { ok: false, error: "нет строки подключения" };
    return await pingDsn(dsn, data.service as ServiceKey);
  });

export type ExternalUserData = {
  configured: boolean;
  service: ServiceKey;
  tg_id: number | null;
  results: QueryResult[];
};

async function loadTicketForOperator(supabase: any, ticketId: string) {
  const { data, error } = await supabase
    .from("support_tickets")
    .select("id, service, telegram_user_id, source")
    .eq("id", ticketId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Ticket not found");
  return data;
}

export const getExternalUserData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { ticket_id: string; kind: "summary" | "extended" }) => {
    if (!input.ticket_id) throw new Error("ticket_id required");
    if (input.kind !== "summary" && input.kind !== "extended") throw new Error("bad kind");
    return input;
  })
  .handler(async ({ data, context }): Promise<ExternalUserData> => {
    // RLS уже проверит, что оператор имеет доступ к тикету
    const ticket = await loadTicketForOperator(context.supabase, data.ticket_id);
    const service = ticket.service as ServiceKey;
    const tgId = ticket.telegram_user_id as number | null;
    if (!isServiceKey(service)) {
      return { configured: false, service: service as ServiceKey, tg_id: tgId, results: [] };
    }
    if (!tgId) {
      return { configured: false, service, tg_id: null, results: [] };
    }
    const { runExternalQueries } = await import("@/lib/external-db/client.server");
    const { configured, results } = await runExternalQueries(service, tgId, data.kind);
    return { configured, service, tg_id: tgId, results };
  });
