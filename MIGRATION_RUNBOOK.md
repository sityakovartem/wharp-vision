# Перенос Wharp Support с Lovable на свой сервер (Timeweb Cloud)

Пошаговый план с точными командами. Старую систему в Lovable не удаляем: она нужна для сверки и отката. Production переключается только на этапе 7, после полного теста.

Обозначения: **[владелец]** — делает владелец проекта в браузере; остальное — команды на сервере от пользователя `wharp`.

## Что уже проверено на репетиции (2026-12-11)

Репетиция прошла на тестовой копии: официальный Supabase self-hosted `self-hosted/v0.8.6`, синтетическая база, собранная из миграций репозитория, тестовые данные.

| Проверка | Результат |
| --- | --- |
| Сборка Docker-образа приложения, запуск, healthcheck | OK |
| `/login`, `/admin`, `/admin/tickets/<id>` по HTTPS через Caddy | 200 |
| Эндпоинт автозакрытия снаружи | 404 (закрыт), изнутри cron-скриптом работает: тикет закрыт с `closed_by_kind=auto` |
| `db-proxy`, Studio (`/`) на API-домене снаружи | 404 (закрыты) |
| `import-lovable-db.sh restore`: 0 ошибок, счётчики, политики, RLS, права, Realtime совпали с эталоном | OK |
| Вход перенесённого пользователя со старым паролем | OK |
| Копирование файлов Storage с проверкой sha256, повторный запуск докопирует только новое | OK |
| Резервная копия → расшифровка → тестовое восстановление | OK |

Чего репетиция **не** проверила (нет доступа из тестовой среды): запуск `db-proxy` в Edge Runtime и реальные соединения с Hit/Horda, отправку в Telegram, загрузку в S3 Timeweb (проверена на локальной замене), выпуск сертификатов Let's Encrypt. Это проверяется на этапах 5 и 6.

Найдено на репетиции:

- Историю миграций нельзя применить заново с нуля: три файла падают (повтор `ALTER PUBLICATION`, повторное создание типа и политик, порядок функций). Поэтому переносим полный экспорт базы, миграции заново не применяем.
- При выборочном восстановлении флаг RLS (`ROW SECURITY`) легко потерять. Скрипт его переносит, а `verify-db.sql` проверяет отдельно.

## Этап 0. Защита текущей системы [владелец]

1. Убедиться, что https://wharp-vision.lovable.app работает.
2. GitHub уже подключён (репозиторий `wharp-vision`). Исходный commit миграции: `218b25b`.
3. Lovable: **More → Database → Manage → Settings → Export project data → Database → Export → Start export**. Дождаться письма, скачать `.backup` из **More → Storage**.
4. Записать дату и время экспорта: `______________` (всё, что появится позже, перенесём дельтой на этапе 7).
5. Узнать, где настроен запуск автозакрытия обращений (`/api/public/hooks/auto-close-stale-tickets`): в репозитории расписания нет. Записать: `______________`.

## Этап 1. Сервер Timeweb Cloud

Один сервер для всего: приложение, база (Postgres в составе Supabase), файлы и HTTPS. Резервные копии лежат отдельно, в S3-хранилище.

1. **[владелец]** Облачный сервер: Ubuntu 24.04, 4 vCPU / 8 ГБ RAM / 160 ГБ NVMe, регион ближе к базам Hit и Horda. Вход по SSH-ключу. Включить автоматические бэкапы сервера (дополнение, не замена наших копий базы).
2. **[владелец]** Сеть → Firewall (если доступен в панели): входящие только 22/tcp, 80/tcp, 443/tcp, 443/udp; привязать к серверу.
3. **[владелец]** S3-хранилище: приватный бакет `wharp-backups` и ключи доступа (Access Key / Secret Key). Адрес `https://s3.twcstorage.ru`, регион `ru-1` уже прописаны в `deploy/backup.env.example`.
4. На сервере от root:

```sh
# со своего компьютера (репозиторий приватный, поэтому файл копируем):
scp deploy/scripts/server-setup.sh root@<IP>:/root/
# на сервере:
sh /root/server-setup.sh
```

Скрипт ставит Docker, создаёт пользователя `wharp`, включает вход только по ключу, ufw (22/80/443), автообновления безопасности, swap, каталоги `/opt/wharp`.

Docker публикует порты в обход ufw, поэтому все внутренние сервисы привязаны к `127.0.0.1`, а наружу отвечает только Caddy (80/443). Cloud Firewall из п. 2 — второй уровень защиты.

