# Performance — deck de 100+ cartas (2026-11-30)

Deck: `bench/deck100.txt` (107 cartas, 89 nomes, inclui DFC e 19 terras básicas), idioma **pt**, A4, verso da galeria.

| Medição | Antes (`89da8a5`) | Depois |
|---|---|---|
| Código no ar, rede real | **falha: 429** da Scryfall em ~6 s (110 ms entre buscas; o limite de `/cards/search` é ~2 req/s) | — |
| Antes só com o intervalo corrigido (550 ms), Node | **57,1 s** (busca 52,7 s em ~110 requisições + imagens 4,4 s) | — |
| Node, frio | — | **6,9 s** (busca 4,8 s em **5 requisições** + imagens 2,1 s + PDF 0,08 s) |
| Navegador 390 px, frio (worker + IndexedDB + CSP) | — | **9,3 s** (busca 5,9 s + PDF 3,4 s) |
| Navegador, 2ª vez (cache IndexedDB) | — | **0,3 s** |

O que mudou:
- Identidade via `/cards/collection` (75 por requisição) e impressões localizadas com **uma busca OR** para várias cartas (`lang:pt (!"A" or !"B" …)`, `unique=cards`, URL ≤ 1000 caracteres).
- Respeito ao `Retry-After` do 429; ~2 req/s em search/collection, < 10 req/s no resto.
- Prévia com imagens `normal`; `large` só no PDF, baixadas com 8 em paralelo.
- Cache em IndexedDB (respostas 24 h + imagens).
- PDF montado num Web Worker, com barra de progresso real (busca → imagens → páginas).
- Galeria de impressões de cada carta sob demanda (`oracleid:` no idioma e depois em inglês).

Reproduzir (rede real, use com moderação): `BENCH=1 npx vitest run bench/new.bench.test.ts --silent=false`.
