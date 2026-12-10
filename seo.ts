// Gera canonical, hreflang, JSON-LD FAQPage, sitemap.xml e robots.txt a partir de site.config.ts e da FAQ.
import type { Plugin } from 'vite'
import { DEFAULT_SITE_URL, ROUTES, type SiteRoute } from './site.config.ts'
import { FAQ } from './src/lib/faq.ts'

export const siteUrl = (env = process.env.SITE_URL) => (env || DEFAULT_SITE_URL).replace(/\/+$/, '')
const abs = (base: string, path: string) => base + (path === '/' ? '/' : path)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

export function headTags(base: string, r: SiteRoute): string {
  const url = abs(base, r.path)
  const tags = [`<link rel="canonical" href="${url}" />`]
  if (r.bilingual) {
    const en = `${url}?lang=en`
    tags.push(`<link rel="alternate" hreflang="pt-BR" href="${url}" />`, `<link rel="alternate" hreflang="en" href="${en}" />`, `<link rel="alternate" hreflang="x-default" href="${url}" />`)
  }
  return tags.join('\n    ')
}

export function faqJsonLd(lang: 'pt' | 'en' = 'pt'): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang === 'en' ? 'en' : 'pt-BR',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f[lang][0], acceptedAnswer: { '@type': 'Answer', text: f[lang][1] } })),
  }
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

export function sitemap(base: string, routes = ROUTES, lastmod = new Date().toISOString().slice(0, 10)): string {
  const urls = routes.map((r) => {
    const url = abs(base, r.path)
    const alt = r.bilingual
      ? `\n    <xhtml:link rel="alternate" hreflang="pt-BR" href="${url}"/>\n    <xhtml:link rel="alternate" hreflang="en" href="${esc(url + '?lang=en')}"/>\n    <xhtml:link rel="alternate" hreflang="x-default" href="${url}"/>`
      : ''
    return `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>${alt}\n  </url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`
}

export const robots = (base: string) => `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`

/** index.html usa %SITE_URL% e <!--seo:head-->; cada rota extra vira <rota>/index.html com o head dela. */
export function seoPlugin(): Plugin {
  const base = siteUrl()
  const home = ROUTES[0]
  return {
    name: 'proxy-print-seo',
    enforce: 'post',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replaceAll('%SITE_URL%', base).replace('<!--seo:head-->', `${headTags(base, home)}\n    ${faqJsonLd('pt')}`),
    },
    generateBundle(_, bundle) {
      const index = bundle['index.html']
      if (!index || index.type !== 'asset') return
      const html = String(index.source)
      for (const r of ROUTES.slice(1)) {
        let page = html
          .replace(/<link rel="canonical"[\s\S]*?<script type="application\/ld\+json">[\s\S]*?<\/script>/, headTags(base, r))
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${abs(base, r.path)}`)
        if (r.title) page = page.replace(/<title>[^<]*<\/title>/, `<title>${esc(r.title)}</title>`).replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(r.title)}`)
        if (r.description) page = page.replace(/(<meta name="description" content=")[^"]*/, `$1${esc(r.description)}`)
        this.emitFile({ type: 'asset', fileName: `${r.path.slice(1)}/index.html`, source: page })
      }
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(base) })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots(base) })
    },
  }
}