## Этап 2. Код и Supabase

Репозиторий приватный: серверу нужен ключ только на чтение (deploy key).

```sh
ssh wharp@<IP>
ssh-keygen -t ed25519 -N "" -f ~/.ssh/github_deploy -C wharp-server
cat ~/.ssh/github_deploy.pub
```

**[владелец]** GitHub → `wharp-vision` → Settings → Deploy keys → Add deploy key: вставить строку, галочку «Allow write access» не ставить.

```sh
printf 'Host github.com\n  IdentityFile ~/.ssh/github_deploy\n' >> ~/.ssh/config
git clone -b migration/digitalocean git@github.com:sityakovartem/wharp-vision.git /opt/wharp/app
cd /opt/wharp/app/deploy
cp .env.example .env && cp backup.env.example backup.env && chmod 600 .env backup.env
nano .env           # APP_DOMAIN, API_DOMAIN, ACME_EMAIL (на время теста — тестовые домены)
sh supabase/install.sh
```

`install.sh` скачивает официальный установщик Supabase на закреплённой версии `self-hosted/v0.8.6`, генерирует все секреты и ключи (JWT, `anon`/`service_role`, `sb_publishable`/`sb_secret`, ES256), прописывает адреса, кладёт функцию `db-proxy` и подключает `docker-compose.wharp.yml` (порты только на `127.0.0.1`, секреты `db-proxy`).

Почта: для писем восстановления пароля заполните `SMTP_*` и `SMTP_ADMIN_EMAIL` в `/opt/wharp/supabase/.env` (подойдёт любой SMTP, например почта домена).

CA-сертификаты Hit и Horda положить файлами `/opt/wharp/secrets/hit-ca.pem` и `horda-ca.pem` (`chmod 600`) и запустить `sh supabase/install.sh` ещё раз — он запишет их в `.env`.

```sh
cd /opt/wharp/supabase && sh run.sh start && sh run.sh status
sh run.sh secrets     # отсюда значения для /opt/wharp/app/deploy/.env
```

Заполнить в `/opt/wharp/app/deploy/.env`:

| Переменная приложения | Откуда |
| --- | --- |
| `SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PUBLISHABLE_KEY` | `SUPABASE_PUBLISHABLE_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | `SERVICE_ROLE_KEY` |
| `DB_PROXY_SECRET` | `DB_PROXY_SECRET` |
| `SUPABASE_URL`, `VITE_SUPABASE_URL` | `https://<API_DOMAIN>` |
| `PUBLIC_APP_URL` | `https://<APP_DOMAIN>` |

## Этап 3. База

Скопировать экспорт на сервер: `scp lovable.backup wharp@<IP>:/opt/wharp/migration/`.

```sh
cd /opt/wharp/app/deploy/scripts
./import-lovable-db.sh plan    /opt/wharp/migration/lovable.backup   # что внутри, ничего не меняет
./import-lovable-db.sh source  /opt/wharp/migration/lovable.backup   # эталон в базе lovable_src
./import-lovable-db.sh restore /opt/wharp/migration/lovable.backup   # перенос в рабочую базу
```

Что делает `restore`: переносит схему `public` целиком (таблицы, функции, триггеры, RLS и политики, права, данные, Realtime-публикация), данные `auth.users` и `auth.identities` (аккаунты с хэшами паролей), `storage.buckets`, `storage.objects` и политики Storage. Служебные схемы новой установки не пересоздаются, история миграций повторно не применяется.

Проверка: скрипт печатает ошибки и расхождения с эталоном. Нужно: 0 ошибок и пустой diff. Каждое отклонение записать в журнал внизу.

Если в `plan` есть `pg_cron`: `docker exec supabase-db psql -U supabase_admin -h localhost -d lovable_src -c "select jobid, schedule, command, active from cron.job"`. Такие расписания не включаем на новой базе, их заменяет cron сервера (этап 7).

Сессии не переносятся: после переключения все операторы входят заново со своими паролями.

## Этап 4. Приложение

```sh
cd /opt/wharp/app/deploy
docker compose up -d --build
docker compose ps        # wharp-app: healthy
```

Caddy сам получит сертификаты Let's Encrypt, когда DNS тестовых доменов будет указывать на сервер.

## Этап 5. Файлы и внешние БД

