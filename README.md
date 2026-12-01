# Proxy Print

Gerador de folhas de proxy de MTG em PDF, 100% no navegador (React + TS + Vite + pdf-lib).

- **Idioma:** busca a impressão localizada na Scryfall; sem ela, usa inglês e avisa quais cartas.
- **Verso:** desenhos prontos ou imagem enviada; cada folha de frente ganha uma folha de verso espelhada (borda longa ou curta) com o mesmo número de cartas.
- **Página:** A4 ou Carta, margem, sangria, espaço entre cartas, marcas ou linhas de corte.
- **Scryfall:** < 10 req/s (fila com 110 ms entre chamadas, retry em 429) e cache de 24 h no `localStorage`.

Proxy não oficial — uso pessoal, não vender. Não afiliado à Wizards of the Coast nem à Scryfall.

```bash
npm ci && npm run dev     # desenvolvimento
npm test                  # vitest (parser, layout, alinhamento do verso, Scryfall, PDF)
npm run build
```

Deploy: `docs/DEPLOY.md`. Prod: https://proxy-print.72-60-148-65.sslip.io
