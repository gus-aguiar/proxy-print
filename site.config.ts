/**
 * URL pública do site: o ÚNICO lugar a trocar quando vier o domínio próprio.
 * No build, a variável de ambiente SITE_URL tem prioridade (ex.: SITE_URL=https://proxyprint.com.br npm run build).
 */
export const DEFAULT_SITE_URL = 'https://proxy-print.72-60-148-65.sslip.io'

/** Páginas públicas que entram no sitemap e ganham HTML próprio (canonical/hreflang certos sem depender de JS). */
export interface SiteRoute { path: string; title?: string; description?: string; faq?: boolean; bilingual: boolean }
export const ROUTES: SiteRoute[] = [
  { path: '/', faq: true, bilingual: true },
  { path: '/imprimir-em-casa', title: 'Imprimir proxies de Magic em casa: papel, corte, sleeve e duplex — Proxy Print', description: 'Gramatura de papel, impressão em 100%, estilete ou refiladora, sleeve com carta de fundo e frente e verso alinhado: guia prático para imprimir proxies em casa.', bilingual: false },
  { path: '/apoiar', title: 'Apoiar o Proxy Print', description: 'O Proxy Print é grátis e sem cadastro. Se ele te ajudou, apoie com o valor que quiser, por PIX ou Ko-fi.', bilingual: true },
  { path: '/privacidade', title: 'Privacidade — Proxy Print', description: 'O que o Proxy Print guarda no seu navegador, o que vai para a Scryfall e como apagar.', bilingual: true },
]
