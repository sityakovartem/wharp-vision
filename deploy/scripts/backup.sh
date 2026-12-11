#!/bin/bash
# Ежедневная резервная копия: база (pg_dump, custom format, все схемы, включая
# auth и storage), роли, файлы Storage. Копии шифруются и уходят в DigitalOcean
# Spaces. Хранение: 7 ежедневных + 4 еженедельных (воскресенье).
#
# Настройки: deploy/backup.env (см. backup.env.example).
# Ручной запуск: /opt/wharp/app/deploy/scripts/backup.sh
set -euo pipefail

BASE_DIR="${BASE_DIR:-/opt/wharp}"
SB_DIR="$BASE_DIR/supabase"
CONF="$BASE_DIR/app/deploy/backup.env"
LOCAL_DIR="$BASE_DIR/backups"
STATUS_FILE=/var/log/wharp/backup.status

fail() { echo "$(date -u +%FT%TZ) BACKUP FAILED: $*" | tee "$STATUS_FILE" >&2; exit 1; }
trap 'fail "line $LINENO"' ERR

set -a; . "$CONF"; set +a
: "${SPACES_BUCKET:?}" "${SPACES_REGION:?}" "${SPACES_ACCESS_KEY:?}" "${SPACES_SECRET_KEY:?}" "${BACKUP_PASSPHRASE:?}"

export RCLONE_CONFIG=/dev/null RCLONE_CONFIG_SPACES_TYPE=s3
export RCLONE_CONFIG_SPACES_PROVIDER=DigitalOcean
export RCLONE_CONFIG_SPACES_ENDPOINT="${SPACES_REGION}.digitaloceanspaces.com"
export RCLONE_CONFIG_SPACES_ACCESS_KEY_ID="$SPACES_ACCESS_KEY"
export RCLONE_CONFIG_SPACES_SECRET_ACCESS_KEY="$SPACES_SECRET_KEY"
export RCLONE_CONFIG_SPACES_ACL=private

TS=$(date -u +%Y-%m-%dT%H%MZ)
WORK="$LOCAL_DIR/$TS"
mkdir -p "$WORK"; chmod 700 "$WORK"

encrypt() { openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASSPHRASE; }

echo "$(date -u +%FT%TZ) start $TS"

# Свободное место: предупреждаем заранее
USED=$(df --output=pcent "$BASE_DIR" | tail -1 | tr -dc '0-9')
[ "$USED" -lt 85 ] || echo "WARNING: диск заполнен на ${USED}%"

# 1. База целиком (supabase_admin — владелец служебных схем)
docker exec supabase-db pg_dump -U supabase_admin -h localhost -d postgres -Fc \
  | encrypt > "$WORK/db.dump.enc"
# 2. Роли без паролей (для справки при восстановлении)
docker exec supabase-db pg_dumpall -U supabase_admin -h localhost --roles-only --no-role-passwords \
  | encrypt > "$WORK/roles.sql.enc"
# 3. Файлы Storage
tar -C "$SB_DIR/volumes" -cf - storage | encrypt > "$WORK/storage.tar.enc"
# 4. Настройки (без них сервер не поднять)
tar -C "$BASE_DIR" -cf - supabase/.env app/deploy/.env app/deploy/backup.env secrets 2>/dev/null \
  | encrypt > "$WORK/config.tar.enc"

( cd "$WORK" && sha256sum ./*.enc > SHA256SUMS )

# Проверка, что дамп читается
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in "$WORK/db.dump.enc" \
  | docker exec -i supabase-db pg_restore --list > /dev/null

rclone copy "$WORK" "spaces:$SPACES_BUCKET/daily/$TS"
if [ "$(date -u +%u)" = "7" ]; then
  rclone copy "$WORK" "spaces:$SPACES_BUCKET/weekly/$TS"
fi

# Ротация в Spaces и локально
rclone delete --min-age 8d "spaces:$SPACES_BUCKET/daily" || true
rclone delete --min-age 29d "spaces:$SPACES_BUCKET/weekly" || true
rclone rmdirs --leave-root "spaces:$SPACES_BUCKET" || true
find "$LOCAL_DIR" -mindepth 1 -maxdepth 1 -type d -mtime +2 -exec rm -rf {} +

SIZE=$(du -sh "$WORK" | cut -f1)
echo "$(date -u +%FT%TZ) OK $TS ($SIZE)" | tee "$STATUS_FILE"
if [ -n "${BACKUP_PING_URL:-}" ]; then curl -fsS -m 10 "$BACKUP_PING_URL" > /dev/null || true; fi
