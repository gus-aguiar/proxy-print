#!/usr/bin/env bash
# Deploy sem root (contrato vitrine-kit/infra/ops-deploy): o ops só roda `sudo proxy-print-deploy`.
# Uso: deploy/deploy.sh            build do HEAD no PC, envia a imagem e faz smoke
#      deploy/deploy.sh status     container, imagem, id e saúde
#      deploy/deploy.sh rollback   volta para a imagem anterior ao último deploy
# O wrapper na VPS faz docker load, compose up --wait e rollback automático (rc=5).
# compose.yaml, .env e borda Caddy são do root: mudança neles é pedido ao hub (docs/DEPLOY.md).
set -euo pipefail
cd "$(dirname "$0")/.."
VPS=${VPS:-vps-ops}
URL=https://proxy-print.72-60-148-65.sslip.io
remoto() { ssh -o BatchMode=yes "$VPS" sudo proxy-print-deploy "$@"; }

smoke() {
  local fail=0 c
  for u in "$URL/health" "$URL/" https://srv995296.hstgr.cloud/api/health https://72-60-148-65.sslip.io/health https://lista.72-60-148-65.sslip.io/api/health https://mtg.72-60-148-65.sslip.io/api/health https://tarot.72-60-148-65.sslip.io/; do
    c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$u" || true); echo "$c $u"; [ "$c" = 200 ] || fail=1
  done
  # guarda a página antes do grep: com pipefail, `curl | grep -q` falha (SIGPIPE) quando o HTML é grande
  local home; home=$(curl -fs --max-time 15 "$URL/" || true)
  grep -q 'Proxy Print' <<<"$home" || { echo "FALHOU: home sem 'Proxy Print'" >&2; fail=1; }
  for p in /sitemap.xml /robots.txt /imprimir-em-casa; do
    c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$URL$p" || true); echo "$c $URL$p"; [ "$c" = 200 ] || fail=1
  done
  return $fail
}

case "${1:-}" in
  status) remoto status; exit ;;
  rollback) remoto rollback; remoto status; smoke; exit ;;
  "") ;;
  *) echo "uso: deploy/deploy.sh [status|rollback]" >&2; exit 2 ;;
esac

if [ -n "$(git status --porcelain)" ]; then
  echo "FALHOU: árvore com mudanças não commitadas; o sha não descreveria a imagem" >&2; exit 2
fi
SHA=$(git rev-parse --short HEAD)
echo "antes:  $(remoto status || echo desconhecido)"
docker build -q -t "proxy-print:$SHA" . >/dev/null
# Só a tag do sha (sem :latest): o wrapper recusa qualquer outro nome no tar.
docker save "proxy-print:$SHA" | gzip -1 | remoto "$SHA"
ST=$(remoto status); echo "depois: $ST"
case "$ST" in
  *"proxy-print:$SHA"*healthy*) ;;
  *) echo "FALHOU: a VPS não está em proxy-print:$SHA healthy" >&2; exit 1 ;;
esac
smoke
echo "rollback: deploy/deploy.sh rollback"
