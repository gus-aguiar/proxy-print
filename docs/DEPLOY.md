# Deploy de proxy-print

Padrão do vitrine-kit (skill `deploy-vps`): borda Caddy compartilhada (`/opt/edge`, rede `edge`), TLS automático, subdomínio sslip.io. Imagem buildada no PC (VPS de 1 vCPU) e enviada com `docker save | ssh minha-vps docker load`.

- **URL alvo:** https://proxy-print.72-60-148-65.sslip.io
- **Compose:** `compose.yaml` → `/opt/proxy-print/compose.yaml` (container `proxy-print-web:8080`, sem porta publicada)
- **Borda:** `deploy/proxy-print.caddy` → `/opt/edge/sites/proxy-print.caddy` + `caddy reload`
- **Sem backup:** SPA estática, sem volume nem segredos; a imagem anterior é o rollback.
- **Rollback:** `ssh minha-vps 'cd /opt/proxy-print && TAG=<sha anterior> docker compose up -d --no-build --wait'`
- **Healthcheck:** `GET /health` responde 200 (ajuste no compose se a porta ou rota mudarem)

## Como fazer deploy

```bash
deploy/deploy.sh   # main atual: build no PC → docker load na VPS → compose up com rollback automático → confere 200 em todos os sites da VPS
```

## Checklist
- [x] Dockerfile multi-stage (Caddy servindo a SPA; container `read_only`, `no-new-privileges`, 64 MB)
- [x] `docker compose up` local com healthcheck verde (CI também sobe o container e testa `/health`)
- [x] `.env.example` (vazio: app sem segredos)
- [x] Subir na VPS e conferir logs (borda `/opt/edge/sites/proxy-print.caddy`, cert Let's Encrypt)
- [x] Backup: não se aplica (sem dados nem volume); a imagem anterior fica no host como rollback
- [ ] Monitor de uptime externo — decisão do Gustavo (`docs/DECISOES-PENDENTES.md`)
- [x] Smoke-test em prod (provas em `vitrine-kit/provas/proxy-print/`)
- [x] Registrar em `vitrine-kit/vps-estado.md`
- [x] `mc-post deploys` a cada deploy
