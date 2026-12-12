#!/bin/sh
# ИИ просит клиента подождать, если сотрудник не отвечает больше часа.
# Вызывается cron'ом (deploy/cron/wharp). Снаружи эндпоинт закрыт в Caddy,
# поэтому вызываем его изнутри контейнера приложения.
set -eu
docker exec wharp-app node -e '
fetch("http://127.0.0.1:3000/api/public/hooks/operator-delay-notice", { method: "POST" })
  .then(async (r) => {
    const body = await r.text();
    console.log(new Date().toISOString(), "operator-delay", r.status, body.slice(0, 300));
    process.exit(r.ok ? 0 : 1);
  })
  .catch((e) => { console.error(new Date().toISOString(), "operator-delay failed", String(e)); process.exit(1); });
'
