/** "Como funciona" em 3 passos + perguntas frequentes, abaixo do app. */
const STEPS = [
  { t: 'Cole a lista', d: 'Texto do Moxfield, Arena ou uma carta por linha.', art: <><rect x="14" y="8" width="36" height="48" rx="4" className="p" /><path d="M21 20h22M21 28h18M21 36h22M21 44h12" className="l" /></> },
  { t: 'Escolha idioma, arte e verso', d: 'Troque a impressão de qualquer carta e pegue um verso pronto ou o seu.', art: <><rect x="8" y="12" width="26" height="36" rx="3" className="p" transform="rotate(-8 21 30)" /><rect x="30" y="14" width="26" height="36" rx="3" className="a" /><path d="M43 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" className="s" /></> },
  { t: 'Baixe e imprima a 100%', d: 'PDF em A4 ou Carta com linhas de corte. Corte e jogue.', art: <><rect x="12" y="6" width="40" height="52" rx="2" className="p" /><path d="M25 10v44M39 10v44M16 23h32M16 41h32" className="c" /><path d="M46 46l8 8M54 46l-8 8" className="l" /></> },
]
const FAQ: [string, string][] = [
  ['Por que imprimir em 100%?', 'A carta tem 63×88 mm. “Ajustar à página” encolhe tudo uns 3 a 6% e a proxy fica menor que a original na capa protetora (sleeve). No diálogo de impressão, escolha “Tamanho real” ou “100%”.'],
  ['Que papel usar?', 'Sulfite 75–90 g funciona dentro de sleeve, com uma carta comum atrás para dar rigidez. Sem sleeve, papel de 180–250 g ou fotográfico fica mais firme. Teste uma folha antes de imprimir o deck inteiro.'],
  ['E o verso no duplex?', 'Cada folha de frente ganha uma folha de verso espelhada. Impressoras viram a folha de jeitos diferentes, então baixe a folha de teste e acerte a configuração em 3 passos antes. Ainda pode sobrar 1–2 mm de deslocamento; a sangria ajuda a esconder.'],
  ['É grátis mesmo?', 'Sim. Não tem cadastro nem anúncio. Tudo roda no seu navegador: a lista e o PDF não saem do seu aparelho. As imagens das cartas vêm da Scryfall e ficam em cache local.'],
  ['É oficial? Posso vender?', 'Não e não. São proxies não oficiais, para testar decks e jogar com amigos. Não venda, não troque e não use no lugar de cartas originais em eventos oficiais. O app não tem relação com a Wizards of the Coast nem com a Scryfall.'],
]

export function HowItWorks() {
  return (
    <>
      <section className="how" aria-labelledby="how-h">
        <h2 id="how-h">Como funciona</h2>
        <ol className="how-steps">
          {STEPS.map((s, i) => (
            <li key={i}>
              <svg viewBox="0 0 64 64" aria-hidden="true" className="how-art">{s.art}</svg>
              <div><b><span>{i + 1}</span>{s.t}</b><p>{s.d}</p></div>
            </li>
          ))}
        </ol>
      </section>
      <section className="faq" aria-labelledby="faq-h">
        <h2 id="faq-h">Perguntas frequentes</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>
    </>
  )
}
