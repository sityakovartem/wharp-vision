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

export type JsonCell = string | number | boolean | null;
export type QueryResult = {
  name: string;
  columns: string[];
  rows: Array<Record<string, JsonCell>>;
  rowCount: number;
  error?: string;
};

const PING_TIMEOUT_MS = 10_000;
const QUERY_TIMEOUT_MS = 12_000;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function toCell(v: unknown): JsonCell {
  if (v === null || v === undefined) return null;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  if (typeof v === "bigint") return v.toString();
  if (v instanceof Date) return v.toISOString();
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

function getServiceCa(service: ServiceKey): string | undefined {
  const key = `${service.toUpperCase()}_DB_CA_CERT`;
  const v = (process.env as Record<string, string | undefined>)[key];
  return v && v.trim().length > 0 ? v : undefined;
}

function makeClient(dsn: string, ca?: string) {
  // Если есть CA — включаем строгую проверку TLS (verify-full).
  // Иначе — оставляем как в DSN (обычно sslmode=require без проверки).
  const ssl = ca ? { ca, rejectUnauthorized: true as const } : undefined;
  return postgres(dsn, {
    max: 1,
    // Держим соединение живым в рамках одного вызова, чтобы все запросы
    // ехали по одному TCP-коннекту (Cloudflare Workers считает каждый
    // connect() как subrequest — иначе быстро упираемся в лимит).
    idle_timeout: 30,
    max_lifetime: 60,
    connect_timeout: 5,
    prepare: false,
    // Отключаем автоматическую интроспекцию типов при первом запросе —
    // иначе postgres.js делает лишние round-trip'ы к pg_type.
    fetch_types: false,
    ...(ssl ? { ssl } : {}),
  });
}

async function closeClient(sql: ReturnType<typeof postgres>) {
  await withTimeout(
    sql.end({ timeout: 3 }) as unknown as Promise<unknown>,
    3_500,
    "Не удалось быстро закрыть соединение с БД",
  ).catch(() => {});
}


async function runOne(
  sql: ReturnType<typeof postgres>,
  q: ExternalQuery,
  tgId: bigint | number,
): Promise<QueryResult> {
  try {
    const rows = (await withTimeout(
      sql.unsafe(q.sql, [tgId as unknown as string]) as unknown as Promise<Record<string, unknown>[]>,
      QUERY_TIMEOUT_MS,
      `Запрос «${q.name}» не ответил за ${QUERY_TIMEOUT_MS / 1000} сек.`,
    )) as Record<string, unknown>[];
    const limited = q.limit ? rows.slice(0, q.limit) : rows;
    const columns = limited.length > 0 ? Object.keys(limited[0]) : [];
    const safeRows: Array<Record<string, JsonCell>> = limited.map((row) => {
      const out: Record<string, JsonCell> = {};
      for (const k of columns) out[k] = toCell((row as any)[k]);
      return out;
    });
    return {
      name: q.name,
      columns,
      rows: safeRows,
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

  const sql = makeClient(dsn, getServiceCa(service));
  try {
    const results: QueryResult[] = [];
    for (const q of queries) results.push(await runOne(sql, q, tgId));
    return { configured: true, results };
  } finally {
    await closeClient(sql);
  }
}

export async function pingDsn(dsn: string, service?: ServiceKey): Promise<{ ok: boolean; error?: string }> {
  const sql = makeClient(dsn, service ? getServiceCa(service) : undefined);

  try {
    await withTimeout(
      sql`select 1` as unknown as Promise<unknown>,
      PING_TIMEOUT_MS,
      `База не ответила за ${PING_TIMEOUT_MS / 1000} сек.`,
    );
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: String(err?.message ?? err) };
  } finally {
    await closeClient(sql);
  }
}
