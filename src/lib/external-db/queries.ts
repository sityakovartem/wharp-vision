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
