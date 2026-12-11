/**
 * Клиент к внешним БД сервисов. Живёт только на сервере.
 *
 * Cloudflare Worker уходит за лимит памяти с postgres.js, поэтому реальные
 * запросы к внешним базам делает Supabase Edge Function `db-proxy` (Deno),
 * а мы ходим к нему через fetch.
 */
import type { ServiceKey } from "@/lib/services";
import {
  EXTERNAL_QUERIES,
  type ExternalQuery,
  type QueryBlock,
  type BlockField,
} from "@/lib/external-db/queries";

export type JsonCell = string | number | boolean | null;

/** Итоговый блок, готовый к рендеру в UI. */
export type QueryResult =
  | {
      name: string;
      layout: "kv";
      fields: Array<{ label: string; value: JsonCell; format?: BlockField["format"] }>;
      empty: boolean;
      error?: string;
    }
  | {
      name: string;
      layout: "table";
      columns: Array<{ key: string; label: string; format?: BlockField["format"] }>;
      rows: Array<Record<string, JsonCell>>;
      rowCount: number;
      empty: boolean;
      error?: string;
    };

const PROXY_TIMEOUT_MS = 15_000;

function proxyUrl(): string {
  // На своём сервере прокси вызывается по внутреннему адресу Docker-сети,
  // чтобы /functions/v1/db-proxy можно было закрыть снаружи.
  if (process.env.DB_PROXY_URL) return process.env.DB_PROXY_URL;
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

function makeKv(block: QueryBlock, source: Record<string, unknown> | null | undefined): QueryResult {
  if (!source || typeof source !== "object") {
    return { name: block.name, layout: "kv", fields: [], empty: true };
  }
  const fields = block.fields.map((f) => ({
    label: f.label,
    value: toCell((source as any)[f.key]),
    format: f.format,
  }));
  return { name: block.name, layout: "kv", fields, empty: false };
}

function makeTable(block: QueryBlock, source: unknown): QueryResult {
  const arr = Array.isArray(source) ? source : [];
  const limited = block.limit ? arr.slice(0, block.limit) : arr;
  const rows: Array<Record<string, JsonCell>> = limited.map((row: any) => {
    const out: Record<string, JsonCell> = {};
    for (const f of block.fields) out[f.key] = toCell(row?.[f.key]);
    return out;
  });
  return {
    name: block.name,
    layout: "table",
    columns: block.fields.map((f) => ({ key: f.key, label: f.label, format: f.format })),
    rows,
    rowCount: arr.length,
    empty: rows.length === 0,
  };
}

async function runOne(
  service: ServiceKey,
  dsn: string,
  q: ExternalQuery,
  tgId: bigint | number,
): Promise<QueryResult[]> {
  const { rows, error } = await callProxy(service, dsn, q.sql, [tgId as unknown as string], PROXY_TIMEOUT_MS);
  if (error) {
    // Один ошибочный блок с общей ошибкой; если запрос с blocks — размножим
    const blocks = q.blocks ?? [{ key: "_", name: q.name, layout: "kv" as const, fields: [] }];
    return blocks.map((b) => ({
      name: b.name,
      layout: "kv" as const,
      fields: [],
      empty: true,
      error,
    }));
  }
  const first = rows?.[0] ?? {};

  if (q.blocks && q.blocks.length > 0) {
    return q.blocks.map((b) => {
      const val = (first as any)[b.key];
      return b.layout === "kv" ? makeKv(b, val ?? null) : makeTable(b, val);
    });
  }

  // Совместимость: сырой рендер как таблица со всеми колонками
  const arr = rows ?? [];
  const columns = arr.length > 0 ? Object.keys(arr[0]) : [];
  const outRows = arr.map((r) => {
    const o: Record<string, JsonCell> = {};
    for (const k of columns) o[k] = toCell((r as any)[k]);
    return o;
  });
  return [
    {
      name: q.name,
      layout: "table",
      columns: columns.map((k) => ({ key: k, label: k })),
      rows: outRows,
      rowCount: arr.length,
      empty: arr.length === 0,
    },
  ];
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
  for (const q of queries) results.push(...(await runOne(service, dsn, q, tgId)));
  return { configured: true, results };
}

export async function pingDsn(dsn: string, service: ServiceKey = "hit"): Promise<{ ok: boolean; error?: string }> {
  const { rows, error } = await callProxy(service, dsn, "select 1 as ok", [], PROXY_TIMEOUT_MS);
  if (error) return { ok: false, error };
  if (!rows || rows.length === 0) return { ok: false, error: "нет ответа" };
  return { ok: true };
}
