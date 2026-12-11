#!/usr/bin/env python3
"""Ежедневный отчёт по саппорту в Telegram (за прошедшие сутки по Москве).

Запускается cron'ом в 00:00 МСК (deploy/cron/wharp). Данные берёт прямо из базы
(контейнер supabase-db), отправляет через Telegram Bot API.

Настройки: /opt/wharp/app/deploy/report.env (см. report.env.example)
  REPORT_CHAT_ID    — куда слать (id чата/группы, можно несколько через запятую)
  REPORT_BOT_TOKEN  — токен бота для отчётов
  или REPORT_BOT    — имя бота из таблицы bot_configs (hit/horda), если отдельного нет

Ручной запуск:
  daily-report.py --dry-run               # показать текст за вчера, ничего не слать
  daily-report.py --date 2026-12-10       # отчёт за конкретный день
"""
import argparse
import html
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

CONF = os.environ.get("REPORT_CONF", "/opt/wharp/app/deploy/report.env")
MSK = timezone(timedelta(hours=3))  # в Москве нет перехода на летнее время

SERVICE_NAMES = {"hit": "Hit", "horda": "Horda", "polus": "Polus", "wharp": "Wharp"}
WEEKDAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"]
MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля",
          "августа", "сентября", "октября", "ноября", "декабря"]

SQL = r"""
WITH b AS (
  SELECT (:'day')::date::timestamp AT TIME ZONE 'Europe/Moscow' AS t0,
         ((:'day')::date + 1)::timestamp AT TIME ZONE 'Europe/Moscow' AS t1
),
created AS (
  SELECT t.* FROM public.support_tickets t, b
   WHERE t.created_at >= b.t0 AND t.created_at < b.t1
),
closed AS (
  -- Тикет засчитывается оператору, который его вёл (большинство закрывает
  -- сам клиент кнопкой в боте, поэтому «кто нажал закрыть» мало что говорит).
  SELECT t.*, COALESCE(t.operator_id, t.closed_by_user_id) AS closer
    FROM public.support_tickets t, b
   WHERE t.status = 'closed' AND t.closed_at >= b.t0 AND t.closed_at < b.t1
),
names AS (
  SELECT u.id,
         COALESCE(NULLIF(trim(u.raw_user_meta_data->>'display_name'), ''),
                  NULLIF(trim(u.raw_user_meta_data->>'full_name'), ''),
                  split_part(u.email, '@', 1)) AS name
    FROM auth.users u
)
SELECT json_build_object(
  'created', (SELECT count(*) FROM created),
  'created_by_service', (SELECT COALESCE(json_object_agg(service, n), '{}')
                           FROM (SELECT service, count(*) n FROM created GROUP BY service) s),
  'created_closed', (SELECT count(*) FROM created WHERE status = 'closed'),
  'created_unanswered', (SELECT count(*) FROM created
                          WHERE status <> 'closed' AND first_response_at IS NULL),
  'avg_first_response_min', (SELECT round(avg(extract(epoch FROM first_response_at - created_at)) / 60)
                               FROM created WHERE first_response_at IS NOT NULL),
  'closed_total', (SELECT count(*) FROM closed),
  'closed_old', (SELECT count(*) FROM closed, b WHERE closed.created_at < b.t0),
  'closed_by_operator', (SELECT count(*) FROM closed WHERE closed_by_kind = 'operator'),
  'closed_by_client', (SELECT count(*) FROM closed WHERE closed_by_kind = 'client'),
  'closed_auto', (SELECT count(*) FROM closed WHERE closed_by_kind = 'auto'),
  'operators', (SELECT COALESCE(json_agg(o ORDER BY o.n DESC, o.name), '[]') FROM (
       SELECT CASE WHEN c.closer IS NULL THEN 'Без ответа оператора'
                   ELSE COALESCE(nm.name, 'Удалённый оператор') END AS name, count(*) AS n,
              round(avg(c.rating)::numeric, 1) AS avg_rating, count(c.rating) AS ratings
         FROM closed c LEFT JOIN names nm ON nm.id = c.closer
        GROUP BY 1) o),
  'avg_rating', (SELECT round(avg(rating)::numeric, 2) FROM closed WHERE rating IS NOT NULL),
  'ratings', (SELECT count(rating) FROM closed),
  'topics', (SELECT COALESCE(json_agg(x ORDER BY x.n DESC, x.topic), '[]') FROM (
       SELECT COALESCE(NULLIF(trim(topic), ''), 'Без темы') AS topic, count(*) AS n
         FROM created GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 5) x)
);
"""


