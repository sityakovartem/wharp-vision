#!/bin/sh
# Первичная подготовка чистого Droplet (Ubuntu 24.04). Запускать от root один раз:
#   curl -fsSL https://raw.githubusercontent.com/<owner>/<repo>/<branch>/deploy/scripts/server-setup.sh | sh
# или скопировать файл на сервер и выполнить: sh server-setup.sh
set -eu

ADMIN_USER="${ADMIN_USER:-wharp}"

echo "==> Обновление системы"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get upgrade -y
apt-get install -y ca-certificates curl git jq openssl ufw rclone unattended-upgrades fail2ban

echo "==> Docker Engine + Compose (официальный репозиторий Docker)"
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

echo "==> Пользователь $ADMIN_USER"
if ! id "$ADMIN_USER" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$ADMIN_USER"
fi
usermod -aG docker,sudo "$ADMIN_USER"
mkdir -p "/home/$ADMIN_USER/.ssh"
if [ -f /root/.ssh/authorized_keys ] && [ ! -f "/home/$ADMIN_USER/.ssh/authorized_keys" ]; then
  cp /root/.ssh/authorized_keys "/home/$ADMIN_USER/.ssh/authorized_keys"
fi
chown -R "$ADMIN_USER:$ADMIN_USER" "/home/$ADMIN_USER/.ssh"
chmod 700 "/home/$ADMIN_USER/.ssh"
# sudo без пароля для администратора (входа по паролю нет, только SSH-ключ)
echo "$ADMIN_USER ALL=(ALL) NOPASSWD:ALL" > "/etc/sudoers.d/90-$ADMIN_USER"
chmod 440 "/etc/sudoers.d/90-$ADMIN_USER"

echo "==> SSH: только по ключу"
cat > /etc/ssh/sshd_config.d/90-wharp.conf <<'CONF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
CONF
systemctl reload ssh || systemctl reload sshd || true

echo "==> Firewall: наружу только SSH, 80, 443"
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "==> Автоматические обновления безопасности"
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Swap 2 ГБ (запас памяти при сборке)"
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Каталоги"
mkdir -p /opt/wharp/secrets /opt/wharp/backups /opt/wharp/migration /var/log/wharp
chown -R "$ADMIN_USER:$ADMIN_USER" /opt/wharp /var/log/wharp
chmod 700 /opt/wharp/secrets /opt/wharp/backups /opt/wharp/migration

echo
echo "Готово. Дальше входите как $ADMIN_USER: ssh $ADMIN_USER@<IP сервера>"
