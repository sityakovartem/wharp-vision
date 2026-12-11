#!/bin/bash
# Перенос базы из экспорта Lovable Cloud (.backup, PostgreSQL custom format)
# в self-hosted Supabase.
#
# Способ: полный restore выборочно. Служебные схемы новой установки Supabase
# (auth, storage, realtime, ...) не пересоздаются: из экспорта берём
#   - схему public целиком (таблицы, функции, триггеры, RLS-политики, права, данные,
#     членство таблиц в публикации supabase_realtime);
#   - ДАННЫЕ auth.users и auth.identities (аккаунты и хэши паролей);
#   - ДАННЫЕ storage.buckets и storage.objects (метаданные файлов; сами файлы
#     копирует copy-storage.mjs);
#   - политики RLS на storage.objects.
# Историю миграций повторно НЕ применяем.
#
#   import-lovable-db.sh plan    /opt/wharp/migration/lovable.backup  # только посмотреть, ничего не меняет
#   import-lovable-db.sh source  /opt/wharp/migration/lovable.backup  # копия-эталон в базе lovable_src для сверки
#   import-lovable-db.sh restore /opt/wharp/migration/lovable.backup  # перенос в рабочую базу postgres
#
# Запускать restore только на ЧИСТОЙ установке (после install.sh и первого старта).
set -euo pipefail

cmd="${1:-}"; BACKUP="${2:-}"
[ -f "$BACKUP" ] || { sed -n 2,20p "$0"; exit 1; }
OUT="${BASE_DIR:-/opt/wharp}/migration"
mkdir -p "$OUT"
PSQL="docker exec -i supabase-db psql -U supabase_admin -h localhost -v ON_ERROR_STOP=1"

docker cp "$BACKUP" supabase-db:/tmp/lovable.backup
cleanup() { docker exec supabase-db rm -f /tmp/lovable.backup /tmp/lovable.list || true; }
trap cleanup EXIT

docker exec supabase-db pg_restore --list /tmp/lovable.backup > "$OUT/lovable.full.list"

# Выбор записей: public целиком (кроме CREATE SCHEMA public), данные нужных
# таблиц auth/storage, политики storage.objects. Порядок записей сохраняется
# (он задаёт зависимости), но данные auth.identities идут после auth.users,
# а storage.objects — после storage.buckets: у этих таблиц в новой установке
# уже есть внешние ключи.
awk '
  /^;/ || !/^[0-9]+;/ { next }
  {
    line = $0
    rest = line; sub(/^[0-9]+; [0-9]+ [0-9]+ /, "", rest)   # "TYPE SCHEMA NAME OWNER"
    type = ""
    n = split("TABLE DATA|FK CONSTRAINT|ROW SECURITY|DEFAULT ACL|SEQUENCE SET|SEQUENCE OWNED BY|PUBLICATION TABLE|MATERIALIZED VIEW|INDEX ATTACH|TABLE ATTACH|EVENT TRIGGER|FOREIGN TABLE|TEXT SEARCH CONFIGURATION|TEXT SEARCH DICTIONARY", multi, "|")
    for (k = 1; k <= n; k++) if (index(rest, multi[k] " ") == 1) { type = multi[k]; break }
    if (type == "") { split(rest, w, " "); type = w[1] }
    tail = substr(rest, length(type) + 2)
    split(tail, w, " "); schema = w[1]; name = w[2]

    if (schema == "public" && type != "SCHEMA") { print line; next }
    if (type == "POLICY" && schema == "storage") { print line; next }
    if (type == "TABLE DATA" && schema == "auth" && name == "users") { print line; if (ident != "") print ident; users_done = 1; next }
    if (type == "TABLE DATA" && schema == "auth" && name == "identities") { if (users_done) print line; else ident = line; next }
    if (type == "TABLE DATA" && schema == "storage" && name == "buckets") { print line; if (objs != "") print objs; buckets_done = 1; next }
    if (type == "TABLE DATA" && schema == "storage" && name == "objects") { if (buckets_done) print line; else objs = line; next }
  }
' "$OUT/lovable.full.list" > "$OUT/lovable.selected.list"

