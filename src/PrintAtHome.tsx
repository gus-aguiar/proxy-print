import { FullscreenButton } from './Fullscreen'
import { uiLang } from './lib/i18n'

/** Guia "imprimir em casa" (só PT: conteúdo para busca em português). Sem links de afiliado. */
const SECTIONS: { id: string; h: string; items: string[] }[] = [
  {
    id: 'papel',
    h: 'Papel e gramatura',
    items: [
      'Sulfite comum de 75 g/m² é o mais barato e funciona bem dentro de sleeve, com uma carta comum atrás (veja abaixo). Sozinho, dobra e marca no embaralhar.',
      'Sulfite de 90 g/m² é o meio-termo: um pouco mais firme e a frente transparece menos quando você imprime verso.',
      'Para jogar sem sleeve, use couché fosco de 150 a 180 g/m². O fosco reflete menos luz na mesa e risca menos que o fotográfico brilhante.',
      'Acima de uns 200 g/m², muita impressora doméstica não puxa o papel pela bandeja normal. Use a alimentação manual ou a bandeja traseira e confira a gramatura máxima no manual da impressora.',
      'Teste uma folha antes de imprimir o deck inteiro: um deck de 100 cartas são 12 folhas de frente (9 por folha), mais 12 de verso se você imprimir verso.',
    ],
  },
  {
    id: 'impressora',
    h: 'Impressora em 100%',
    items: [
      'No diálogo de impressão, escolha “Tamanho real” ou “100%”. “Ajustar à página” e “Reduzir páginas grandes” encolhem a carta em 3 a 6%, e ela fica menor que a original no sleeve.',
      'A folha de teste do app tem uma régua de 100 mm. Meça com uma régua de verdade: se der 98 mm, ponha 102,0 em “Ajuste fino de escala” (passo 3). O app guarda esse ajuste para a próxima vez.',
      'Qualidade “Normal” já dá cartas legíveis; “Alta” gasta mais tinta e ajuda nas artes escuras.',
      'Jato de tinta borra se a carta for embaralhada úmida: espere uns 10 minutos antes de cortar. Laser não tem esse problema e resiste melhor ao manuseio sem sleeve.',
      'Pouca tinta? O verso “Ametista Traço (pouca tinta)” usa só linhas.',
    ],
  },
  {
    id: 'corte',
    h: 'Corte: estilete, refiladora ou tesoura',
    items: [
      'Estilete, régua de metal e base de corte dão o corte mais reto. Corte primeiro as linhas que atravessam a folha inteira, depois separe as cartas.',
      'Uma refiladora (guilhotina de papel) acelera muito quando são várias folhas. Alinhe a lâmina pelas marcas de corte, não pela borda da carta.',
      'Tesoura funciona para poucas cartas. Corte um pouco por fora da linha e acerte depois; corte por dentro não tem volta.',
      'Use 1 a 2 mm de sangria (passo 3): a arte passa da linha de corte, e um corte torto não deixa filete branco.',
      'Os cantos da carta original são arredondados. Um cortador de cantos de 3 mm deixa a proxy com o mesmo formato e evita que ela se destaque no deck.',
    ],
  },
  {
    id: 'sleeve',
    h: 'Sleeve com carta de fundo',
    items: [
      'Coloque a proxy de papel na frente de uma carta comum que você não usa (um terreno básico sobrando, por exemplo) dentro do mesmo sleeve. A carta de trás dá peso e rigidez, e a proxy embaralha como as outras.',
      'Use sleeves de verso opaco, todos iguais: assim o verso da proxy não aparece e ela não fica diferente das cartas do deck.',
      'O sleeve de tamanho padrão (cerca de 66×91 mm) cabe a carta de 63×88 mm com a proxy por cima. Com esse método, o verso no PDF é opcional: desligue “Incluir verso” e economize papel e tinta.',
      'Proxy é para testar deck e jogar com os amigos. Não venda, não troque e não use no lugar de cartas originais em eventos oficiais.',
    ],
  },
  {
    id: 'duplex',
    h: 'Frente e verso (duplex)',
    items: [
      'Verso só vale a pena se você vai jogar sem sleeve opaco. Cada folha de frente ganha uma folha de verso espelhada, que cai atrás das cartas.',
      'Padrão do app, “No final do PDF”: imprima só as páginas de frente, pegue a pilha, recoloque na bandeja virada e imprima as páginas de verso, na mesma ordem.',
      '“Intercalados” serve para impressora com frente e verso automático.',
      'Cada impressora vira a folha de um jeito. Antes do deck, baixe a folha de teste e siga “Frente e verso saindo errado? Acerte em 3 passos” no passo 5: em 3 respostas, o app escolhe a orientação certa.',
      'Mesmo acertado, sobra 1 a 2 mm de deslocamento entre frente e verso; é normal no papel puxado duas vezes. Sangria e um verso sem borda escondem a diferença.',
      'Em papel de 150 g/m² ou mais, a frente quase não transparece no verso.',
    ],
  },
]

const CHECK = ['Papel escolhido e testado em 1 folha', 'Impressão em “Tamanho real / 100%”', 'Régua de 100 mm medida na folha de teste', 'Sangria de 1–2 mm se for cortar à mão', 'Sleeve opaco + carta de fundo, ou verso acertado com a folha de teste']

export function PrintAtHome() {
  const en = uiLang() === 'en'
  return (
    <main className="privacy guide-page">
      <nav className="privacy-nav">
        <a href="/">{en ? '← Back to Proxy Print' : '← Voltar ao Proxy Print'}</a>
        {en && <span className="hint" lang="en">This guide is only in Portuguese.</span>}
        <span className="top-tools"><FullscreenButton /></span>
      </nav>
      <h1>Imprimir proxies em casa</h1>
      <p className="guide-lead">Papel, impressora, corte, sleeve e frente e verso: o que funciona para imprimir proxies de Magic numa impressora comum e jogar com elas.</p>
      <nav className="guide-toc" aria-label="Neste guia">
        <ol>{SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.h}</a></li>)}</ol>
      </nav>
      {SECTIONS.map((s) => (
        <section key={s.id} id={s.id}>
          <h2>{s.h}</h2>
          <ul>{s.items.map((p) => <li key={p}>{p}</li>)}</ul>
        </section>
      ))}
      <section id="checklist">
        <h2>Antes de imprimir o deck</h2>
        <ul className="guide-check">{CHECK.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>
      <p><a className="primary guide-cta" href="/">{uiLang() === 'en' ? 'Build the PDF of my cards' : 'Montar o PDF das minhas cartas'}</a></p>
    </main>
  )
}
