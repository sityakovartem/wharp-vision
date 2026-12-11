# Wharp Support

Саппорт-платформа Wharp: обращения из веба и Telegram-ботов Hit и Horda, панель операторов, быстрые ответы, данные клиентов из внешних БД сервисов.

Стек: React 19, TanStack Start (SSR), Vite 7, Tailwind 4, Supabase (Postgres, Auth, Storage, Realtime, Edge Functions).

## Где работает

| Окружение | Адрес | Как устроено |
| --- | --- | --- |
| Свой сервер (Timeweb Cloud) | https://support.wharp.ru, API https://api.support.wharp.ru | Docker: приложение на Node.js 22 + Caddy (HTTPS) + self-hosted Supabase |
| Lovable (старое) | https://wharp-vision.lovable.app | Остаётся резервом до конца переноса |

Перенос описан по шагам в [MIGRATION_RUNBOOK.md](MIGRATION_RUNBOOK.md). Публикация в Lovable больше не обновляет свой сервер.

## Структура развёртывания на сервере

```
/opt/wharp/
  app/          этот репозиторий (git clone)
    deploy/.env         настройки приложения (секреты, не в Git)
    deploy/backup.env   настройки резервных копий (секреты, не в Git)
  supabase/     официальная конфигурация Supabase self-hosted (deploy/supabase/install.sh)
  secrets/      CA-сертификаты Hit/Horda
  backups/      локальные копии за 2 дня (основные — в S3-хранилище Timeweb)
```

## Команды

Все команды выполняются на сервере от пользователя `wharp`.

**Запуск и остановка**

```sh
cd /opt/wharp/supabase && sh run.sh start        # сначала Supabase
cd /opt/wharp/app/deploy && docker compose up -d  # потом приложение и Caddy

cd /opt/wharp/app/deploy && docker compose down   # остановить приложение
cd /opt/wharp/supabase && sh run.sh stop          # остановить Supabase
```

**Статус и логи**

```sh
docker ps
cd /opt/wharp/app/deploy && docker compose logs -f app      # приложение
cd /opt/wharp/app/deploy && docker compose logs -f caddy    # HTTPS и запросы
cd /opt/wharp/supabase && sh run.sh logs auth               # любой сервис Supabase
cd /opt/wharp/supabase && sh run.sh logs functions          # db-proxy
tail -f /var/log/wharp/auto-close.log /var/log/wharp/backup.log
cat /var/log/wharp/backup.status                            # итог последней копии
```

**Обновление приложения**

```sh
cd /opt/wharp/app
sudo /opt/wharp/app/deploy/scripts/backup.sh          # 1. свежая копия
git pull                                             # 2. новый код
cd deploy
docker tag wharp-app:latest wharp-app:previous       # 3. запомнить текущий образ
docker compose build app                             # 4. собрать
docker compose up -d app                             # 5. перезапуск (~5 сек простоя)
docker compose ps app                                # 6. healthy?
```

Если в обновлении есть новые SQL-миграции, применяйте только их, по одной, после резервной копии:

```sh
docker exec -i supabase-db psql -U supabase_admin -h localhost -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/<новый файл>.sql
```

Откат на предыдущий образ: `docker tag wharp-app:previous wharp-app:latest && docker compose up -d app`.

**Панель Supabase Studio** наружу не открыта. Откройте туннель со своего компьютера: `ssh -L 8000:127.0.0.1:8000 wharp@<IP сервера>`, затем http://localhost:8000 (логин и пароль: `sh run.sh secrets` в `/opt/wharp/supabase`).

## Переменные окружения

Список и пояснения: [deploy/.env.example](deploy/.env.example) и [deploy/backup.env.example](deploy/backup.env.example).

- `VITE_*` вшиваются в браузерный код при сборке образа. После их изменения нужна пересборка (`docker compose build app`).
- `SUPABASE_SERVICE_ROLE_KEY`, `DB_PROXY_SECRET`, `AI_API_KEY` есть только на сервере и никогда не попадают в `VITE_*`.
- ИИ-ассистент выключен, пока не заданы `AI_PROVIDER=openai`, `AI_API_KEY`, `AI_MODEL`. Без них обращения идут оператору как обычно.

## Разработка

```sh
bun install
bun run dev
```

Сборка как на сервере: `NITRO_PRESET=node-server bun run build && node .output/server/index.mjs`.
