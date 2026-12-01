# proxy-print Strategy

## Vision

Monta e imprime proxies de cartas de Magic em PDF pronto para cortar.

### Prova antes de afirmação
Nada é "pronto" sem teste no CI e smoke-test em prod.

### Escopo
**Entra:** colar lista (texto/Moxfield/Arena) → idioma (impressão localizada da Scryfall, fallback inglês) → escolher arte por carta → A4/Carta, margem, sangria, espaço, linhas de corte → verso (galeria própria 300 dpi ou upload) → prévia → PDF. Tudo no navegador, mobile first, tema roxo AA.

**Fica de fora:** backend, contas, salvar decks na nuvem, venda/checkout, reprodução do verso oficial ou de marcas, scraping de sites que não oferecem API aberta.

### Regras técnicas que já custaram caro
- Scryfall: ~2 req/s em `/cards/search|named|collection`, < 10 req/s no resto, respeitar `Retry-After`. Insistir em 429 leva a bloqueio de IP (aconteceu em 2026-11-30 durante a medição).
- Busca em lote sempre (`/cards/collection` 75 + consultas OR); nunca 1 requisição por carta.

## Hipotéticos

Ideias avaliadas e o veredito, para não serem refeitas. Formato: problema, proposta, veredito (aceito/recusado) e porquê.

### H1 - Importar deck direto por link do Moxfield
- Problema: colar texto é um passo a mais.
- Proposta: buscar o deck pela URL.
- Veredito: **adiado**. O Moxfield bloqueia clientes sem User-Agent aprovado (visto no mtg-no-papel) e o app não tem backend. Exige pedido de acesso ao Moxfield (ação em terceiro → decisão do Gustavo).

### H2 - Verso oficial do Magic na galeria
- Veredito: **recusado**. Marca de terceiro; a galeria é só de arte própria.

### H3 - Imagens `png` (745x1040) no PDF
- Veredito: **recusado por ora**. ~1 MB por carta → PDF de ~100 MB num deck de 100. `large` (672x936 JPEG) dá ~270 dpi na carta e 12 MB no deck inteiro.

### H4 - Versos intercalados para duplex automático
- Veredito: **aceito como opção**, padrão "no final" (pedido do Gustavo). Confirmação pendente em docs/DECISOES-PENDENTES.md.
