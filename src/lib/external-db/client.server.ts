/**
 * Клиент к внешним БД сервисов. Живёт только на сервере.
 *
 * Мы работаем на Cloudflare Workers, где нет persistent connection pool —
 * каждый запрос выполняется в новом изоляте. Поэтому на КАЖДЫЙ вызов открываем
 * ровно одно короткое TCP-соединение (`max: 1`) и закрываем его в finally.
 * Так внешние БД не перегружаются лишними коннектами.
 */
import postgres from "postgres";
import type { ServiceKey } from "@/lib/services";
import { EXTERNAL_QUERIES, type ExternalQuery } from "@/lib/external-db/queries";

export type QueryResult = {
  name: string;
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  error?: string;
};

async function loadDsn(service: ServiceKey): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("service_db_configs")
    .select("dsn, enabled")
    .eq("service", service)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !data.enabled || !data.dsn) return null;
  return data.dsn as string;
}

function makeClient(dsn: string) {
  return postgres(dsn, {
    max: 1,
    idle_timeout: 1,
    connect_timeout: 8,
    prepare: false,
    // ssl оставляем на усмотрение самой строки подключения (?sslmode=require и т.п.)
  });
}

async function runOne(
  sql: ReturnType<typeof postgres>,
  q: ExternalQuery,
  tgId: bigint | number,
): Promise<QueryResult> {
  try {
    const rows = (await sql.unsafe(q.sql, [tgId as unknown as string])) as unknown as Record<
      string,
      unknown
    >[];
    const limited = q.limit ? rows.slice(0, q.limit) : rows;
    const columns = limited.length > 0 ? Object.keys(limited[0]) : [];
    return {
      name: q.name,
      columns,
      rows: limited,
      rowCount: rows.length,
    };
  } catch (err: any) {
    return {
      name: q.name,
      columns: [],
      rows: [],
      rowCount: 0,
      error: String(err?.message ?? err),
    };
  }
}

export async function runExternalQueries(
  service: ServiceKey,
  tgId: number | bigint,
  kind: "summary" | "extended",
): Promise<{ configured: boolean; results: QueryResult[] }> {
  const dsn = await loadDsn(service);
  if (!dsn) return { configured: false, results: [] };

  const queries = EXTERNAL_QUERIES[service][kind];
  if (queries.length === 0) return { configured: true, results: [] };

  const sql = makeClient(dsn);
  try {
    const results: QueryResult[] = [];
    for (const q of queries) results.push(await runOne(sql, q, tgId));
    return { configured: true, results };
  } finally {
    await sql.end({ timeout: 3 }).catch(() => {});
  }
}

export async function pingDsn(dsn: string): Promise<{ ok: boolean; error?: string }> {
  const sql = makeClient(dsn);
  try {
    await sql`select 1`;
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: String(err?.message ?? err) };
  } finally {
    await sql.end({ timeout: 3 }).catch(() => {});
  }
}
