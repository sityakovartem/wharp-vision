import type { ServiceKey } from "@/lib/services";

/**
 * SQL-запросы к внешним БД сервисов.
 *
 * Плейсхолдер `$1` = telegram_user_id (bigint).
 *
 * Для удобного рендера один запрос может вернуть НЕСКОЛЬКО «блоков»
 * (профиль, подписка, транзакции и т.п.). Для этого SQL возвращает
 * одну строку, где каждая колонка — jsonb со значением блока:
 *   - объект  → блок key/value (layout: "kv")
 *   - массив  → таблица         (layout: "table")
 *
 * Для каждого блока задаём список полей с русскими подписями и
 * форматом (date / datetime / bytes_gb / money_rub / url).
 * Если для сервиса нет запросов — оставьте пустые массивы.
 */

export type FieldFormat =
  | "text"
  | "date"
  | "datetime"
  | "bytes_gb"
  | "money_rub"
  | "url"
  | "days";

export type BlockField = {
  key: string;
  label: string;
  format?: FieldFormat;
};

export type QueryBlock = {
  /** ключ jsonb-колонки в результирующей строке */
  key: string;
  /** заголовок блока в UI */
  name: string;
  layout: "kv" | "table";
  fields: BlockField[];
  /** сколько строк показывать в table-блоке (по умолчанию все) */
  limit?: number;
};

export type ExternalQuery = {
  name: string;
  sql: string;
  /** описание блоков; если пусто — сырой рендер */
  blocks?: QueryBlock[];
};

export type ServiceQueries = {
  summary: ExternalQuery[];
  extended: ExternalQuery[];
};

/* ================= HIT ================= */

const HIT_CLIENT_FIELDS_SHORT: BlockField[] = [
  { key: "id", label: "ID клиента" },
  { key: "campaign", label: "Кампания" },
  { key: "created_at", label: "Создан", format: "datetime" },
];

const HIT_CLIENT_FIELDS_FULL: BlockField[] = [
  { key: "id", label: "ID клиента" },
  { key: "provider_user_id", label: "Провайдер" },
  { key: "campaign", label: "Кампания" },
  { key: "ref_reminder_sent_at", label: "Реф. напоминание", format: "datetime" },
  { key: "uuid", label: "UUID" },
  { key: "created_at", label: "Создан", format: "datetime" },
];

const HIT_ACTIVE_SUB_FIELDS: BlockField[] = [
  { key: "status", label: "Статус" },
  { key: "days_left", label: "Осталось", format: "days" },
  { key: "end_at", label: "Действует до", format: "datetime" },
  { key: "period_days", label: "Период (дн.)" },
  { key: "period_charge", label: "Списание", format: "money_rub" },
];

const HIT_SUBSCRIPTIONS_COLUMNS: BlockField[] = [
  { key: "status", label: "Статус" },
  { key: "plan_id", label: "Тариф" },
  { key: "period_days", label: "Период" },
  { key: "period_charge", label: "Списание", format: "money_rub" },
  { key: "start_at", label: "Начало", format: "date" },
  { key: "end_at", label: "Конец", format: "date" },
  { key: "days_left", label: "Осталось", format: "days" },
];

const HIT_REMNAWAVE_FIELDS: BlockField[] = [
  { key: "status", label: "Статус" },
  { key: "days_left", label: "Осталось", format: "days" },
  { key: "expire_at", label: "Истекает", format: "datetime" },
  { key: "used_traffic_bytes", label: "Использовано", format: "bytes_gb" },
  { key: "lifetime_used_traffic_bytes", label: "Всего использовано", format: "bytes_gb" },
  { key: "online_at", label: "Был онлайн", format: "datetime" },
  { key: "subscription_url", label: "Подписка", format: "url" },
];

const HIT_TX_COLUMNS: BlockField[] = [
  { key: "created_at", label: "Дата", format: "datetime" },
  { key: "amount", label: "Сумма", format: "money_rub" },
  { key: "transaction_type", label: "Тип" },
  { key: "status", label: "Статус" },
  { key: "source", label: "Источник" },
  { key: "description", label: "Описание" },
];

const HIT_REF_COLUMNS: BlockField[] = [
  { key: "created_at", label: "Дата", format: "datetime" },
  { key: "direction", label: "Направление" },
  { key: "from_client_id", label: "От" },
  { key: "to_client_id", label: "Кому" },
  { key: "transaction_id", label: "Транзакция" },
];

