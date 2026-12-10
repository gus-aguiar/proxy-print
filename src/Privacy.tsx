import { ADS_ON } from './lib/ads'
import { FullscreenButton } from './Fullscreen'
import { useState } from 'react'
import { setUiLang, uiLang, type UiLang } from './lib/i18n'
import { loadConsent, saveConsent } from './lib/consent'

const REPO = 'https://github.com/gus-aguiar/proxy-print'

const TEXT: Record<UiLang, { title: string; back: string; sections: [string, string[]][]; consent: (c: string) => string; reset: string }> = {
  pt: {
    title: 'Privacidade', back: '← Voltar ao Proxy Print',
    sections: [
      ['Resumo', ['Não há conta, login nem servidor guardando seus dados. Tudo roda no seu navegador.']],
      ['O que fica guardado no seu navegador', [
        'Sua lista do deck, idioma e opções da página (localStorage), para continuar de onde parou.',
        'Ajustes da impressora, artes escolhidas por carta e o verso escolhido (localStorage).',
        'Versos que você enviar (IndexedDB). Ficam só neste aparelho; você pode apagá-los no app.',
        'Sua escolha sobre anúncios (localStorage).',
        'Para apagar tudo, limpe os dados do site nas configurações do navegador.',
      ]],
      ['Scryfall', [
        'Os dados e imagens das cartas vêm da API pública da Scryfall. Seu navegador faz esses pedidos direto à Scryfall, que recebe seu IP como em qualquer site.',
        'As respostas e imagens ficam em cache no seu navegador (IndexedDB) para não repetir pedidos.',
        'O deck de exemplo não usa a Scryfall.',
      ]],
      ['Anúncios', [
        'O app pode exibir anúncios para se manter gratuito. Eles só carregam se você tocar em “Aceitar” no aviso. Se recusar, nenhum script de anúncio é carregado.',
        'Se aceitar, a rede de anúncios (ex.: Google AdSense) pode usar cookies e identificadores para exibir e medir anúncios, conforme a política dela.',
        'O PDF gerado nunca contém anúncios.',
      ]],
      ['Seus direitos (LGPD)', ['Você pode mudar sua escolha a qualquer momento abaixo. Como não guardamos dados em servidor, não há cadastro para acessar ou excluir.']],
      ['Contato', [`Dúvidas e pedidos: abra uma issue no repositório ${REPO}.`]],
    ],
    consent: (c) => `Sua escolha atual sobre anúncios: ${c}.`, reset: 'Mudar minha escolha',
  },
  en: {
    title: 'Privacy', back: '← Back to Proxy Print',
    sections: [
      ['Summary', ['There is no account, login or server storing your data. Everything runs in your browser.']],
      ['What is stored in your browser', [
        'Your deck list, language and page options (localStorage), so you can pick up where you left off.',
        'Printer settings, art chosen per card and the chosen back (localStorage).',
        'Backs you upload (IndexedDB). They stay on this device; you can delete them in the app.',
        'Your choice about ads (localStorage).',
        'To erase everything, clear site data in your browser settings.',
      ]],
      ['Scryfall', [
        'Card data and images come from the public Scryfall API. Your browser requests them directly from Scryfall, which sees your IP like any website.',
        'Responses and images are cached in your browser (IndexedDB) to avoid repeat requests.',
        'The sample deck does not use Scryfall.',
      ]],
      ['Ads', [
        'The app may show ads to stay free. They only load if you tap “Accept” on the notice. If you decline, no ad script is loaded.',
        'If you accept, the ad network (e.g. Google AdSense) may use cookies and identifiers to serve and measure ads, under its own policy.',
        'The generated PDF never contains ads.',
      ]],
      ['Your rights (LGPD/GDPR)', ['You can change your choice at any time below. Since we keep no data on a server, there is no account to access or delete.']],
      ['Contact', [`Questions and requests: open an issue at ${REPO}.`]],
    ],
    consent: (c) => `Your current ad choice: ${c}.`, reset: 'Change my choice',
  },
}

const NO_ADS: Record<UiLang, string> = {
  pt: 'Hoje o Proxy Print não mostra anúncios e não carrega nenhum script ou cookie de rede de anúncios. Se isso mudar, esta página será atualizada e o app vai pedir sua escolha antes de carregar qualquer anúncio. O PDF gerado nunca contém anúncios.',
  en: 'Proxy Print shows no ads today and loads no ad network script or cookie. If that changes, this page will be updated and the app will ask for your choice before loading any ad. The generated PDF never contains ads.',
}
const NO_ADS_RIGHTS: Record<UiLang, string> = {
  pt: 'Como não guardamos dados em servidor, não há cadastro para acessar ou excluir. Para apagar o que fica no seu navegador, limpe os dados do site.',
  en: 'We keep no data on a server, so there is no account to access or delete. To erase what stays in your browser, clear the site data.',
}

export function Privacy() {
  const [lang, setLang] = useState<UiLang>(uiLang())
  const [consent, setConsent] = useState(loadConsent())
  const T = TEXT[lang]
  const label = consent === 'accept' ? (lang === 'en' ? 'accepted' : 'aceito') : consent === 'reject' ? (lang === 'en' ? 'declined' : 'recusado') : lang === 'en' ? 'not chosen' : 'sem escolha'
  return (
    <main className="privacy">
      <nav className="privacy-nav">
        <a href="/">{T.back}</a>
        <span className="top-tools"><FullscreenButton /><span className="lang-toggle">
          {(['pt', 'en'] as const).map((l) => (
            <button key={l} className={l === lang ? 'on' : ''} aria-pressed={l === lang} onClick={() => { setUiLang(l); setLang(l) }}>{l.toUpperCase()}</button>
          ))}
        </span></span>
      </nav>
      <h1>{T.title}</h1>
      {T.sections.map(([h, ps0]) => {
        // sem anúncio ligado: a seção diz a verdade de hoje, sem pedir escolha
        const ps = !ADS_ON && (h === 'Anúncios' || h === 'Ads') ? [NO_ADS[lang]]
          : !ADS_ON && h.startsWith(lang === 'en' ? 'Your rights' : 'Seus direitos') ? [NO_ADS_RIGHTS[lang]] : ADS_ON ? ps0 : ps0.filter((p) => !/escolha sobre anúncios|choice about ads/.test(p))
        return (
        <section key={h}>
          <h2>{h}</h2>
          {ps.length === 1 ? <p>{ps[0]}</p> : <ul>{ps.map((p) => <li key={p}>{p}</li>)}</ul>}
        </section>
      )})}
      {ADS_ON && <>
      <p className="privacy-consent">{T.consent(label)}{' '}
        {consent && <button className="link" onClick={() => { try { localStorage.removeItem('proxy-print:consent:v1') } catch { /* */ } setConsent(null) }}>{T.reset}</button>}
      </p>
      {consent === null && (
        <p className="consent-actions inline">
          <button className="consent-btn" onClick={() => { saveConsent('reject'); setConsent('reject') }}>{lang === 'en' ? 'Decline' : 'Recusar'}</button>
          <button className="consent-btn" onClick={() => { saveConsent('accept'); setConsent('accept') }}>{lang === 'en' ? 'Accept' : 'Aceitar'}</button>
        </p>
      )}
      </>}
    </main>
  )
}
