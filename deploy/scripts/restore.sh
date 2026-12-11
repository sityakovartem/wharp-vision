#!/bin/bash
# Скачивание и проверка резервной копии; тестовое восстановление в отдельную базу.
#
#   restore.sh list                         # какие копии есть в Spaces
#   restore.sh fetch daily/2026-12-20T0330Z  # скачать и расшифровать в /opt/wharp/restore/<имя>
#   restore.sh test  daily/2026-12-20T0330Z  # + восстановить в базу restore_test и показать счётчики
#
# Полное восстановление сервера после аварии описано в MIGRATION_RUNBOOK.md
# (раздел «Восстановление из резервной копии»).
set -euo pipefail

BASE_DIR="${BASE_DIR:-/opt/wharp}"
CONF="$BASE_DIR/app/deploy/backup.env"
set -a; . "$CONF"; set +a
export RCLONE_CONFIG=/dev/null RCLONE_CONFIG_SPACES_TYPE=s3 RCLONE_CONFIG_SPACES_PROVIDER=DigitalOcean
export RCLONE_CONFIG_SPACES_ENDPOINT="${SPACES_REGION}.digitaloceanspaces.com"
export RCLONE_CONFIG_SPACES_ACCESS_KEY_ID="$SPACES_ACCESS_KEY" RCLONE_CONFIG_SPACES_SECRET_ACCESS_KEY="$SPACES_SECRET_KEY"

decrypt() { openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in "$1" -out "$2"; }

cmd="${1:-}"; name="${2:-}"
case "$cmd" in
  list)
    rclone lsf --dirs-only "spaces:$SPACES_BUCKET/daily"; { rclone lsf --dirs-only "spaces:$SPACES_BUCKET/weekly" 2>/dev/null || true; } | sed 's/^/weekly\//'
    ;;
  fetch|test)
    [ -n "$name" ] || { echo "укажите копию, например daily/2026-12-20T0330Z" >&2; exit 1; }
    DEST="$BASE_DIR/restore/$(echo "$name" | tr '/' '_')"
    mkdir -p "$DEST"; chmod 700 "$DEST"
    rclone copy "spaces:$SPACES_BUCKET/$name" "$DEST"
    ( cd "$DEST" && sha256sum -c SHA256SUMS )
    decrypt "$DEST/db.dump.enc" "$DEST/db.dump"
    decrypt "$DEST/storage.tar.enc" "$DEST/storage.tar"
    decrypt "$DEST/config.tar.enc" "$DEST/config.tar"
    decrypt "$DEST/roles.sql.enc" "$DEST/roles.sql"
    echo "Расшифровано в $DEST"
    if [ "$cmd" = test ]; then
      docker exec supabase-db psql -U supabase_admin -h localhost -d postgres -c "DROP DATABASE IF EXISTS restore_test" -c "CREATE DATABASE restore_test"
      docker cp "$DEST/db.dump" supabase-db:/tmp/restore_test.dump
      docker exec supabase-db pg_restore -U supabase_admin -h localhost -d restore_test --no-owner --no-acl /tmp/restore_test.dump 2> "$DEST/pg_restore.log" || true
      docker exec supabase-db rm -f /tmp/restore_test.dump
      echo "Ошибки pg_restore (служебные расширения ожидаемы): $(grep -c 'ERROR' "$DEST/pg_restore.log" || true), см. $DEST/pg_restore.log"
      docker exec -i supabase-db psql -U supabase_admin -h localhost -d restore_test -f - < "$BASE_DIR/app/deploy/scripts/verify-db.sql"
      echo "Файлов Storage в копии: $(tar -tf "$DEST/storage.tar" | grep -vc '/$')"
      echo "Тест окончен. Удалить тестовую базу: docker exec supabase-db psql -U supabase_admin -h localhost -d postgres -c 'DROP DATABASE restore_test'"
    fi
    ;;
  *) sed -n 2,10p "$0"; exit 1 ;;
esac
