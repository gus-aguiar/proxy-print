# Anúncios no proxy-print

Pesquisa de políticas de 10/12/2026, feita só com leitura, sem cadastro em nenhuma rede. O código está pronto e desligado. Nada carrega enquanto o build usar `ADS_ON=false`, que é o padrão.

## ⚠️ Risco de política: ler antes de ligar
- **Wizards, Fan Content Policy:** a política diz que fan content "does not include… creating counterfeit/proxy *Magic: The Gathering*® cards", "regardless of whether that content is distributed for free". Proxy não está coberto pela política. Ela permite receita com anúncios só para fan content legítimo. Fonte: https://company.wizards.com/en/legal/fancontentpolicy
- **AdSense:** proíbe conteúdo que "sells or promotes the sale of counterfeit products". Counterfeit é definido como produto com marca ou logo "identical to or substantially indistinguishable". A política também proíbe conteúdo que "infringes copyright". Uma proxy impressa pode ser lida como falsificação. Risco: reprovação ou suspensão da conta. Fontes: https://support.google.com/publisherpolicies/answer/10502938 e https://support.google.com/publisherpolicies/answer/10402772
- **Media.net:** recusa de forma explícita "imitations of designer or other goods… or any products that infringe intellectual property rights". Fonte: https://www.media.net/legal/inventorypolicies/
- **Scryfall:** pelos trechos indexados, a API não pode ficar atrás de paywall e o app precisa "create additional value". É preciso manter o crédito do artista e não alterar as imagens. **Não verificado direto na página:** o Gustavo deve conferir no navegador, nas páginas "API Documentation" e "Card Imagery" do site da Scryfall (docs/api e docs/api/images).

**Posicionamento que reduz o risco, mas não o elimina:**
- Apresentar o app como ferramenta de playtest e uso pessoal, com o aviso "não oficial, não vender" já visível.
- O app não vende e não tem checkout. O PDF não leva anúncio nem marca da rede.
- O deck de exemplo usa cartas fictícias.
- A recomendação mais segura da pesquisa é manter anúncio fora da tela que gera o PDF e só em páginas de conteúdo original, como guias. O espaço "abaixo do hero" foi removido por decisão do hub.

## Rede recomendada
| Rede | Entrada | Encaixe |
|---|---|---|
| **AdSense (recomendada, com cautela)** | sem mínimo de tráfego; 18+ ([req.](https://support.google.com/adsense/answer/9724)) | única viável hoje; risco de counterfeit acima |
| Ezoic | 250 mil usuários/mês e exige seguir as políticas do AdSense ([req.](https://support.ezoic.com/kb/article/getting-started-ezoics-requirements)) | não atende ao tráfego mínimo |
| Carbon | 10 mil pageviews/mês, público de devs e designers, exclusividade ([join](https://www.carbonads.net/join), [FAQ](https://carbonads.net/faq)) | nicho errado |
| EthicalAds | 50 mil pageviews/mês, público de devs ([FAQ](https://www.ethicalads.io/publishers/faq/)) | nicho errado |
| Media.net | recusa PI e imitações ([policy](https://www.media.net/legal/inventorypolicies/)) | fora |

## O que o Gustavo precisa cadastrar (agentes não fazem)
1. Conta AdSense (18+, dados fiscais e de pagamento) e o site `proxy-print.72-60-148-65.sslip.io`. Domínio próprio ajuda na aprovação, porque um subdomínio sslip.io pode ser recusado.
2. Pegar o id `ca-pub-…` e passar para o build como `ADS_ON=true ADS_CLIENT=ca-pub-…`. Hoje `deploy/deploy.sh` não repassa essas variáveis; quando houver id, abrir PR para isso.
3. Em `public/ads.txt`, trocar `pub-XXXXXXXXXXXXXXXX` e descomentar a linha. Sem ads.txt, "all ad requests… are being rejected" ([fonte](https://support.google.com/adsense/answer/12170222)).
4. Para visitantes da Europa e do Reino Unido, ativar a CMP certificada do Google (exigência TCF desde 16/01/2024, [fonte](https://support.google.com/adsense/answer/13554116)). O banner atual cobre a LGPD, não o TCF.
5. Acrescentar em `/privacidade` o link "Como o Google usa informações" ([fonte](https://support.google.com/adsense/answer/9931967?hl=pt-BR)).
6. CSP do Caddy: liberar os domínios do AdSense (`pagead2.googlesyndication.com` etc.) só quando ligar.

## Como funciona no código
- `ADS_ON` (padrão false): o script da rede nem entra no bundle.
- `ADS_PREVIEW=true`: mostra o placeholder "Espaço publicitário" com tamanho reservado. Também liga no `npm run dev`.
- Espaço (decisão do hub, 10/12): um só, lateral de 160×600, só com tela ≥1200 px, fora do fluxo. Nenhum no celular, entre os passos ou sobre a prévia. O PDF nunca leva anúncio.
- O anúncio só carrega com `ADS_ON` e "Aceitar" no banner. Recusar tem o mesmo peso visual e a escolha fica lembrada.

## Plano B
- Doações (Ko-fi, GitHub Sponsors), sem anúncio: não depende da aprovação de rede nenhuma. O risco de PI da Wizards continua.
- O mais seguro é não monetizar o gerador. Se for monetizar, fazer um site separado de conteúdo original (guias de impressão e corte), com anúncios só lá.
