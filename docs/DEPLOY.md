# Deploy de proxy-print

Padrão do vitrine-kit (skill `deploy-vps`): borda Caddy compartilhada (`/opt/edge`, rede `edge`), TLS automático, subdomínio sslip.io. Imagem buildada no PC (VPS de 1 vCPU) e enviada com `docker save | ssh minha-vps docker load`.

- **URL alvo:** https://proxy-print.72-60-148-65.sslip.io
- **Compose:** `compose.yaml` → `/opt/proxy-print/compose.yaml` (container `proxy-print-web:8080`, sem porta publicada)
- **Borda:** `deploy/proxy-print.caddy` → `/opt/edge/sites/proxy-print.caddy` + `caddy reload`
- **Sem backup:** SPA estática, sem volume nem segredos; a imagem anterior é o rollback.
- **Rollback:** `ssh minha-vps 'cd /opt/proxy-print && TAG=<sha anterior> docker compose up -d --no-build --wait'`
- **Healthcheck:** `GET /health` responde 200 (ajuste no compose se a porta ou rota mudarem)

## Checklist
- [ ] Dockerfile multi-stage, usuário não-root
- [ ] `docker compose up` local com healthcheck verde
- [ ] `.env.example` completo
- [ ] Subir na VPS e conferir logs
- [ ] Backup do volume + um restore de teste
- [ ] Monitor de uptime
- [ ] Skill `smoke-test` em prod
- [ ] Registrar em `vitrine-kit/vps-estado.md` (URL, commit, rollback, backup)
- [ ] `mc-post deploys "🚀 proxy-print: <url> — smoke-test ok"`
