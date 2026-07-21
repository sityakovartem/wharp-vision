import type { ServiceKey } from "@/lib/services";

/**
 * SQL-запросы к внешним БД сервисов.
 *
 * Плейсхолдер `$1` = telegram_user_id (bigint).
 *
 * `summary` — короткая справка в правой панели чата (обычно 1 запрос,
 * возвращающий 1 строку с ключевыми полями).
 * `extended` — расширенная информация в модалке (несколько запросов,
 * каждый показывается отдельной секцией с заголовком).
 *
 * Правьте SQL под реальные схемы своих БД. Если для сервиса нет запросов —
 * оставьте пустые массивы (блок в UI просто не будет показан).
 */

export type ExternalQuery = {
  /** Заголовок, который увидит оператор */
  name: string;
  /** SQL, параметр $1 — telegram_user_id */
  sql: string;
  /**
   * Мягкое ограничение результата. По умолчанию 50 — чтобы случайно
   * не вытащить огромный набор.
   */
  limit?: number;
};

export type ServiceQueries = {
  summary: ExternalQuery[];
  extended: ExternalQuery[];
};

export const EXTERNAL_QUERIES: Record<ServiceKey, ServiceQueries> = {
  wharp: {
    summary: [
      {
        name: "Пользователь",
        sql: `SELECT id, tg_id, username, created_at, is_active
                FROM users
               WHERE tg_id = $1
               LIMIT 1`,
      },
    ],
    extended: [
      {
        name: "Профиль",
        sql: `SELECT *
                FROM users
               WHERE tg_id = $1
               LIMIT 1`,
      },
      {
        name: "Последние платежи",
        sql: `SELECT id, amount, currency, status, created_at
                FROM payments
               WHERE tg_id = $1
               ORDER BY created_at DESC
               LIMIT 20`,
      },
    ],
  },
  horda: {
    summary: [
      {
        name: "Пользователь",
        sql: `SELECT id, tg_id, username, created_at
                FROM users
               WHERE tg_id = $1
               LIMIT 1`,
      },
    ],
    extended: [
      {
        name: "Профиль",
        sql: `SELECT * FROM users WHERE tg_id = $1 LIMIT 1`,
      },
    ],
  },
  hit: {
    summary: [
      {
        name: "Сводка",
        sql: `WITH client AS (
                 SELECT id, uuid, provider_user_id, email, amount, campaign, created_at
                   FROM vpn.clients
                  WHERE provider_user_id = 'telegram:' || $1::text
                  LIMIT 1
               ), active_subscription AS (
                 SELECT s.status, s.start_at, s.end_at,
                        GREATEST(0, EXTRACT(DAY FROM (s.end_at - now()))::int) AS days_left,
                        s.period_days, s.period_charge
                   FROM vpn.subscriptions s
                   JOIN client c ON c.id = s.client_id
                  WHERE s.status = 'active'
                    AND s.end_at > now()
                  ORDER BY s.end_at DESC
                  LIMIT 1
               ), remnawave AS (
                 SELECT r.status, r.expire_at,
                        GREATEST(0, EXTRACT(DAY FROM (r.expire_at - now()))::int) AS days_left,
                        round(r.used_traffic_bytes / 1024.0 / 1024.0 / 1024.0, 2)          AS used_gb,
                        round(r.lifetime_used_traffic_bytes / 1024.0 / 1024.0 / 1024.0, 2) AS lifetime_gb,
                        r.online_at, r.subscription_url
                   FROM vpn.remnawave_users r
                   JOIN client c ON c.uuid = r.uuid
                  LIMIT 1
               ), payments AS (
                 SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) AS rows
                   FROM (
                     SELECT t.created_at, t.amount, t.transaction_type, t.status, t.source, t.description
                       FROM vpn.transactions t
                       JOIN client c ON c.id = t.client_id
                      ORDER BY t.created_at DESC
                      LIMIT 5
                   ) t
               )
               SELECT
                 (SELECT to_jsonb(c) FROM client c)              AS client,
                 (SELECT to_jsonb(s) FROM active_subscription s) AS active_subscription,
                 (SELECT to_jsonb(r) FROM remnawave r)           AS remnawave,
                 COALESCE((SELECT rows FROM payments), '[]'::jsonb) AS recent_payments`,
      },
    ],
    extended: [
      {
        name: "Профиль",
        sql: `SELECT * FROM vpn.clients
                WHERE provider_user_id = 'telegram:' || $1::text
                LIMIT 1`,
      },
      {
        name: "Подписки",
        sql: `SELECT s.id, s.status, s.plan_id, s.period_days, s.period_charge,
                     s.start_at, s.end_at,
                     GREATEST(0, EXTRACT(DAY FROM (s.end_at - now()))::int) AS days_left
                FROM vpn.subscriptions s
                JOIN vpn.clients c ON c.id = s.client_id
               WHERE c.provider_user_id = 'telegram:' || $1::text
               ORDER BY s.start_at DESC
               LIMIT 30`,
      },
      {
        name: "Транзакции",
        sql: `SELECT t.id, t.created_at, t.amount, t.transaction_type,
                     t.status, t.source, t.description
                FROM vpn.transactions t
                JOIN vpn.clients c ON c.id = t.client_id
               WHERE c.provider_user_id = 'telegram:' || $1::text
               ORDER BY t.created_at DESC
               LIMIT 50`,
      },
      {
        name: "Remnawave (полностью)",
        sql: `SELECT r.*
                FROM vpn.remnawave_users r
                JOIN vpn.clients c ON c.uuid = r.uuid
               WHERE c.provider_user_id = 'telegram:' || $1::text
               LIMIT 5`,
      },
      {
        name: "Реферальные выплаты",
        sql: `SELECT rp.id, rp.created_at, rp.from_client_id, rp.to_client_id, rp.transaction_id,
                     CASE WHEN rp.to_client_id = c.id THEN 'получил' ELSE 'отправил' END AS direction
                FROM vpn.referral_payments rp
                JOIN vpn.clients c ON c.id = rp.to_client_id OR c.id = rp.from_client_id
               WHERE c.provider_user_id = 'telegram:' || $1::text
               ORDER BY rp.created_at DESC
               LIMIT 30`,
      },

    ],
  },


  polus: {
    summary: [
      {
        name: "Пользователь",
        sql: `SELECT id, tg_id, username, created_at
                FROM users
               WHERE tg_id = $1
               LIMIT 1`,
      },
    ],
    extended: [
      {
        name: "Профиль",
        sql: `SELECT * FROM users WHERE tg_id = $1 LIMIT 1`,
      },
    ],
  },
};
