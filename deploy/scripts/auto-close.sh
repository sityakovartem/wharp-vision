#!/bin/sh
# Автозакрытие Telegram-обращений без ответа клиента 36 часов.
# Вызывается cron'ом (deploy/cron/wharp). Снаружи эндпоинт закрыт в Caddy,
# поэтому вызываем его изнутри контейнера приложения.
set -eu
docker exec wharp-app node -e '
fetch("http://127.0.0.1:3000/api/public/hooks/auto-close-stale-tickets", { method: "POST" })
  .then(async (r) => {
    const body = await r.text();
    console.log(new Date().toISOString(), "auto-close", r.status, body.slice(0, 300));
    process.exit(r.ok ? 0 : 1);
  })
  .catch((e) => { console.error(new Date().toISOString(), "auto-close failed", String(e)); process.exit(1); });
'
