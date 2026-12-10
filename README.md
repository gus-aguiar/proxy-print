# Proxy Print

**Print-ready Magic: The Gathering proxy sheets, entirely in the browser.** Paste a deck list, pick a language and the art for each card, choose a card back and download a PDF whose back pages land exactly behind the fronts.

**Demo: [proxy-print.72-60-148-65.sslip.io](https://proxy-print.72-60-148-65.sslip.io)**

![Hero with the sample deck](docs/img/hero.png)

**Features / Recursos**
- **PT/EN interface** — switch at the top of every page / interface em português e inglês.
- **Sample deck** — try it with made-up cards, nothing fetched / deck de exemplo com cartas fictícias.
- **Language & art** — localized printings from Scryfall (English fallback); tap a card to pick any printing.
- **Card backs** — 11 original 300 dpi designs or your own upload; backs at the end or interleaved for duplex, with a 3-step printer calibration wizard and fine scale.
- **PLAYTEST seal** (optional) — a band in the text box, same in the preview and the PDF.
- **Skip basic lands** (optional) — use the basics you own.
- **Deck list page** (optional) — last PDF page with quantities and names.
- **Fullscreen** — ⛶ button and add-to-home-screen tip on phones.
- **Support** — optional voluntary link (`/apoiar`); the app is free, no sign-up, no ads today.
- **What's new** — short changelog at `/novidades`.
- **Page:** A4 or Letter, margin, bleed, gap, crop marks or cut lines; page-by-page preview.
- **Polite with Scryfall:** batched lookups, ~2 req/s, honours `Retry-After`, 24 h IndexedDB cache; a 107-card deck in ~8 s (0.3 s cached) — `docs/PERFORMANCE.md`.
- PDF built with `pdf-lib` in a Web Worker. No backend.

![Arts, preview and backs](docs/img/preview.png)

Unofficial proxy tool for personal use — **not for sale**. Not affiliated with Wizards of the Coast or Scryfall.

## Rodar / Run

```bash
npm ci && npm run dev     # dev server
npm test                  # vitest: parser, layout + duplex alignment, Scryfall batching/rate limit/cache, PDF, backs, contrast
npm run build
npm run bench             # real-network timing of a 107-card deck (use sparingly)
npm run backs             # regenerate the 300 dpi card backs (scripts/backs-art.mjs)
```

## Em português

Gerador de folhas de proxy de MTG em PDF, 100% no navegador: cola a lista, escolhe idioma e arte de cada carta, verso (galeria própria ou upload) e baixa o PDF com o verso alinhado para frente e verso. Proxy não oficial, uso pessoal, não vender.

Deploy: `docs/DEPLOY.md` · Decisões e escopo: `STRATEGY.md` · Pendências do Gustavo: `docs/DECISOES-PENDENTES.md`

## Licença / License

Código sob a [licença MIT](LICENSE). Code is MIT-licensed.

A licença cobre só o código e as artes de verso geradas por `scripts/backs-art.mjs`. As imagens das cartas não fazem parte do repositório: são baixadas da [Scryfall](https://scryfall.com) no navegador de quem usa, e Magic: The Gathering é © Wizards of the Coast. The license covers the code and the generated card backs only; card images are fetched from Scryfall at runtime and are © Wizards of the Coast.

