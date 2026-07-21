// deno-lint-ignore-file no-explicit-any
// Прокси к внешним PostgreSQL-базам сервисов.
// Живёт в Deno Edge Runtime, чтобы не тащить postgres.js в Cloudflare Worker
// (там уходим за лимит памяти). Вызывается только из наших serverFn с общим
// секретом в заголовке `x-proxy-secret`.

import postgres from "https://deno.land/x/postgresjs@v3.4.5/mod.js";

const PROXY_SECRET = Deno.env.get("DB_PROXY_SECRET") ?? "";

type Body = {
  service?: string;
  dsn: string;
  sql: string;
  params?: unknown[];
  timeout_ms?: number;
};

type CaInfo = { cert: string; hostname?: string };

function caForService(service?: string): CaInfo | undefined {
  if (service === "hit") {
    const c = Deno.env.get("HIT_DB_CA_CERT")?.replace(/\\n/g, "\n");
    return c ? { cert: c } : undefined;
  }
  if (service === "horda") {
    const c = Deno.env.get("HORDA_DB_CA_CERT")?.replace(/\\n/g, "\n");
    // сертификат Хорды выписан на CN managed-326265-4620195, а коннектимся по IP
    return c ? { cert: c, hostname: "managed-326265-4620195" } : undefined;
  }
  return undefined;
}

function cors(res: Response): Response {
  res.headers.set("access-control-allow-origin", "*");
  res.headers.set("access-control-allow-headers", "content-type, x-proxy-secret");
  res.headers.set("access-control-allow-methods", "POST, OPTIONS");
  return res;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return cors(new Response(null, { status: 204 }));
  if (req.method !== "POST") return cors(new Response("method not allowed", { status: 405 }));

  if (!PROXY_SECRET || req.headers.get("x-proxy-secret") !== PROXY_SECRET) {
    return cors(new Response("forbidden", { status: 403 }));
  }

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return cors(new Response("bad json", { status: 400 }));
  }
  const { service, dsn, sql: text, params = [], timeout_ms = 12_000 } = body ?? {};
  if (!dsn || !text) {
    return cors(new Response("dsn and sql required", { status: 400 }));
  }

  const ca = caForService(service);
  const sslOpt: unknown = ca
    ? { caCerts: [ca.cert], ...(ca.hostname ? { hostname: ca.hostname } : {}) }
    : "require";
  const sql = postgres(dsn, {
    max: 1,
    prepare: false,
    fetch_types: false,
    idle_timeout: 5,
    connect_timeout: 8,
    ssl: sslOpt as any,
  });

  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error(`Запрос не ответил за ${Math.round(timeout_ms / 1000)} сек.`)), timeout_ms);
  });

  try {
    const rows = (await Promise.race([
      sql.unsafe(text, params as any[]),
      timeout,
    ])) as Record<string, unknown>[];
    return cors(
      new Response(JSON.stringify({ rows }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
  } catch (e: any) {
    return cors(
      new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
  } finally {
    try {
      await sql.end({ timeout: 2 });
    } catch { /* ignore */ }
  }
});
