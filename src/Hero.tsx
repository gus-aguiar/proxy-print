import { useEffect, useRef } from 'react'
import manifest from './lib/sample.manifest.json'
import { t, type UiLang } from './lib/i18n'
import { FullscreenButton } from './Fullscreen'

const SHEET = [0, 1, 2, 3, 5, 6, 2, 0, 3].map((i) => manifest[i].id)

/** Topo comercial: o que é, como fica a folha impressa e um deck de exemplo que roda sem rede. */
export function Hero({ onTry, onVisible, lang, onLang }: { onTry: () => void; onVisible?: (v: boolean) => void; lang: UiLang; onLang: (l: UiLang) => void }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !onVisible || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => onVisible(e.isIntersecting), { threshold: 0, rootMargin: '-80px 0px 0px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [onVisible])
  return (
    <section ref={ref} className="hero" aria-labelledby="hero-h">
      <div className="hero-copy">
        <p className="hero-brand">
          <svg className="logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="4" width="22" height="30" rx="3" transform="rotate(-10 18 19)" fill="var(--accent-soft)" /><rect x="12" y="6" width="22" height="30" rx="3" fill="var(--accent)" /><path d="M23 13l1.6 4.4L29 19l-4.4 1.6L23 25l-1.6-4.4L17 19l4.4-1.6z" fill="var(--accent-ink)" /></svg>
          <span>Proxy Print</span>
        </p>
        <div className="top-tools">
        <FullscreenButton />
        <div className="lang-toggle" role="group" aria-label={t('Idioma da interface', 'Interface language')}>
          {(['pt', 'en'] as const).map((l) => (
            <button key={l} lang={l === 'pt' ? 'pt-BR' : 'en'} aria-pressed={lang === l} onClick={() => onLang(l)}>{l.toUpperCase()}</button>
          ))}
        </div>
        </div>
        <h1 id="hero-h">{t('Cole a lista do deck. Imprima as proxies prontas para cortar.', 'Paste your deck list. Print proxies ready to cut.')}</h1>
        <p className="hero-sub">{t('PDF em A4 ou Carta, 9 cartas por folha, com linhas de corte e verso que cai certinho atrás de cada carta. Grátis, no navegador, sem cadastro.', 'A4 or Letter PDF, 9 cards per sheet, with cut lines and a back that lands right behind each card. Free, in your browser, no sign-up.')}</p>
        <ul className="hero-benefits">
          <li><b>{t('Seu idioma', 'Your language')}</b><span>{t('Busca a impressão em português, japonês e mais; sem ela, sai em inglês.', 'Finds the printing in Portuguese, Japanese and more; if there is none, it falls back to English.')}</span></li>
          <li><b>{t('Arte por carta', 'Art per card')}</b><span>{t('Toque numa carta e escolha qualquer impressão dela.', 'Tap a card and pick any of its printings.')}</span></li>
          <li><b>{t('Verso alinhado', 'Aligned backs')}</b><span>{t('Folha de verso espelhada para o duplex, com teste da sua impressora.', 'Mirrored back sheet for duplex, with a test for your printer.')}</span></li>
        </ul>
        <button className="primary hero-cta" onClick={onTry}>{t('Experimentar com deck de exemplo', 'Try with a sample deck')}</button>
        <p className="hero-note">{t('O exemplo usa cartas fictícias e funciona até sem internet.', 'The sample uses made-up cards and works even offline.')}</p>
      </div>
      <div className="hero-mock" aria-hidden="true">
        <div className="sheet back-sheet" />
        <div className="sheet">
          {SHEET.map((id, i) => <img key={i} src={`/exemplo/${id}${lang === 'en' ? '.en' : ''}.thumb.webp`} alt="" width={240} height={335} loading="lazy" decoding="async" />)}
          <i className="cut v1" /><i className="cut v2" /><i className="cut h1" /><i className="cut h2" />
        </div>
        <span className="sheet-tag">{t('folha A4 · 9 cartas', 'A4 sheet · 9 cards')}</span>
      </div>
    </section>
  )
}
