import { FullscreenButton } from './Fullscreen'
import { useState } from 'react'
import { setUiLang, uiLang, type UiLang } from './lib/i18n'
import { KOFI_LINK, PIX_LINK, SUPPORTERS } from './lib/support'
import { SiteFooter } from './SiteFooter'

const TEXT = {
  pt: {
    back: '← Voltar ao Proxy Print', title: 'Apoiar o Proxy Print',
    lead: 'O Proxy Print é grátis e vai continuar grátis, sem cadastro e sem limite. Se ele te ajudou, você pode apoiar com o valor que quiser. Não apoiar não muda nada.',
    amountsH: 'Valores sugeridos', amountsNote: 'Qualquer valor ajuda. Você escolhe o valor na tela de pagamento.',
    useH: 'Para onde vai o dinheiro', use: ['Servidor e domínio onde o app roda.', 'Tempo para corrigir problemas e fazer o que for pedido.'],
    payH: 'Como apoiar', pix: 'Apoiar com PIX', kofi: 'Apoiar pelo Ko-fi', none: 'Os meios de apoio ainda não foram configurados. Obrigado pela intenção!',
    wallH: 'Quem já apoiou', wallNote: 'Só aparece aqui quem pediu.',
  },
  en: {
    back: '← Back to Proxy Print', title: 'Support Proxy Print',
    lead: 'Proxy Print is free and will stay free, with no sign-up and no limits. If it helped you, you can chip in any amount. Not supporting changes nothing.',
    amountsH: 'Suggested amounts', amountsNote: 'Any amount helps. You pick the amount on the payment page.',
    useH: 'Where the money goes', use: ['The server and domain the app runs on.', 'Time to fix problems and build what people ask for.'],
    payH: 'How to support', pix: 'Support with PIX (Brazil)', kofi: 'Support on Ko-fi', none: 'Support options are not set up yet. Thanks for the thought!',
    wallH: 'Supporters', wallNote: 'Only people who asked to be listed appear here.',
  },
} satisfies Record<UiLang, unknown>

const AMOUNTS = { pt: ['R$ 5', 'R$ 10', 'R$ 25'], en: ['US$ 2', 'US$ 5', 'US$ 10'] }

export function Support() {
  const [lang, setLang] = useState<UiLang>(uiLang())
  const T = TEXT[lang]
  return (
    <main className="support">
      <header className="page-head">
        <a className="hero-brand" href="/">
          <svg className="logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="4" width="22" height="30" rx="3" transform="rotate(-10 18 19)" fill="var(--accent-soft)" /><rect x="12" y="6" width="22" height="30" rx="3" fill="var(--accent)" /><path d="M23 13l1.6 4.4L29 19l-4.4 1.6L23 25l-1.6-4.4L17 19l4.4-1.6z" fill="var(--accent-ink)" /></svg>
          <span>Proxy Print</span>
        </a>
        <span className="top-tools"><FullscreenButton /><span className="lang-toggle">
          {(['pt', 'en'] as const).map((l) => (
            <button key={l} className={l === lang ? 'on' : ''} aria-pressed={l === lang} onClick={() => { setUiLang(l); setLang(l) }}>{l.toUpperCase()}</button>
          ))}
        </span></span>
      </header>
      <section className="support-intro">
        <div>
          <h1>{T.title}</h1>
          <p className="support-lead">{T.lead}</p>
          <a className="support-back" href="/">{T.back}</a>
        </div>
        <div className="support-art" aria-hidden="true">
          <img className="b" src="/backs/mandala-violeta.thumb.webp" alt="" width={240} height={327} decoding="async" />
          <img className="f" src={`/exemplo/coruja-astral${lang === 'en' ? '.en' : ''}.thumb.webp`} alt="" width={240} height={335} decoding="async" />
        </div>
      </section>
      <section className="step">
        <h2><span>1</span>{T.amountsH}</h2>
        <p>{lang === 'en' ? `Suggestion: ${AMOUNTS.en[0]}, ${AMOUNTS.en[1]} or ${AMOUNTS.en[2]}.` : `Sugestão: ${AMOUNTS.pt[0]}, ${AMOUNTS.pt[1]} ou ${AMOUNTS.pt[2]}.`} {T.amountsNote}</p>
      </section>
      <section className="step">
        <h2><span>2</span>{T.useH}</h2>
        <ul>{T.use.map((u) => <li key={u}>{u}</li>)}</ul>
      </section>
      <section className="step">
        <h2><span>3</span>{T.payH}</h2>
        {PIX_LINK || KOFI_LINK ? (
          <p className="support-pay">
            {PIX_LINK && <a className="primary support-btn" href={PIX_LINK} target="_blank" rel="noopener noreferrer">{T.pix}</a>}
            {KOFI_LINK && <a className="primary support-btn" href={KOFI_LINK} target="_blank" rel="noopener noreferrer">{T.kofi}</a>}
          </p>
        ) : <p>{T.none}</p>}
      </section>
      {SUPPORTERS.length > 0 && (
        <section className="step">
          <h2><span>♥</span>{T.wallH}</h2>
          <ul className="support-wall">{SUPPORTERS.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="hint">{T.wallNote}</p>
        </section>
      )}
      <SiteFooter />
    </main>
  )
}