def load_conf():
    conf = {}
    if os.path.exists(CONF):
        with open(CONF, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    conf[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("REPORT_CHAT_ID", "REPORT_BOT_TOKEN", "REPORT_BOT"):
        if os.environ.get(k):
            conf[k] = os.environ[k]
    return conf


def psql(sql, **vars_):
    cmd = ["docker", "exec", "-i", "supabase-db", "psql", "-U", "supabase_admin",
           "-d", "postgres", "-At", "-v", "ON_ERROR_STOP=1"]
    for k, v in vars_.items():
        cmd += ["-v", f"{k}={v}"]
    out = subprocess.run(cmd, input=sql, capture_output=True, text=True, check=True)
    return out.stdout.strip()


def plural(n, one, few, many):
    n = abs(int(n))
    if n % 10 == 1 and n % 100 != 11:
        return one
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14:
        return few
    return many


def fmt_minutes(m):
    if m is None:
        return "—"
    m = int(m)
    if m < 60:
        return f"{m} мин"
    h, mm = divmod(m, 60)
    return f"{h} ч {mm} мин" if mm else f"{h} ч"


def fmt_rating(r):
    return f"{float(r):.1f}".replace(".", ",") if r is not None else "—"


def build_text(day: date, d: dict) -> str:
    e = html.escape
    lines = [f"📊 <b>Саппорт за {day.day} {MONTHS[day.month - 1]} ({WEEKDAYS[day.weekday()]})</b>", ""]

    by_svc = d.get("created_by_service") or {}
    svc = ""
    if len(by_svc) > 1:
        parts = sorted(by_svc.items(), key=lambda kv: -kv[1])
        svc = " (" + " · ".join(f"{SERVICE_NAMES.get(k, k)} {v}" for k, v in parts) + ")"
    created = d["created"]
    closed_new = d["created_closed"]
    unanswered = d["created_unanswered"]
    in_work = max(created - closed_new - unanswered, 0)
    lines.append(f"📥 Новых тикетов: <b>{created}</b>{svc}")
    if created:
        lines.append(f"   ✅ закрыто: {closed_new}")
        lines.append(f"   💬 в работе: {in_work}")
        lines.append(f"   🔴 без ответа: <b>{unanswered}</b>")
    lines.append(f"♻️ Закрыто старых: {d['closed_old']}")
    if d.get("avg_first_response_min") is not None:
        lines.append(f"⏱ Первый ответ в среднем: {fmt_minutes(d['avg_first_response_min'])}")

    lines.append("")
    lines.append(f"👤 <b>Закрыто за день: {d['closed_total']}</b> (по операторам, кто вёл тикет)")
    for o in d.get("operators") or []:
        r = f" · ⭐ {fmt_rating(o['avg_rating'])}" if o.get("ratings") else ""
        lines.append(f"• {e(o['name'])} — {o['n']}{r}")
    how = []
    if d.get("closed_by_client"):
        how.append(f"клиент {d['closed_by_client']}")
    if d.get("closed_by_operator"):
        how.append(f"оператор {d['closed_by_operator']}")
    if d.get("closed_auto"):
        how.append(f"авто {d['closed_auto']}")
    if how:
        lines.append("Кто нажал «закрыть»: " + " · ".join(how))

    lines.append("")
    if d.get("ratings"):
        n = d["ratings"]
        lines.append(f"⭐ Средняя оценка: <b>{fmt_rating(d['avg_rating'])}</b> "
                     f"({n} {plural(n, 'оценка', 'оценки', 'оценок')})")
    else:
        lines.append("⭐ Оценок за день нет")

    topics = d.get("topics") or []
    if topics:
        lines.append("")
        lines.append("🔥 <b>Топ тем:</b>")
        for i, t in enumerate(topics, 1):
            lines.append(f"{i}. {e(t['topic'])} — {t['n']}")
    return "\n".join(lines)


def bot_token(conf):
    if conf.get("REPORT_BOT_TOKEN"):
        return conf["REPORT_BOT_TOKEN"]
    bot = conf.get("REPORT_BOT", "")
    if bot:
        if not bot.isalnum():
            sys.exit("REPORT_BOT: недопустимое имя")
        tok = psql(f"select token from public.bot_configs where bot = '{bot}'")
        if tok:
            return tok
    sys.exit("Не задан REPORT_BOT_TOKEN (или REPORT_BOT) в " + CONF)


def send(token, chat_id, text):
    data = urllib.parse.urlencode({
        "chat_id": chat_id, "text": text, "parse_mode": "HTML",
        "disable_web_page_preview": "true",
    }).encode()
    req = urllib.request.Request(f"https://api.telegram.org/bot{token}/sendMessage", data=data)
    with urllib.request.urlopen(req, timeout=30) as r:
        body = json.loads(r.read())
    if not body.get("ok"):
        raise RuntimeError(body)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", help="день в формате ГГГГ-ММ-ДД (по умолчанию вчера по МСК)")
    ap.add_argument("--dry-run", action="store_true", help="только показать текст")
    ap.add_argument("--chat", help="отправить в этот чат вместо REPORT_CHAT_ID")
    args = ap.parse_args()

    day = (date.fromisoformat(args.date) if args.date
           else datetime.now(MSK).date() - timedelta(days=1))
    data = json.loads(psql(SQL, day=day.isoformat()))
    text = build_text(day, data)

    if args.dry_run:
        print(text)
        return
    conf = load_conf()
    chats = [c.strip() for c in (args.chat or conf.get("REPORT_CHAT_ID", "")).split(",") if c.strip()]
    if not chats:
        sys.exit("Не задан REPORT_CHAT_ID в " + CONF)
    token = bot_token(conf)
    failed = 0
    for c in chats:
        try:
            send(token, c, text)
        except Exception as ex:  # noqa: BLE001
            failed += 1
            print(f"{datetime.now(timezone.utc).isoformat()} send to {c} failed: {ex}", file=sys.stderr)
    print(f"{datetime.now(timezone.utc).isoformat()} report {day} sent to {len(chats) - failed}/{len(chats)}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
