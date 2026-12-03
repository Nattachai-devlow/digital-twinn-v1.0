#!/usr/bin/env bash
set -euo pipefail

BROKER_SRC="deploy/almalinux/omada-token-broker.py"
BROKER_UNIT_SRC="deploy/almalinux/omada-token-broker.service"
BROKER_ENV_SRC="deploy/almalinux/omada.env.example"
BROKER_DIR="/opt/omada-broker"
BROKER_ENV_DIR="/etc/omada-broker"
BROKER_ENV="$BROKER_ENV_DIR/omada.env"
BROKER_UNIT_DST="/etc/systemd/system/omada-token-broker.service"

sudo dnf install -y python3

if ! id -u omada-broker >/dev/null 2>&1; then
  sudo useradd --system --home-dir /nonexistent --shell /sbin/nologin omada-broker
fi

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

echo "Set real credentials in $BROKER_ENV, then: sudo systemctl restart omada-token-broker"
echo "Health check on VMware: curl -fsS http://127.0.0.1:8055/health"
