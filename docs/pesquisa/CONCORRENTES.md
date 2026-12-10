# Concorrentes: como sites de proxy de Magic se apresentam e se pagam

> Pesquisa de 2026-12-10. Fontes: só páginas públicas (home, FAQ, sobre, privacidade, ads.txt e robots.txt), 13 pedidos no total com 5 s entre eles, sem API e sem Scryfall. O que depende de JavaScript rodando não foi visto e aparece como "não verificado".

## Recomendação

**Comece pelo apoio voluntário e deixe o anúncio para depois, com no máximo 1 espaço fora do fluxo.** Dos sites que funcionam, nenhum mostra anúncio no HTML. O que está crescendo (Proxxied, com 300 apoiadores declarados) se vende como **"free, ad-free"** e vive de um "pague o quanto quiser" a partir de US$ 0,99. Nesse nicho, "sem anúncio" virou argumento de venda. Se o AdSense entrar (branch `feat/espacos-anuncio`), que seja 1 espaço longe da lista e do botão de PDF. A decisão é do Gustavo, porque envolve dinheiro.

Além disso, o maior ganho barato é de **SEO**: hoje o app está em `*.sslip.io`, sem domínio próprio. Sem domínio, o resto do SEO rende pouco.

## O que cada um faz

| Site | Quem é / modelo | Anúncios (ads.txt) | Dinheiro | Como fala de "proxy" |
|---|---|---|---|---|
| **MTGPrint** (mtgprint.net) | Serviço grátis da **CardTrader** (marketplace). Cola lista no formato Arena → PDF. | ads.txt declara **Google AdSense** (1 linha, `DIRECT`). Nenhum espaço de anúncio no HTML servido; contagem real **não verificada** (pode vir por JS). | Funil para o marketplace (rodapé com link e banner de "deck box" da CardTrader), botão **Donate** (PayPal) e pedido de avaliação no Trustpilot. | Usa "proxy" abertamente. Na FAQ: "Wizards of the Coast is not opposed to proxies, but they must be distinguishable", por isso a opção de selo **"Playtest Card"**. |
| **MPC Autofill** (mpcfill.com) | Open source (GPL-3), de um dev só. Monta pedido para a gráfica MakePlayingCards, com banco de artes da comunidade. | Sem ads.txt. Analytics: GA (com opt-out) e Cloudflare. | Nenhum: "all of its features will always be free". | "playtest cards for kitchen-table gaming". "does not condone or support the resale". Joga a responsabilidade do direito de imagem para o usuário (termos da MPC). |
| **Proxxied** (proxxied.com) | O concorrente mais completo, criado em ago/2025. Deck builder, proxy builder, contas (Supabase), PWA/desktop, também Pokémon e Yu-Gi-Oh. | Sem ads.txt (a URL cai na SPA). Privacidade: "free, **ad-free**", "not designed around cross-site advertising". | **Proxxied Plus, pague o quanto quiser** (a partir de US$ 0,99/mês, via Stripe): nuvem para arte própria, projetos ilimitados, presets, upscaling com IA. Grátis: 3 projetos e 10 decks. Mural de mensagens de apoiadores na home. Página "Supplies" com materiais recomendados. | "playtesting, casual use, and custom projects, not official tournament play. We do not condone reproductions or counterfeits." Cita a Fan Content Policy da Wizards. "Card tools are never paywalled." |
| **MTG.Design** (mtg.design) | Editor de cartas customizadas (não é impressora de proxy), com conta e comunidade (eventos como "Moxtober"). | Sem ads.txt. Privacidade: "Currently, there is no advertising". | **Patreon** ("Become a Legend": acesso antecipado e Discord exclusivo). | Aviso padrão da Fan Site Policy da Wizards: "not affiliated with, endorsed…". |
| **proxyking.com** | Domínio estacionado (redireciona para `/lander`). | n/a | n/a | n/a |

Observação de robots.txt: MPCFill e Proxxied liberam tudo para `*` (`Content-Signal: search=yes, ai-train=no, use=reference`) e bloqueiam crawlers de IA pelo nome (inclusive o ClaudeBot). A leitura aqui foi pontual, feita a pedido, com User-Agent genérico e sem uso para treino. Fica registrado para a decisão de repetir ou não.

## O que eles fazem melhor que nós

- **Fluxo:** Proxxied importa por **link** do Moxfield/Archidekt (é o nosso H1, adiado por falta de backend) e guarda projetos. MTGPrint resolve tokens, emblemas e o set inteiro só pelo código, imprime o verso digitando "back" e é PWA instalável.
- **Recursos de corte:** MTGPrint tem selo "Playtest", "pular terrenos básicos", página com a lista do deck no PDF, cantos pretos e espaçamento de 0,2 ou 3 mm já pensado para sangria. A FAQ dele traz print do diálogo de impressão de cada app (Chrome, Preview, Acrobat).
- **SEO:** Proxxied usa `canonical`, `hreflang` (en, en-US, en-CA, en-AU), 3 blocos JSON-LD (FAQPage), Open Graph/Twitter, sitemap, título com palavras-chave ("Free Proxy Card Maker & Print Sheet Generator") e páginas de conteúdo (Guides, How It Works, Supplies, Changelog). MTGPrint coloca "PROXY print" na meta description e se apoia no domínio da CardTrader. Nós já temos title, description bilíngue e OG, mas faltam domínio, canonical, hreflang, JSON-LD e sitemap.
- **Confiança:** prova social (mural de apoiadores, Trustpilot), página "Sobre" com quem faz, changelog público.

Onde estamos à frente: PDF no idioma da carta (MTGPrint: "Not at the moment"), verso alinhado para duplex, versos próprios em 300 dpi, sem conta nenhuma e interface em PT/EN.

## 5 ideias para copiar (o conceito, não o código nem a arte)

1. **Selo "Playtest" opcional na carta.** Reforça o "não vender" na própria carta, sem depender só de um aviso. Vem do MTGPrint e é o argumento que eles usam com a Wizards.
2. **Apoio "pague o quanto quiser", com mural de apoiadores.** Um botão discreto (Ko-fi, PayPal ou Pix) e frases de quem apoiou. Não pede conta nem backend se o mural for estático. Vem do Proxxied. Depende do Gustavo (dinheiro).
3. **Pacote de SEO:** domínio próprio, `canonical`, `hreflang` pt-BR/en, JSON-LD `FAQPage` gerado a partir da FAQ que já existe e `sitemap.xml`. Vem do Proxxied.
4. **Atalhos no PDF:** "pular terrenos básicos" e "página final com a lista do deck", que ajuda a conferir o corte. Vem do MTGPrint.
5. **Guia "imprimir em casa"** (papel, gramatura, cortador, sleeve, duplex), em PT. É conteúdo para busca em português, onde quase não há concorrência. Mais tarde pode ter links de afiliado, se o Gustavo quiser. Vem da página Supplies do Proxxied.

Fora do escopo atual (vira hipotético no STRATEGY se alguém propuser): contas e nuvem, upscaling com IA, pedido automático em gráfica e banco de artes da comunidade.