const HIT_SUMMARY_SQL = `
WITH c AS (
  SELECT * FROM vpn.clients
   WHERE provider_user_id = 'telegram:' || $1::text
   LIMIT 1
),
sub AS (
  SELECT s.status, s.period_days, s.period_charge, s.end_at,
         GREATEST(0, EXTRACT(DAY FROM (s.end_at - now()))::int) AS days_left
    FROM vpn.subscriptions s JOIN c ON c.id = s.client_id
   WHERE s.status = 'active' AND s.end_at > now()
   ORDER BY s.end_at DESC LIMIT 1
),
rw AS (
  SELECT r.status, r.expire_at,
         GREATEST(0, EXTRACT(DAY FROM (r.expire_at - now()))::int) AS days_left,
         r.used_traffic_bytes, r.lifetime_used_traffic_bytes,
         r.online_at, r.subscription_url
    FROM vpn.remnawave_users r JOIN c ON c.uuid = r.uuid LIMIT 1
),
pay AS (
  SELECT jsonb_agg(to_jsonb(t)) AS rows FROM (
    SELECT t.created_at, t.amount, t.transaction_type, t.status, t.source, t.description
      FROM vpn.transactions t JOIN c ON c.id = t.client_id
     ORDER BY t.created_at DESC LIMIT 5
  ) t
)
SELECT
  (SELECT to_jsonb(c)   FROM c)   AS client,
  (SELECT to_jsonb(sub) FROM sub) AS subscription,
  (SELECT to_jsonb(rw)  FROM rw)  AS remnawave,
  COALESCE((SELECT rows FROM pay), '[]'::jsonb) AS payments
`;

const HIT_EXTENDED_SQL = `
WITH c AS (
  SELECT * FROM vpn.clients
   WHERE provider_user_id = 'telegram:' || $1::text
   LIMIT 1
),
subs AS (
  SELECT jsonb_agg(to_jsonb(s)) AS rows FROM (
    SELECT s.status, s.plan_id, s.period_days, s.period_charge,
           s.start_at, s.end_at,
           GREATEST(0, EXTRACT(DAY FROM (s.end_at - now()))::int) AS days_left
      FROM vpn.subscriptions s JOIN c ON c.id = s.client_id
     ORDER BY s.start_at DESC LIMIT 30
  ) s
),
rw AS (
  SELECT r.status, r.expire_at,
         GREATEST(0, EXTRACT(DAY FROM (r.expire_at - now()))::int) AS days_left,
         r.used_traffic_bytes, r.lifetime_used_traffic_bytes,
         r.online_at, r.subscription_url
    FROM vpn.remnawave_users r JOIN c ON c.uuid = r.uuid LIMIT 1
),
tx AS (
  SELECT jsonb_agg(to_jsonb(t)) AS rows FROM (
    SELECT t.created_at, t.amount, t.transaction_type, t.status, t.source, t.description
      FROM vpn.transactions t JOIN c ON c.id = t.client_id
     ORDER BY t.created_at DESC LIMIT 50
  ) t
),
refs AS (
  SELECT jsonb_agg(to_jsonb(r)) AS rows FROM (
    SELECT rp.created_at, rp.from_client_id, rp.to_client_id, rp.transaction_id,
           CASE WHEN rp.to_client_id = c.id THEN 'получил' ELSE 'отправил' END AS direction
      FROM vpn.referral_payments rp, c
     WHERE rp.to_client_id = c.id OR rp.from_client_id = c.id
     ORDER BY rp.created_at DESC LIMIT 30
  ) r
)
SELECT
  (SELECT to_jsonb(c) FROM c)                       AS client,
  (SELECT to_jsonb(rw) FROM rw)                     AS remnawave,
  COALESCE((SELECT rows FROM subs), '[]'::jsonb)    AS subscriptions,
  COALESCE((SELECT rows FROM tx),   '[]'::jsonb)    AS transactions,
  COALESCE((SELECT rows FROM refs), '[]'::jsonb)    AS referrals
`;

/* ================= HORDA ================= */

const HORDA_CLIENT_FIELDS_SHORT: BlockField[] = [
  { key: "id", label: "ID клиента" },
  { key: "campaign", label: "Кампания" },
  { key: "amount", label: "Баланс", format: "money_rub" },
  { key: "created_at", label: "Создан", format: "datetime" },
];

const HORDA_CLIENT_FIELDS_FULL: BlockField[] = [
  { key: "id", label: "ID клиента" },
  { key: "provider_user_id", label: "Провайдер" },
  { key: "campaign", label: "Кампания" },
  { key: "amount", label: "Баланс", format: "money_rub" },
  { key: "legacy_3x", label: "Legacy 3x" },
  { key: "ref_reminder_sent_at", label: "Реф. напоминание", format: "datetime" },
  { key: "created_at", label: "Создан", format: "datetime" },
];

