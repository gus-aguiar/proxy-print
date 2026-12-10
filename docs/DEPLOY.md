# Deploy de proxy-print

Deploy sem root, pelo contrato do `vitrine-kit/infra/ops-deploy`: os agentes entram na VPS como `ops` (`ssh vps-ops`, fora do grupo `docker`) e só rodam `sudo proxy-print-deploy`. A imagem é buildada no PC (VPS de 1 vCPU).

- **URL:** https://proxy-print.72-60-148-65.sslip.io
- **Imagem / container:** `proxy-print:<sha>` / `proxy-print-web:8080` (sem porta publicada; a borda `/opt/edge` alcança pela rede `edge`)
- **Healthcheck:** `GET /health` responde 200
- **Sem backup:** SPA estática, sem volume nem segredos; a imagem anterior é o rollback.

## Deploy

```bash
deploy/deploy.sh
```

Exige árvore limpa. Faz o build do HEAD, envia só a tag do sha e confere o resultado:

```bash
docker save proxy-print:<sha> | gzip -1 | ssh vps-ops sudo proxy-print-deploy <sha>
```

- Salve **só** `proxy-print:<sha>`, sem `:latest`: o wrapper lê o `manifest.json` do tar e recusa qualquer outro nome.
- O sha tem de 7 a 40 hex.
- Na VPS o wrapper faz `docker load`, `TAG=<sha> docker compose up -d --no-build --wait` e, se o container não ficar healthy, volta sozinho para a imagem anterior (rc=5).
- Depois o script confere que o `status` mostra `proxy-print:<sha> healthy` e faz o smoke: `/health` e a home (200 e texto "Proxy Print") e 200 nos outros sites da VPS.

Códigos de saída do wrapper: 2 argumento inválido, 3 deploy em andamento, 4 tar recusado, 5 falhou (rollback feito), 6 disco ou snapshot.

## Status

```bash
deploy/deploy.sh status     # = ssh vps-ops sudo proxy-print-deploy status
```

Imprime container, imagem, id e saúde, por exemplo `proxy-print-web proxy-print:c46fcad aa6eb6e79045 healthy`.

## Rollback

```bash
deploy/deploy.sh rollback   # = ssh vps-ops sudo proxy-print-deploy rollback, depois status e smoke
```

Volta para a imagem anterior ao último deploy. Só essa versão é garantida (o prune noturno mantém 2 imagens por repositório). Para voltar mais, faça o deploy do commit desejado.

## O que ficou com o root

`/opt/proxy-print/compose.yaml`, `.env` (não há: app sem segredos), a borda Caddy (`/opt/edge/sites/proxy-print.caddy`), volumes e cron. Quem troca o compose define montagens e privilégios do container, o que equivale a root.

O `deploy.sh` não envia compose por `scp` nem usa `minha-vps`. O `compose.yaml` e o `deploy/proxy-print.caddy` deste repositório são a referência do que está na VPS: para mudar, abra PR aqui e peça ao hub (Gustavo ou `minha-vps`) para aplicar.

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

## Domínio próprio (SEO)

A URL pública fica só em `site.config.ts` (`DEFAULT_SITE_URL`); `SITE_URL=<url> npm run build` a sobrescreve. Dela saem canonical, hreflang (pt-BR, en = `?lang=en`, x-default), `og:url`/`og:image`, o JSON-LD FAQPage (gerado de `src/lib/faq.ts`), `sitemap.xml` e `robots.txt`. Cada rota de `ROUTES` ganha `<rota>/index.html` com o head dela (o `Caddyfile` serve `{path}/index.html`). Ao trocar o domínio: mude `DEFAULT_SITE_URL`, faça o deploy e envie o sitemap no Search Console.
