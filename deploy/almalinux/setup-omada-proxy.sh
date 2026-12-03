#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/digital-twin"
CONF_SRC="deploy/almalinux/omada-proxy.conf"
CONF_DST="/etc/nginx/conf.d/digital-twin.conf"
BROKER_SRC="deploy/almalinux/omada-token-broker.py"
BROKER_UNIT_SRC="deploy/almalinux/omada-token-broker.service"
BROKER_ENV_SRC="deploy/almalinux/omada.env.example"
BROKER_DIR="/opt/omada-broker"
BROKER_ENV_DIR="/etc/omada-broker"
BROKER_ENV="$BROKER_ENV_DIR/omada.env"
BROKER_UNIT_DST="/etc/systemd/system/omada-token-broker.service"

sudo dnf install -y nginx python3

if ! id -u omada-broker >/dev/null 2>&1; then
  sudo useradd --system --home-dir /nonexistent --shell /sbin/nologin omada-broker
fi

sudo mkdir -p "$APP_DIR"
sudo cp -r build/. "$APP_DIR/"

sudo mkdir -p "$BROKER_DIR"
sudo cp "$BROKER_SRC" "$BROKER_DIR/omada-token-broker.py"
sudo chown root:omada-broker "$BROKER_DIR" "$BROKER_DIR/omada-token-broker.py"
sudo chmod 750 "$BROKER_DIR" "$BROKER_DIR/omada-token-broker.py"

sudo mkdir -p "$BROKER_ENV_DIR"
if [ ! -f "$BROKER_ENV" ]; then
  sudo cp "$BROKER_ENV_SRC" "$BROKER_ENV"
fi
sudo chown root:omada-broker "$BROKER_ENV_DIR" "$BROKER_ENV"
sudo chmod 750 "$BROKER_ENV_DIR"
sudo chmod 640 "$BROKER_ENV"

sudo cp "$BROKER_UNIT_SRC" "$BROKER_UNIT_DST"
sudo systemctl daemon-reload
sudo systemctl enable --now omada-token-broker
sudo systemctl restart omada-token-broker

sudo cp "$CONF_SRC" "$CONF_DST"
sudo rm -f /etc/nginx/conf.d/default.conf
sudo setsebool -P httpd_can_network_connect 1 || true
sudo firewall-cmd --permanent --add-service=http || true
sudo firewall-cmd --reload || true
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl restart nginx

echo "Set real credentials in $BROKER_ENV, then: sudo systemctl restart omada-token-broker"
echo "Health check: curl -fsS http://127.0.0.1:8055/health"