const HORDA_ACTIVE_SUB_FIELDS: BlockField[] = [
  { key: "status", label: "Статус" },
  { key: "days_left", label: "Осталось", format: "days" },
  { key: "end_at", label: "Действует до", format: "datetime" },
  { key: "period_days", label: "Период (дн.)" },
  { key: "period_charge", label: "Списание", format: "money_rub" },
  { key: "plan_type", label: "Тариф" },
  { key: "monthly_price", label: "Цена/мес", format: "money_rub" },
  { key: "allowed_devices", label: "Устройств" },
];

const HORDA_SUBSCRIPTIONS_COLUMNS: BlockField[] = [
  { key: "status", label: "Статус" },
  { key: "plan_type", label: "Тариф" },
  { key: "period_days", label: "Период" },
  { key: "period_charge", label: "Списание", format: "money_rub" },
  { key: "start_at", label: "Начало", format: "date" },
  { key: "end_at", label: "Конец", format: "date" },
  { key: "days_left", label: "Осталось", format: "days" },
];

const HORDA_REMNAWAVE_FIELDS: BlockField[] = [
  { key: "short_uuid", label: "Short UUID" },
  { key: "hwid_limit", label: "HWID лимит" },
  { key: "created_at", label: "Создан", format: "datetime" },
  { key: "subscription_url", label: "Подписка", format: "url" },
];

const HORDA_DEVICES_COLUMNS: BlockField[] = [
  { key: "status", label: "Статус" },
  { key: "type", label: "Тип" },
  { key: "online", label: "Онлайн" },
  { key: "traffic", label: "Трафик", format: "bytes_gb" },
  { key: "server_id", label: "Сервер" },
  { key: "updated_at", label: "Обновлён", format: "datetime" },
];

const HORDA_TX_COLUMNS: BlockField[] = [
  { key: "created_at", label: "Дата", format: "datetime" },
  { key: "amount", label: "Сумма", format: "money_rub" },
  { key: "transaction_type", label: "Тип" },
  { key: "status", label: "Статус" },
  { key: "description", label: "Описание" },
];

const HORDA_REF_COLUMNS: BlockField[] = [
  { key: "created_at", label: "Дата", format: "datetime" },
  { key: "direction", label: "Направление" },
  { key: "from_client_id", label: "От" },
  { key: "to_client_id", label: "Кому" },
  { key: "transaction_id", label: "Транзакция" },
];

const HORDA_SUMMARY_SQL = `
WITH c AS (
  SELECT * FROM vpn.clients
   WHERE provider_user_id = 'telegram:' || $1::text
   LIMIT 1
),
sub AS (
  SELECT s.status, s.period_days, s.period_charge, s.end_at,
         GREATEST(0, EXTRACT(DAY FROM (s.end_at - now()))::int) AS days_left,
         p.plan_type, p.monthly_price, p.allowed_devices
    FROM vpn.subscriptions s
    JOIN c ON c.id = s.client_id
    LEFT JOIN vpn.subscription_plans p ON p.id = s.plan_id
   WHERE s.status = 'active' AND s.end_at > now()
   ORDER BY s.end_at DESC LIMIT 1
),
rw AS (
  SELECT r.short_uuid, r.hwid_limit, r.subscription_url, r.created_at
    FROM vpn.remnawave_subscriptions r JOIN c ON c.id = r.client_id LIMIT 1
),
pay AS (
  SELECT jsonb_agg(to_jsonb(t)) AS rows FROM (
    SELECT t.created_at, t.amount, t.transaction_type, t.status, t.description
      FROM vpn.transactions t JOIN c ON c.id = t.client_id
     ORDER BY t.created_at DESC LIMIT 5
  ) t
)
SELECT
  (SELECT to_jsonb(c)   FROM c)   AS client,
  (SELECT to_jsonb(sub) FROM sub) AS subscription,
  (SELECT to_jsonb(rw)  FROM rw)  AS remnawave,
  COALESCE((SELECT rows FROM pay), '[]'::jsonb) AS payments
`;

