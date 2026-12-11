#!/bin/bash
# Помощник для ночи переключения. Запускать на сервере от wharp (через sudo там, где нужно).
#   cutover.sh tg-info          — состояние вебхуков обоих ботов (без токенов)
#   cutover.sh tg-off           — снять вебхуки: Telegram копит сообщения до 24 ч
#   cutover.sh reset-db         — убрать текущую базу (папка переименовывается, не удаляется) и поднять пустую
#   cutover.sh switch-domain D  — перевести приложение на домен D (APP_DOMAIN, PUBLIC_APP_URL, SITE_URL)
#   cutover.sh tg-on            — поставить вебхуки на PUBLIC_APP_URL/api/public/telegram/<bot>
#   cutover.sh cron-on          — включить автозакрытие на этом сервере
# Токены ботов берутся из таблицы bot_configs и никуда не печатаются.
set -euo pipefail

BASE_DIR="${BASE_DIR:-/opt/wharp}"
APP_DIR="$BASE_DIR/app"
SB_DIR="$BASE_DIR/supabase"
ENV_APP="$APP_DIR/deploy/.env"
BOTS="hit horda"

psql_q() { docker exec -i supabase-db psql -U supabase_admin -d postgres -At -v ON_ERROR_STOP=1 -c "$1"; }
token_of() { psql_q "select token from public.bot_configs where bot = '$1'"; }
env_get() { grep -E "^$1=" "$ENV_APP" | tail -1 | cut -d= -f2-; }
file_set() { # file_set <file> <key> <value>
  local f="$1" k="$2" v="$3"
  if grep -qE "^$k=" "$f"; then
    K="$k" V="$v" awk 'BEGIN{k=ENVIRON["K"]; v=ENVIRON["V"]} $0 ~ "^"k"=" {print k"="v; next} {print}' "$f" > "$f.tmp"
    cat "$f.tmp" > "$f"; rm -f "$f.tmp"
  else
    echo "$k=$v" >> "$f"
  fi
}
tg() { # tg <token> <method> [json]
  curl -sS -m 20 -X POST "https://api.telegram.org/bot$1/$2" -H 'Content-Type: application/json' -d "${3:-{\}}"
}

case "${1:-}" in
  tg-info)
    for b in $BOTS; do
      t=$(token_of "$b"); [ -n "$t" ] || { echo "$b: токена нет"; continue; }
      tg "$t" getWebhookInfo | jq -c --arg b "$b" '{bot:$b, url:.result.url, pending:.result.pending_update_count, last_error:.result.last_error_message, last_error_date:.result.last_error_date}'
    done ;;
  tg-off)
    for b in $BOTS; do
      t=$(token_of "$b"); [ -n "$t" ] || { echo "$b: токена нет"; continue; }
      tg "$t" deleteWebhook '{"drop_pending_updates":false}' | jq -c --arg b "$b" '{bot:$b, ok, description}'
    done ;;
  reset-db)
    cd "$SB_DIR"
    sh run.sh stop 2>/dev/null || docker compose down
    TS=$(date -u +%Y%m%dT%H%M%SZ)
    sudo mv volumes/db/data "volumes/db/data.before-cutover-$TS"
    echo "Старая база сохранена в $SB_DIR/volumes/db/data.before-cutover-$TS"
    sh run.sh start
    for i in $(seq 1 60); do
      bad=$(docker ps -a --filter name=supabase- --format '{{.Status}}' | grep -Eic 'starting|unhealthy|exited|restarting' || true)
      [ "$bad" = 0 ] && break
      sleep 5
    done
    docker ps --filter name=supabase- --format '{{.Names}}\t{{.Status}}' ;;
  switch-domain)
    D="${2:?домен}"
    TS=$(date -u +%Y%m%dT%H%M%SZ)
    cp -p "$ENV_APP" "$ENV_APP.bak-$TS"; cp -p "$SB_DIR/.env" "$SB_DIR/.env.bak-$TS"
    file_set "$ENV_APP" APP_DOMAIN "$D"
    file_set "$ENV_APP" PUBLIC_APP_URL "https://$D"
    file_set "$SB_DIR/.env" SITE_URL "https://$D"
    file_set "$SB_DIR/.env" ADDITIONAL_REDIRECT_URLS "https://$D/**"
    (cd "$SB_DIR" && sh run.sh start >/dev/null)
    (cd "$APP_DIR/deploy" && docker compose up -d --force-recreate app caddy)
    echo "APP_DOMAIN=$D, PUBLIC_APP_URL=https://$D" ;;
  tg-on)
    BASE=$(env_get PUBLIC_APP_URL | sed 's:/*$::')
    [ -n "$BASE" ] || { echo "PUBLIC_APP_URL не задан"; exit 1; }
    for b in $BOTS; do
      t=$(token_of "$b"); [ -n "$t" ] || { echo "$b: токена нет"; continue; }
      secret=$(printf 'telegram-webhook:%s' "$t" | openssl dgst -sha256 -binary | base64 | tr '+/' '-_' | tr -d '=')
      body=$(jq -nc --arg u "$BASE/api/public/telegram/$b" --arg s "$secret" \
        '{url:$u, secret_token:$s, allowed_updates:["message","edited_message","callback_query","my_chat_member"], drop_pending_updates:false}')
      tg "$t" setWebhook "$body" | jq -c --arg b "$b" '{bot:$b, ok, description}'
    done ;;
  cron-on)
    sudo sed -i 's|^#\*/15 \* \* \* \* wharp|*/15 * * * * wharp|' "$APP_DIR/deploy/cron/wharp"
    sudo cp "$APP_DIR/deploy/cron/wharp" /etc/cron.d/wharp && sudo chmod 644 /etc/cron.d/wharp
    grep -E '^[^#].*auto-close' /etc/cron.d/wharp && echo "автозакрытие включено" ;;
  *)
    sed -n 2,9p "$0"; exit 1 ;;
esac
