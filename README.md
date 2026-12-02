# Proxy Print

**Print-ready Magic: The Gathering proxy sheets, entirely in the browser.** Paste a deck list, pick a language and the art for each card, choose a card back and download a PDF whose back pages land exactly behind the fronts.

Demo: https://proxy-print.72-60-148-65.sslip.io

![Arts, preview and backs](docs/img/preview.png)

- **Language:** localized printings from Scryfall; cards with no printing in that language use the English image.
- **Art picker:** tap a card to choose any printing (requested language first, then English).
- **Card backs:** 11 original designs generated from code at 300 dpi, or upload your own (kept in the browser for next time when it allows storage; not in private windows). Backs go at the end of the PDF (default) or interleaved for automatic duplex; a 3-step calibration wizard sets mirroring, art rotation and page order for your printer, plus a fine scale adjustment.
- **Page:** A4 or Letter, margin, bleed, gap, crop marks or cut lines; page-by-page preview before downloading.
- **Fast and polite with Scryfall:** batched lookups (`/cards/collection` + OR searches), ~2 req/s on search endpoints, honours `Retry-After`, 24 h IndexedDB cache. A 107-card deck goes from search to PDF in ~8 s (0.3 s cached) — see `docs/PERFORMANCE.md`.
- PDF built with `pdf-lib` in a Web Worker. No backend.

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

