import { FullscreenButton } from './Fullscreen'
import { useState } from 'react'
import { setUiLang, uiLang, type UiLang } from './lib/i18n'
import { SiteFooter } from './SiteFooter'

type Item = [string, string]
// Changelog curto e honesto: só o que entrou de fato em produção.
const DAYS: { date: string; items: Record<UiLang, Item[]> }[] = [
  {
    date: '2026-12-10',
    items: {
      pt: [
        ['Interface em português e inglês', 'Alternância PT/EN no topo de todas as páginas.'],
        ['Deck de exemplo', 'Experimente sem colar nada: um deck com cartas fictícias, sem buscar nada na internet.'],
        ['Selo PLAYTEST (opcional)', 'Uma faixa na caixa de texto, igual na prévia e no PDF. Desligado por padrão.'],
        ['Pular terrenos básicos', 'Deixa os básicos fora do PDF, para usar os que você já tem.'],
        ['Lista do deck no PDF', 'Página final opcional com quantidades e nomes, para conferir o corte.'],
        ['Tela cheia', 'Botão ⛶ no cabeçalho e dica para adicionar à tela inicial no celular.'],
        ['Guia "Imprimir em casa"', 'Papel, corte e sleeve, passo a passo.'],
        ['Apoiar', 'Link discreto para quem quiser ajudar. O app continua grátis e sem cadastro.'],
        ['Privacidade', 'Página explicando o que fica no seu navegador. Hoje não há anúncios.'],
      ],
      en: [
        ['Portuguese and English interface', 'PT/EN switch at the top of every page.'],
        ['Sample deck', 'Try it without pasting anything: a deck of made-up cards, nothing fetched from the internet.'],
        ['PLAYTEST seal (optional)', 'A band in the text box, the same in the preview and the PDF. Off by default.'],
        ['Skip basic lands', 'Leaves basics out of the PDF so you can use the ones you own.'],
        ['Deck list in the PDF', 'Optional last page with quantities and names, to check your cuts.'],
        ['Fullscreen', '⛶ button in the header and a tip to add the app to your phone home screen.'],
        ['"Printing at home" guide', 'Paper, cutting and sleeves, step by step (Portuguese).'],
        ['Support', 'A quiet link for anyone who wants to help. The app stays free, no sign-up.'],
        ['Privacy', 'A page explaining what stays in your browser. There are no ads today.'],
      ],
    },
  },
]

export function News() {
  const [lang, setLang] = useState<UiLang>(uiLang())
  const en = lang === 'en'
  return (
    <>
      <main className="privacy news">
        <nav className="privacy-nav">
          <a href="/">{en ? '← Back to Proxy Print' : '← Voltar ao Proxy Print'}</a>
          <span className="top-tools"><FullscreenButton /><span className="lang-toggle">
            {(['pt', 'en'] as const).map((l) => (
              <button key={l} className={l === lang ? 'on' : ''} aria-pressed={l === lang} onClick={() => { setUiLang(l); setLang(l) }}>{l.toUpperCase()}</button>
            ))}
          </span></span>
        </nav>
        <h1>{en ? "What's new" : 'Novidades'}</h1>
        {DAYS.map((d) => (
          <section key={d.date}>
            <h2><time dateTime={d.date}>{new Date(d.date + 'T12:00').toLocaleDateString(en ? 'en-US' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</time></h2>
            <ul>{d.items[lang].map(([h, p]) => <li key={h}><strong>{h}.</strong> {p}</li>)}</ul>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  )
}