echo "== В экспорте: схемы и расширения =="
grep -E ' SCHEMA - | EXTENSION - ' "$OUT/lovable.full.list" | awk '{print $4, $6}' | sort -u
echo "== Выбрано записей: $(wc -l < "$OUT/lovable.selected.list") из $(grep -vc '^;' "$OUT/lovable.full.list")"
grep -E 'TABLE DATA (auth|storage) ' "$OUT/lovable.selected.list" || true
if grep -qiE ' cron | pg_cron' "$OUT/lovable.full.list"; then
  echo "!! В экспорте есть pg_cron. Расписания НЕ переносятся этим скриптом;"
  echo "!! проверьте их в lovable_src (select * from cron.job) и не включайте второй раз."
fi
echo "Полный список: $OUT/lovable.full.list, выбранное: $OUT/lovable.selected.list"

case "$cmd" in
  plan) ;;
  source)
    $PSQL -d postgres -c "DROP DATABASE IF EXISTS lovable_src" -c "CREATE DATABASE lovable_src"
    docker exec supabase-db pg_restore -U supabase_admin -h localhost -d lovable_src \
      /tmp/lovable.backup 2> "$OUT/lovable_src.log" || true
    echo "Эталон в базе lovable_src. Ошибки: $(grep -c ERROR "$OUT/lovable_src.log" || true) (см. $OUT/lovable_src.log)"
    $PSQL -d lovable_src -f - < "$(dirname "$0")/verify-db.sql" > "$OUT/verify-source.txt" 2>&1 || true
    echo "Цифры эталона: $OUT/verify-source.txt"
    ;;
  restore)
    EXISTING=$($PSQL -d postgres -Atc "select count(*) from pg_tables where schemaname='public'")
    [ "$EXISTING" = "0" ] || { echo "В public уже есть таблицы ($EXISTING). Restore только на чистую базу." >&2; exit 1; }
    docker cp "$OUT/lovable.selected.list" supabase-db:/tmp/lovable.list
    # --disable-triggers: данные auth/storage/public грузятся без срабатывания
    # триггеров и проверок FK во время загрузки (нужен суперпользователь).
    docker exec supabase-db pg_restore -U supabase_admin -h localhost -d postgres \
      --use-list=/tmp/lovable.list --disable-triggers /tmp/lovable.backup 2> "$OUT/restore.log" || true
    # Тикеты, закреплённые за удалёнными операторами: в Lovable внешний ключ
    # не был проверен для этих строк, и создать его заново нельзя. Снимаем
    # оператора (как сделал бы ON DELETE SET NULL) и создаём ключ повторно.
    ORPHANS=$($PSQL -d postgres -Atc "select count(*) from public.support_tickets t where operator_id is not null and not exists (select 1 from auth.users u where u.id = t.operator_id)")
    if [ "$ORPHANS" != "0" ]; then
      echo "== Тикетов с несуществующим оператором: $ORPHANS — оператор снят (operator_id = NULL)"
      $PSQL -d postgres -c "update public.support_tickets t set operator_id = null where operator_id is not null and not exists (select 1 from auth.users u where u.id = t.operator_id)" > /dev/null
      grep ' FK CONSTRAINT public support_tickets support_tickets_operator_id_fkey ' "$OUT/lovable.selected.list" > "$OUT/fk-retry.list" || true
      if [ -s "$OUT/fk-retry.list" ]; then
        docker cp "$OUT/fk-retry.list" supabase-db:/tmp/fk-retry.list
        docker exec supabase-db pg_restore -U supabase_admin -h localhost -d postgres --use-list=/tmp/fk-retry.list /tmp/lovable.backup 2>> "$OUT/restore.log" && echo "   внешний ключ support_tickets_operator_id_fkey создан" || echo "!! внешний ключ создать не удалось, см. restore.log"
        docker exec supabase-db rm -f /tmp/fk-retry.list
      fi
    fi
    echo "== Ошибки restore: $(grep -c 'ERROR' "$OUT/restore.log" || true) (role sandbox_exec — служебная роль Lovable, её права не нужны). Остальные разобрать и записать в runbook:"
    grep 'ERROR' "$OUT/restore.log" | sort | uniq -c | sort -rn | head -30 || true
    $PSQL -d postgres -c "NOTIFY pgrst, 'reload schema'"
    $PSQL -d postgres -f - < "$(dirname "$0")/verify-db.sql" > "$OUT/verify-target.txt" 2>&1 || true
    echo "Цифры новой базы: $OUT/verify-target.txt"
    if [ -f "$OUT/verify-source.txt" ]; then
      echo "== Расхождения с эталоном (пусто = совпадает):"
      diff "$OUT/verify-source.txt" "$OUT/verify-target.txt" || true
    fi
    ;;
  *) echo "неизвестная команда $cmd" >&2; exit 1 ;;
esac
