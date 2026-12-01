#!/usr/bin/env bash
# Deploy do main atual na VPS (padrão vitrine-kit). Uso: deploy/deploy.sh
# Build no PC (VPS de 1 vCPU), docker load via ssh, sobe com rollback automático
# e confere que os outros sites da VPS seguem 200.
set -euo pipefail
cd "$(dirname "$0")/.."
VPS=${VPS:-minha-vps}
SHA=$(git rev-parse --short HEAD)
PREV=$(ssh -o BatchMode=yes "$VPS" "docker inspect proxy-print-web --format '{{.Config.Image}}' 2>/dev/null | cut -d: -f2" || true)
echo "deploy $SHA (anterior: ${PREV:-nenhuma})"
docker build -q -t "proxy-print:$SHA" -t proxy-print:latest . >/dev/null
docker save "proxy-print:$SHA" | gzip -1 | ssh "$VPS" 'gunzip | docker load' >/dev/null
if ! ssh "$VPS" "cd /opt/proxy-print && TAG=$SHA docker compose up -d --no-build --wait"; then
  echo "FALHOU: rollback para $PREV" >&2
  ssh "$VPS" "cd /opt/proxy-print && TAG=$PREV docker compose up -d --no-build --wait"
  exit 1
fi
ssh "$VPS" "docker tag proxy-print:$SHA proxy-print:latest"
fail=0
for u in https://proxy-print.72-60-148-65.sslip.io/health https://srv995296.hstgr.cloud/api/health https://72-60-148-65.sslip.io/health https://lista.72-60-148-65.sslip.io/api/health https://mtg.72-60-148-65.sslip.io/api/health https://tarot.72-60-148-65.sslip.io/; do
  c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$u"); echo "$c $u"; [ "$c" = 200 ] || fail=1
done
echo "rollback: ssh $VPS 'cd /opt/proxy-print && TAG=$PREV docker compose up -d --no-build --wait'"
exit $fail
