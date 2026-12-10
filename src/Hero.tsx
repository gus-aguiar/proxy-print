import { useEffect, useRef } from 'react'
import manifest from './lib/sample.manifest.json'

const SHEET = [0, 1, 2, 3, 4, 5, 2, 0, 3].map((i) => manifest[i].id)

/** Topo comercial: o que é, como fica a folha impressa e um deck de exemplo que roda sem rede. */
export function Hero({ onTry, onVisible }: { onTry: () => void; onVisible?: (v: boolean) => void }) {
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
        <h1 id="hero-h">Cole a lista do deck. Imprima as proxies prontas para cortar.</h1>
        <p className="hero-sub">PDF em A4 ou Carta, 9 cartas por folha, com linhas de corte e verso que cai certinho atrás de cada carta. Grátis, no navegador, sem cadastro.</p>
        <ul className="hero-benefits">
          <li><b>Seu idioma</b><span>Busca a impressão em português, japonês e mais; sem ela, sai em inglês.</span></li>
          <li><b>Arte por carta</b><span>Toque numa carta e escolha qualquer impressão dela.</span></li>
          <li><b>Verso alinhado</b><span>Folha de verso espelhada para o duplex, com teste da sua impressora.</span></li>
        </ul>
        <button className="primary hero-cta" onClick={onTry}>Experimentar com deck de exemplo</button>
        <p className="hero-note">O exemplo usa cartas fictícias e funciona até sem internet.</p>
      </div>
      <div className="hero-mock" aria-hidden="true">
        <div className="sheet back-sheet" />
        <div className="sheet">
          {SHEET.map((id, i) => <img key={i} src={`/exemplo/${id}.thumb.webp`} alt="" />)}
          <i className="cut v1" /><i className="cut v2" /><i className="cut h1" /><i className="cut h2" />
        </div>
        <span className="sheet-tag">folha A4 · 9 cartas</span>
      </div>
    </section>
  )
}