Список файлов и копирование (адрес старого проекта — `VITE_SUPABASE_URL` из `.env` в Lovable, вида `https://<ref>.supabase.co`):

```sh
docker exec supabase-db psql -U supabase_admin -h localhost -d postgres -AtF $'\t' \
  -c "select bucket_id, name, coalesce(metadata->>'mimetype',''), coalesce(metadata->>'size','-1') from storage.objects order by 1,2" \
  > /opt/wharp/migration/storage-objects.tsv
SB=/opt/wharp/supabase/.env
docker run --rm --network supabase_default \
  -e OLD_SUPABASE_URL=https://<old-ref>.supabase.co \
  -e NEW_SUPABASE_URL=http://kong:8000 \
  -e NEW_SERVICE_ROLE_KEY="$(grep '^SERVICE_ROLE_KEY=' $SB | cut -d= -f2-)" \
  -e NEW_SECRET_KEY="$(grep '^SUPABASE_SECRET_KEY=' $SB | cut -d= -f2-)" \
  -v /opt/wharp/app/deploy/scripts:/scripts:ro -v /opt/wharp/migration:/work \
  node:22-slim node /scripts/copy-storage.mjs /work/storage-objects.tsv
```

Bucket `support-attachments` публичный, поэтому файлы скачиваются по публичным ссылкам. Отчёт с sha256 каждого файла: `/opt/wharp/migration/storage-copy-report.tsv`. Файлы со статусом не `copied`/`skip` перенести вручную (Lovable → More → Storage).

Старые ссылки на вложения в сообщениях указывают на домен Lovable, но приложение не открывает их напрямую: оно берёт путь файла из ссылки и выдаёт подписанную ссылку нового хранилища.

Внешние БД: в админке → Настройки → Базы данных нажать «Проверить» для Hit и Horda (`select 1` через `db-proxy`), затем открыть обращение с реальным Telegram ID и проверить блоки клиента, подписки, Remnawave, транзакций. Логи: `cd /opt/wharp/supabase && sh run.sh logs functions`.

`db-proxy` доступен только изнутри (`DB_PROXY_URL=http://kong:8000/functions/v1/db-proxy`), снаружи Caddy отвечает 404. Код функции не менялся.

## Этап 6. Полный тест на тестовых доменах

Чек-лист (отмечать результат):

- [ ] Вход администратора, вход оператора, выход и повторный вход
- [ ] Восстановление пароля: письмо приходит, ссылка ведёт на новый домен
- [ ] Оператор видит только свои сервисы, админ-настройки ему недоступны
- [ ] Прямой переход и обновление страницы на `/admin`, `/admin/tickets/<id>`, `/support/<id>`, `/admin/stats`
- [ ] Создание web-обращения, ответ оператора, ответ клиента, назначение, закрытие, автор закрытия
- [ ] Список обращений обновляется сам (Realtime)
- [ ] Быстрые ответы по сервисам и в правильном порядке
- [ ] Канбан и статистика показывают перенесённые данные
- [ ] Поиск пользователя по Telegram ID
- [ ] Старое вложение открывается; новое загружается и открывается после `docker compose restart`
- [ ] Hit и Horda: проверка подключения и панель БД в обращении; таймаут не вешает страницу
- [ ] В браузере (DevTools → Network) нет запросов к `lovable.app` / `supabase.co`
- [ ] `sudo /opt/wharp/app/deploy/scripts/backup.sh` → в S3-бакете появилась копия; `./restore.sh test daily/<имя>` проходит
- [ ] Тестовые обращения удалены или помечены

Telegram на этом этапе не трогаем: webhook ботов остаётся на старой системе.

## Этап 7. Переключение

1. **[владелец]** Сообщить операторам об окне 15–30 минут.
2. Новый экспорт из Lovable (как в этапе 0), скачать, `scp` на сервер.
3. На сервере: остановить приложение (`docker compose stop app`), перенести базу заново на чистую установку:
   ```sh
   cd /opt/wharp/supabase && sh run.sh stop && sudo rm -rf /opt/wharp/supabase/volumes/db/data && docker volume rm supabase_db-config && sh run.sh start
   cd /opt/wharp/app/deploy/scripts && ./import-lovable-db.sh source <новый.backup> && ./import-lovable-db.sh restore <новый.backup>
   ```
   Файлы Storage при этом остаются; повторный `copy-storage.mjs` докопирует только новые.