const HORDA_EXTENDED_SQL = `
WITH c AS (
  SELECT * FROM vpn.clients
   WHERE provider_user_id = 'telegram:' || $1::text
   LIMIT 1
),
subs AS (
  SELECT jsonb_agg(to_jsonb(s)) AS rows FROM (
    SELECT s.status, s.period_days, s.period_charge,
           s.start_at, s.end_at,
           GREATEST(0, EXTRACT(DAY FROM (s.end_at - now()))::int) AS days_left,
           p.plan_type
      FROM vpn.subscriptions s
      JOIN c ON c.id = s.client_id
      LEFT JOIN vpn.subscription_plans p ON p.id = s.plan_id
     ORDER BY s.start_at DESC LIMIT 30
  ) s
),
rw AS (
  SELECT r.short_uuid, r.hwid_limit, r.subscription_url, r.created_at
    FROM vpn.remnawave_subscriptions r JOIN c ON c.id = r.client_id LIMIT 1
),
dev AS (
  SELECT jsonb_agg(to_jsonb(d)) AS rows FROM (
    SELECT d.status, d.type, d.online, d.traffic, d.server_id, d.updated_at
      FROM vpn.devices d JOIN c ON c.id = d.client_id
     ORDER BY d.updated_at DESC LIMIT 30
  ) d
),
tx AS (
  SELECT jsonb_agg(to_jsonb(t)) AS rows FROM (
    SELECT t.created_at, t.amount, t.transaction_type, t.status, t.description
      FROM vpn.transactions t JOIN c ON c.id = t.client_id
     ORDER BY t.created_at DESC LIMIT 50
  ) t
),
refs AS (
  SELECT jsonb_agg(to_jsonb(r)) AS rows FROM (
    SELECT rp.created_at, rp.from_client_id, rp.to_client_id, rp.transaction_id,
           CASE WHEN rp.to_client_id = c.id THEN 'получил' ELSE 'отправил' END AS direction
      FROM vpn.referral_payments rp, c
     WHERE rp.to_client_id = c.id OR rp.from_client_id = c.id
     ORDER BY rp.created_at DESC LIMIT 30
  ) r
)
SELECT
  (SELECT to_jsonb(c) FROM c)                       AS client,
  (SELECT to_jsonb(rw) FROM rw)                     AS remnawave,
  COALESCE((SELECT rows FROM subs), '[]'::jsonb)    AS subscriptions,
  COALESCE((SELECT rows FROM dev),  '[]'::jsonb)    AS devices,
  COALESCE((SELECT rows FROM tx),   '[]'::jsonb)    AS transactions,
  COALESCE((SELECT rows FROM refs), '[]'::jsonb)    AS referrals
`;

export const EXTERNAL_QUERIES: Record<ServiceKey, ServiceQueries> = {
  wharp: { summary: [], extended: [] },
  polus: { summary: [], extended: [] },
  horda: {
    summary: [
      {
        name: "horda-summary",
        sql: HORDA_SUMMARY_SQL,
        blocks: [
          { key: "client", name: "Клиент", layout: "kv", fields: HORDA_CLIENT_FIELDS_SHORT },
          { key: "subscription", name: "Активная подписка", layout: "kv", fields: HORDA_ACTIVE_SUB_FIELDS },
          { key: "remnawave", name: "Remnawave", layout: "kv", fields: HORDA_REMNAWAVE_FIELDS },
          { key: "payments", name: "Последние платежи", layout: "table", fields: HORDA_TX_COLUMNS, limit: 5 },
        ],
      },
    ],
    extended: [
      {
        name: "horda-extended",
        sql: HORDA_EXTENDED_SQL,
        blocks: [
          { key: "client", name: "Клиент", layout: "kv", fields: HORDA_CLIENT_FIELDS_FULL },
          { key: "remnawave", name: "Remnawave", layout: "kv", fields: HORDA_REMNAWAVE_FIELDS },
          { key: "subscriptions", name: "Подписки", layout: "table", fields: HORDA_SUBSCRIPTIONS_COLUMNS },
          { key: "devices", name: "Устройства", layout: "table", fields: HORDA_DEVICES_COLUMNS },
          { key: "transactions", name: "Транзакции", layout: "table", fields: HORDA_TX_COLUMNS },
          { key: "referrals", name: "Реферальные выплаты", layout: "table", fields: HORDA_REF_COLUMNS },
        ],
      },
    ],
  },
  hit: {
    summary: [
      {
        name: "hit-summary",
        sql: HIT_SUMMARY_SQL,
        blocks: [
          { key: "client", name: "Клиент", layout: "kv", fields: HIT_CLIENT_FIELDS_SHORT },
          { key: "subscription", name: "Активная подписка", layout: "kv", fields: HIT_ACTIVE_SUB_FIELDS },
          { key: "remnawave", name: "Remnawave", layout: "kv", fields: HIT_REMNAWAVE_FIELDS },
          { key: "payments", name: "Последние платежи", layout: "table", fields: HIT_TX_COLUMNS, limit: 5 },
        ],
      },
    ],
    extended: [
      {
        name: "hit-extended",
        sql: HIT_EXTENDED_SQL,
        blocks: [
          { key: "client", name: "Клиент", layout: "kv", fields: HIT_CLIENT_FIELDS_FULL },
          { key: "remnawave", name: "Remnawave", layout: "kv", fields: HIT_REMNAWAVE_FIELDS },
          { key: "subscriptions", name: "Подписки", layout: "table", fields: HIT_SUBSCRIPTIONS_COLUMNS },
          { key: "transactions", name: "Транзакции", layout: "table", fields: HIT_TX_COLUMNS },
          { key: "referrals", name: "Реферальные выплаты", layout: "table", fields: HIT_REF_COLUMNS },
        ],
      },
    ],
  },
};
