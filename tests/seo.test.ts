import { describe, expect, it } from 'vitest'
import { faqJsonLd, headTags, robots, siteUrl, sitemap } from '../seo'
import { ROUTES } from '../site.config'
import { FAQ } from '../src/lib/faq'

describe('SEO', () => {
  const base = 'https://exemplo.com.br'
  it('URL base vem do env e cai no padrão', () => {
    expect(siteUrl('https://x.com/')).toBe('https://x.com')
    expect(siteUrl('')).toMatch(/^https:\/\//)
  })
  it('canonical e hreflang pt-BR/en/x-default', () => {
    const h = headTags(base, ROUTES[0])
    expect(h).toContain('rel="canonical" href="https://exemplo.com.br/"')
    expect(h).toContain('hreflang="en" href="https://exemplo.com.br/?lang=en"')
    expect(h).toContain('hreflang="x-default"')
  })
  it('JSON-LD FAQPage tem todas as perguntas da FAQ', () => {
    const json = JSON.parse(faqJsonLd('pt').replace(/<\/?script[^>]*>/g, ''))
    expect(json['@type']).toBe('FAQPage')
    expect(json.mainEntity).toHaveLength(FAQ.length)
    expect(json.mainEntity[0].name).toBe(FAQ[0].pt[0])
  })
  it('sitemap lista as rotas e robots aponta o sitemap', () => {
    const xml = sitemap(base)
    for (const r of ROUTES) expect(xml).toContain(`<loc>${base}${r.path}</loc>`)
    expect(robots(base)).toContain(`Sitemap: ${base}/sitemap.xml`)
  })
})
