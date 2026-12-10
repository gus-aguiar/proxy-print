import { t } from './lib/i18n'
import { FAQ } from './lib/faq'

/** "Como funciona" em 3 passos + perguntas frequentes, abaixo do app. */
const steps = () => [
  { t: t('Cole a lista', 'Paste the list'), d: t('Texto do Moxfield, Arena ou uma carta por linha.', 'Moxfield text, Arena, or one card per line.'), art: <><rect x="14" y="8" width="36" height="48" rx="4" className="p" /><path d="M21 20h22M21 28h18M21 36h22M21 44h12" className="l" /></> },
  { t: t('Escolha idioma, arte e verso', 'Pick language, art and back'), d: t('Troque a impressão de qualquer carta e pegue um verso pronto ou o seu.', 'Swap the printing of any card and use a ready-made back or your own.'), art: <><rect x="8" y="12" width="26" height="36" rx="3" className="p" transform="rotate(-8 21 30)" /><rect x="30" y="14" width="26" height="36" rx="3" className="a" /><path d="M43 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" className="s" /></> },
  { t: t('Baixe e imprima a 100%', 'Download and print at 100%'), d: t('PDF em A4 ou Carta com linhas de corte. Corte e jogue.', 'A4 or Letter PDF with cut lines. Cut and play.'), art: <><rect x="12" y="6" width="40" height="52" rx="2" className="p" /><path d="M25 10v44M39 10v44M16 23h32M16 41h32" className="c" /><path d="M46 46l8 8M54 46l-8 8" className="l" /></> },
]
const faq = (): [string, string][] => FAQ.map((f) => [t(f.pt[0], f.en[0]), t(f.pt[1], f.en[1])])

export function HowItWorks() {
  return (
    <>
      <section className="how" aria-labelledby="how-h">
        <h2 id="how-h">{t('Como funciona', 'How it works')}</h2>
        <ol className="how-steps">
          {steps().map((s, i) => (
            <li key={i}>
              <svg viewBox="0 0 64 64" aria-hidden="true" className="how-art">{s.art}</svg>
              <div><b><span>{i + 1}</span>{s.t}</b><p>{s.d}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section className="faq" aria-labelledby="faq-h">
        <h2 id="faq-h">{t('Perguntas frequentes', 'Frequently asked questions')}</h2>
        {faq().map(([q, a]) => (
          <details key={q.slice(0, 24)}><summary>{q}</summary><p>{a}</p></details>
        ))}
        <p className="faq-more"><a href="/imprimir-em-casa">{t('Guia completo: imprimir proxies em casa (papel, corte, sleeve, duplex)', 'Full guide: printing proxies at home (in Portuguese)')}</a></p>
      </section>
    </>
  )
}