4. Поменять в `deploy/.env` домены на `support.wharp.ru` / `api.support.wharp.ru`, в `/opt/wharp/supabase/.env` — `SUPABASE_PUBLIC_URL`, `API_EXTERNAL_URL`, `SITE_URL`, `ADDITIONAL_REDIRECT_URLS`, затем `sh run.sh recreate` и `docker compose up -d --build`.
5. **[владелец]** DNS: A-записи `support.wharp.ru` и `api.support.wharp.ru` → IP сервера. Дождаться, пока откроется https://support.wharp.ru.
6. Webhook ботов: в админке → Настройки → Боты → «Зарегистрировать webhook» для Hit и Horda. Проверить:
   ```sh
   TOKEN=$(docker exec supabase-db psql -U supabase_admin -h localhost -d postgres -Atc "select token from bot_configs where bot='hit'")
   curl -s "https://api.telegram.org/bot$TOKEN/getWebhookInfo" | jq '{url, pending_update_count, last_error_message}'; unset TOKEN
   ```
   URL должен быть `https://support.wharp.ru/api/public/telegram/hit` (и `/horda`), без ошибок. Отправить тестовое сообщение каждому боту.
7. Автозакрытие: выключить старое расписание (см. этап 0, п. 5), затем включить новое:
   ```sh
   sudo cp /opt/wharp/app/deploy/cron/wharp /etc/cron.d/wharp
   sudo sed -i 's|^#\*/15|*/15|' /etc/cron.d/wharp && sudo chmod 644 /etc/cron.d/wharp
   sudo cp /opt/wharp/app/deploy/logrotate/wharp /etc/logrotate.d/wharp
   ```
8. Smoke test по чек-листу этапа 6 на боевом домене, наблюдать логи первые часы.

## Откат

1. DNS `support.wharp.ru` вернуть на прежний адрес.
2. Webhook ботов вернуть на старый адрес (кнопкой в старой админке Lovable).
3. `sudo sed -i 's|^\*/15|#*/15|' /etc/cron.d/wharp` и включить старое расписание.
4. Обращения, созданные в новой системе за время работы, выгрузить (`support_tickets`/`support_messages` с `created_at` после переключения) и перенести вручную.

Lovable Cloud и старые файлы не удалять до конца периода наблюдения (минимум 2 недели).

## Восстановление из резервной копии (авария)

1. Новый сервер: этапы 1–2 (с той же версией Supabase).
2. `./restore.sh fetch daily/<имя>`, затем распаковать `config.tar` в `/opt/wharp` (вернёт `.env` и секреты) и `storage.tar` в `/opt/wharp/supabase/volumes/`.
3. База: тем же проверенным способом, что и перенос из Lovable, на свежей установке: `./import-lovable-db.sh source <папка>/db.dump && ./import-lovable-db.sh restore <папка>/db.dump`. Нужно 0 ошибок и пустой diff.
4. Этап 4, этап 7 п. 5–7.

Раз в месяц: `./restore.sh test daily/<последняя>` и сверить цифры.

## ИИ-ассистент

Lovable AI Gateway заменён прямым вызовом провайдера (`src/lib/ai-provider.server.ts`, OpenAI Responses API, тот же JSON-формат ответа). Пока в `deploy/.env` не заданы `AI_PROVIDER=openai`, `AI_API_KEY`, `AI_MODEL`, ИИ выключен: тестовый пользователь получает обычный сценарий с оператором. После выбора провайдера заполнить переменные, `docker compose up -d app` и проверить четыре сценария: обычный ответ, неуверенность, первая и вторая просьба позвать оператора.

## Изменения кода для переноса

- `bun.lock`: 77 пакетов скачивались из закрытого npm-кэша Lovable; адреса заменены на публичный npm, версии и хэши те же.
- `src/lib/ai-provider.server.ts` (новый), `src/lib/ai-support.server.ts`: ИИ без Lovable AI Gateway, выключается без ключа.
- `src/lib/telegram-setup.functions.ts`: убран запасной адрес `*.lovable.app` для webhook; без `PUBLIC_APP_URL` настройка webhook выдаёт ошибку.
- `src/lib/external-db/client.server.ts`: `DB_PROXY_URL` позволяет вызывать `db-proxy` по внутреннему адресу.

## Журнал выполнения

| Дата | Этап | Команда / действие | Результат, отклонения |
| --- | --- | --- | --- |
| 2026-12-11 | Аудит, репетиция | см. раздел «Что уже проверено» | OK |
| | | | |
