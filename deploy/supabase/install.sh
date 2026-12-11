#!/bin/sh
# Установка self-hosted Supabase (официальная конфигурация, закреплённая версия)
# и наших дополнений: функции db-proxy и docker-compose.wharp.yml.
#
# Запуск (от администратора с доступом к docker):
#   sh /opt/wharp/app/deploy/supabase/install.sh
#
# Повторный запуск безопасен: существующий /opt/wharp/supabase не пересоздаётся,
# обновляются только db-proxy и override-файл.
set -eu

SUPABASE_REF="${SUPABASE_REF:-self-hosted/v0.8.6}"
BASE_DIR="${BASE_DIR:-/opt/wharp}"
APP_DIR="$BASE_DIR/app"
SB_DIR="$BASE_DIR/supabase"
ENV_FILE="$APP_DIR/deploy/.env"

[ -f "$ENV_FILE" ] || { echo "Нет $ENV_FILE — сначала заполните deploy/.env" >&2; exit 1; }
APP_DOMAIN=$(grep '^APP_DOMAIN=' "$ENV_FILE" | cut -d= -f2-)
API_DOMAIN=$(grep '^API_DOMAIN=' "$ENV_FILE" | cut -d= -f2-)
[ -n "$APP_DOMAIN" ] && [ -n "$API_DOMAIN" ] || { echo "APP_DOMAIN/API_DOMAIN пусты" >&2; exit 1; }

set_env() { # set_env KEY VALUE (в $SB_DIR/.env)
  if grep -q "^$1=" "$SB_DIR/.env"; then
    tmp=$(mktemp); K="$1" V="$2" awk 'BEGIN{k=ENVIRON["K"]; v=ENVIRON["V"]} index($0, k"=")==1 {print k"="v; next} {print}' "$SB_DIR/.env" > "$tmp" && cat "$tmp" > "$SB_DIR/.env" && rm -f "$tmp"
  else
    printf '%s=%s\n' "$1" "$2" >> "$SB_DIR/.env"
  fi
}

if [ ! -f "$SB_DIR/.env" ]; then
  echo "==> Скачиваю официальный установщик Supabase ($SUPABASE_REF)"
  cd "$BASE_DIR"
  curl -fsSL "https://raw.githubusercontent.com/supabase/supabase/$SUPABASE_REF/docker/setup.sh" -o /tmp/supabase-setup.sh
  sh /tmp/supabase-setup.sh -y --skip-deps --ref "$SUPABASE_REF" --project-dir supabase
  rm -f /tmp/supabase-setup.sh

  echo "==> Адреса и секреты"
  set_env SUPABASE_PUBLIC_URL "https://$API_DOMAIN"
  set_env API_EXTERNAL_URL "https://$API_DOMAIN/auth/v1"
  set_env SITE_URL "https://$APP_DOMAIN"
  set_env ADDITIONAL_REDIRECT_URLS "https://$APP_DOMAIN/**"
  set_env FUNCTIONS_VERIFY_JWT "false"
  set_env DB_PROXY_SECRET "$(openssl rand -hex 32)"
  set_env HIT_DB_CA_CERT ""
  set_env HORDA_DB_CA_CERT ""
  chmod 600 "$SB_DIR/.env"
fi

echo "==> Функция db-proxy и наши настройки"
mkdir -p "$SB_DIR/volumes/functions/db-proxy"
cp "$APP_DIR/supabase/functions/db-proxy/index.ts" "$SB_DIR/volumes/functions/db-proxy/index.ts"
cp "$APP_DIR/deploy/supabase/docker-compose.wharp.yml" "$SB_DIR/docker-compose.wharp.yml"
cd "$SB_DIR"
sh run.sh config | grep -q 'docker-compose.wharp.yml' || sh run.sh config add wharp

# CA-сертификаты Hit/Horda кладутся файлами в $BASE_DIR/secrets/ (вне Git)
# и записываются в .env одной строкой с \n — так их читает db-proxy.
for pair in "hit-ca.pem:HIT_DB_CA_CERT" "horda-ca.pem:HORDA_DB_CA_CERT"; do
  file="$BASE_DIR/secrets/${pair%%:*}"; key="${pair##*:}"
  if [ -f "$file" ]; then
    set_env "$key" "\"$(awk 'BEGIN{ORS="\\n"} {sub(/\r$/,""); print}' "$file")\""
    echo "    $key записан из $file"
  fi
done

echo
echo "Готово. Дальше:"
echo "  cd $SB_DIR && sh run.sh start"
echo "  sh run.sh secrets   # ключи для deploy/.env приложения"
