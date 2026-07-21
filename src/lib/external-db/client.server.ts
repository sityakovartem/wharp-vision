/**
 * Клиент к внешним БД сервисов. Живёт только на сервере.
 *
 * Мы работаем на Cloudflare Workers, где postgres.js не помещается в лимит
 * памяти воркера. Поэтому фактическое соединение с внешней БД делает
 * Supabase Edge Function `db-proxy` (Deno), а мы ходим к нему через fetch.
 */
import type { ServiceKey } from "@/lib/services";
import { EXTERNAL_QUERIES, type ExternalQuery } from "@/lib/external-db/queries";

export type JsonCell = string | number | boolean | null;
export type QueryResult = {
  name: string;
  columns: string[];
  rows: Array<Record<string, JsonCell>>;
  rowCount: number;
  error?: string;
};

const PROXY_TIMEOUT_MS = 15_000;

function proxyUrl(): string {
  const base = process.env.SUPABASE_URL;
  if (!base) throw new Error("SUPABASE_URL is not set");
  return `${base.replace(/\/$/, "")}/functions/v1/db-proxy`;
}

function proxySecret(): string {
  const s = process.env.DB_PROXY_SECRET;
  if (!s) throw new Error("DB_PROXY_SECRET is not set");
  return s;
}

async function callProxy(
  service: ServiceKey,
  dsn: string,
  sql: string,
  params: unknown[],
  timeoutMs: number,
): Promise<{ rows?: Record<string, unknown>[]; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs + 2_000);
  try {
    const res = await fetch(proxyUrl(), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-proxy-secret": proxySecret(),
      },
      body: JSON.stringify({ service, dsn, sql, params, timeout_ms: timeoutMs }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      return { error: `Прокси БД ответил ${res.status}: ${t.slice(0, 200)}` };
    }
    return (await res.json()) as { rows?: Record<string, unknown>[]; error?: string };
  } catch (e: any) {
    if (e?.name === "AbortError") return { error: `Прокси БД не ответил за ${Math.round((timeoutMs + 2_000) / 1000)} сек.` };
    return { error: String(e?.message ?? e) };
  } finally {
    clearTimeout(timer);
  }
}

function toCell(v: unknown): JsonCell {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  if (typeof v === "bigint") return v.toString();
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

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

async function runOne(
  service: ServiceKey,
  dsn: string,
  q: ExternalQuery,
  tgId: bigint | number,
): Promise<QueryResult> {
  const { rows, error } = await callProxy(
    service,
    dsn,
    q.sql,
    [tgId as unknown as string],
    PROXY_TIMEOUT_MS,
  );
  if (error || !rows) {
    return { name: q.name, columns: [], rows: [], rowCount: 0, error: error ?? "нет данных" };
  }
  const limited = q.limit ? rows.slice(0, q.limit) : rows;
  const columns = limited.length > 0 ? Object.keys(limited[0]) : [];
  const safeRows: Array<Record<string, JsonCell>> = limited.map((row) => {
    const out: Record<string, JsonCell> = {};
    for (const k of columns) out[k] = toCell((row as any)[k]);
    return out;
  });
  return { name: q.name, columns, rows: safeRows, rowCount: rows.length };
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
  const results: QueryResult[] = [];
  for (const q of queries) results.push(await runOne(service, dsn, q, tgId));
  return { configured: true, results };
}

export async function pingDsn(dsn: string, service: ServiceKey = "hit"): Promise<{ ok: boolean; error?: string }> {
  const { rows, error } = await callProxy(service, dsn, "select 1 as ok", [], PROXY_TIMEOUT_MS);
  if (error) return { ok: false, error };
  if (!rows || rows.length === 0) return { ok: false, error: "нет ответа" };
  return { ok: true };
}
