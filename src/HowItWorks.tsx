import { t } from './lib/i18n'

/** "Como funciona" em 3 passos + perguntas frequentes, abaixo do app. */
const steps = () => [
  { t: t('Cole a lista', 'Paste the list'), d: t('Texto do Moxfield, Arena ou uma carta por linha.', 'Moxfield text, Arena, or one card per line.'), art: <><rect x="14" y="8" width="36" height="48" rx="4" className="p" /><path d="M21 20h22M21 28h18M21 36h22M21 44h12" className="l" /></> },
  { t: t('Escolha idioma, arte e verso', 'Pick language, art and back'), d: t('Troque a impressão de qualquer carta e pegue um verso pronto ou o seu.', 'Swap the printing of any card and use a ready-made back or your own.'), art: <><rect x="8" y="12" width="26" height="36" rx="3" className="p" transform="rotate(-8 21 30)" /><rect x="30" y="14" width="26" height="36" rx="3" className="a" /><path d="M43 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" className="s" /></> },
  { t: t('Baixe e imprima a 100%', 'Download and print at 100%'), d: t('PDF em A4 ou Carta com linhas de corte. Corte e jogue.', 'A4 or Letter PDF with cut lines. Cut and play.'), art: <><rect x="12" y="6" width="40" height="52" rx="2" className="p" /><path d="M25 10v44M39 10v44M16 23h32M16 41h32" className="c" /><path d="M46 46l8 8M54 46l-8 8" className="l" /></> },
]
const faq = (): [string, string][] => [
  [t('Por que imprimir em 100%?', 'Why print at 100%?'), t('A carta tem 63×88 mm. “Ajustar à página” encolhe tudo uns 3 a 6% e a proxy fica menor que a original na capa protetora (sleeve). No diálogo de impressão, escolha “Tamanho real” ou “100%”.', 'A card is 63×88 mm. “Fit to page” shrinks everything by 3 to 6%, and the proxy ends up smaller than the real card in the sleeve. In the print dialog, choose “Actual size” or “100%”.')],
  [t('Que papel usar?', 'What paper should I use?'), t('Sulfite 75–90 g funciona dentro de sleeve, com uma carta comum atrás para dar rigidez. Sem sleeve, papel de 180–250 g ou fotográfico fica mais firme. Teste uma folha antes de imprimir o deck inteiro.', '75–90 gsm copy paper works inside a sleeve, with a regular card behind it for stiffness. Without sleeves, 180–250 gsm or photo paper is firmer. Test one sheet before printing the whole deck.')],
  [t('E o verso no duplex?', 'What about backs in duplex?'), t('Cada folha de frente ganha uma folha de verso espelhada. Impressoras viram a folha de jeitos diferentes, então baixe a folha de teste e acerte a configuração em 3 passos antes. Ainda pode sobrar 1–2 mm de deslocamento; a sangria ajuda a esconder.', 'Each front sheet gets a mirrored back sheet. Printers flip the sheet in different ways, so download the test sheet and dial in the settings in 3 steps first. A 1–2 mm offset may remain; bleed helps hide it.')],
  [t('É grátis mesmo?', 'Is it really free?'), t('Sim. Não tem cadastro nem anúncio. Tudo roda no seu navegador: a lista e o PDF não saem do seu aparelho. As imagens das cartas vêm da Scryfall e ficam em cache local.', 'Yes. No sign-up, no ads. Everything runs in your browser: your list and the PDF never leave your device. Card images come from Scryfall and are cached locally.')],
  [t('É oficial? Posso vender?', 'Is it official? Can I sell them?'), t('Não e não. São proxies não oficiais, para testar decks e jogar com amigos. Não venda, não troque e não use no lugar de cartas originais em eventos oficiais. O app não tem relação com a Wizards of the Coast nem com a Scryfall.', 'No and no. These are unofficial proxies for testing decks and playing with friends. Do not sell or trade them, or use them in place of real cards at official events. The app is not affiliated with Wizards of the Coast or Scryfall.')],
]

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
      </section>
    </>
  )
}
