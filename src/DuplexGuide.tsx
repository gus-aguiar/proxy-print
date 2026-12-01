import { useEffect, useRef, useState } from 'react'
import { wizardResult, wizardSummary, type WizardResult } from './lib/wizard'
import { guideSteps, type PageRanges } from './lib/guideText'
import type { FlipEdge } from './lib/layout'
import type { BackOrder } from './lib/plan'

/** Folha F → V com o eixo da virada; ilustração própria. */
function FlipArt({ edge }: { edge: FlipEdge }) {
  const axis = edge === 'long' ? <line x1="23" y1="6" x2="23" y2="58" /> : <line x1="6" y1="32" x2="40" y2="32" />
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className="flip-art">
      <rect x="10" y="10" width="26" height="44" rx="2" className="sheet" />
      <text x="23" y="38" className="big">F</text>
      <g className="axis">{axis}</g>
      {edge === 'long' ? <path d="M40 22 q20 -14 38 0" className="arrow" /> : <path d="M23 8 q30 -10 50 6" className="arrow" />}
      <path d={edge === 'long' ? 'M72 16 l6 6 l-8 2' : 'M66 8 l7 6 l-8 3'} className="arrow" />
      <rect x="84" y="10" width="26" height="44" rx="2" className="sheet" />
      <text x="97" y="38" className="big">V</text>
      {/* marca do topo: some no long (fica em cima) e desce no short */}
      <rect x="10" y="10" width="26" height="4" className="top" />
      <rect x="84" y={edge === 'long' ? 10 : 50} width="26" height="4" className="top" />
    </svg>
  )
}

/** Pilha: impressora que imprime da última para a primeira entrega P1 por baixo; recolocada, o verso de P2 cai atrás de P1. */
export function StackArt() {
  const sheet = (x: number, y: number, label: string, v = false) => (
    <g key={label + x + y}>
      <rect x={x} y={y} width="44" height="14" rx="1.5" className={v ? 'pv' : 'p'} />
      <text x={x + 22} y={y + 10}>{label}</text>
    </g>
  )
  return (
    <svg viewBox="0 0 300 118" className="stack-art" role="img" aria-label="Diagrama da pilha: sem inverter, o verso de P2 cai atrás de P1; invertendo a ordem dos versos, cada verso cai atrás da sua frente.">
      <text x="50" y="12" className="t">sai da impressora</text>
      {sheet(28, 20, 'P1')}{sheet(28, 36, 'P2')}{sheet(28, 52, 'P3')}
      <text x="50" y="82" className="t">folha 1 em cima</text>
      <path d="M84 50 h24 m-5 -4 l5 4 l-5 4" className="arrow" />
      <text x="160" y="12" className="t">sem inverter</text>
      {sheet(138, 20, 'verso P1', true)}{sheet(138, 36, 'verso P2', true)}{sheet(138, 52, 'verso P3', true)}
      <text x="160" y="82" className="bad">P1 ✕ verso P3</text>
      <text x="252" y="12" className="t">invertendo versos</text>
      {sheet(230, 20, 'verso P3', true)}{sheet(230, 36, 'verso P2', true)}{sheet(230, 52, 'verso P1', true)}
      <text x="252" y="82" className="ok">P1 ✓ verso P1</text>
      <text x="150" y="104" className="t">Teste: atrás da folha 1 tem que estar “verso da folha 1”.</text>
    </svg>
  )
}

/** Bandeja: folha em retrato entrando na impressora, seta de lápis na face de cima. */
function TrayArt({ flip }: { flip: FlipEdge }) {
  return (
    <svg viewBox="0 0 240 96" aria-hidden="true" className="tray-art">
      <rect x="8" y="30" width="96" height="46" rx="8" className="printer" />
      <rect x="20" y="40" width="72" height="8" rx="2" className="slot-in" />
      <circle cx="90" cy="64" r="4" className="led" />
      <path d="M128 18 l60 0 l0 70 l-60 0 z" className="sheet" />
      <path d="M158 70 l0 -38 m-7 9 l7 -9 l7 9" className="pencil" />
      <text x="158" y="84" className="small c">lápis</text>
      <path d="M124 40 l-18 0 m6 -5 l-6 5 l6 5" className="arrow" />
      <text x="196" y="30" className="small" textAnchor="start">{flip === 'long' ? 'topo' : 'base'}</text>
      <text x="196" y="42" className="small" textAnchor="start">entra</text>
      <text x="196" y="54" className="small" textAnchor="start">primeiro</text>
      <text x="196" y="74" className="small" textAnchor="start">(no verso)</text>
    </svg>
  )
}

function PortraitArt() {
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className="flip-art">
      <rect x="14" y="8" width="30" height="44" rx="2" className="sheet ok" />
      <text x="29" y="62" className="small">retrato</text>
      <text x="29" y="36" className="big okc">✓</text>
      <rect x="64" y="16" width="44" height="30" rx="2" className="sheet no" />
      <text x="86" y="62" className="small">paisagem</text>
      <text x="86" y="37" className="big noc">✕</text>
    </svg>
  )
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/** Manual de frente e verso num modal: fecha no X, no Esc e tocando fora; foco preso; bottom-sheet no celular. */
/** Pilha saindo, virando e voltando para a bandeja (sem jargão: "vire como você faria"). */
function RefeedArt() {
  return (
    <svg viewBox="0 0 300 92" className="refeed-art" role="img" aria-label="Pegue as folhas que saíram, vire a pilha e coloque de volta na bandeja.">
      <g>
        <rect x="14" y="20" width="44" height="58" rx="2" className="sheet" />
        <rect x="18" y="16" width="44" height="58" rx="2" className="sheet" />
        <text x="40" y="50" className="big">1</text>
        <text x="40" y="88" className="cap">1. pegue as folhas</text>
      </g>
      <path d="M72 46 h20 m-5 -4 l5 4 l-5 4" className="arrow" />
      <g>
        <rect x="112" y="16" width="44" height="58" rx="2" className="sheet back" />
        <path d="M134 10 q26 -10 34 20" className="arrow" />
        <path d="M163 26 l5 4 l2 -6" className="arrow" />
        <text x="134" y="88" className="cap">2. vire a pilha</text>
      </g>
      <path d="M176 46 h20 m-5 -4 l5 4 l-5 4" className="arrow" />
      <g>
        <rect x="206" y="40" width="80" height="34" rx="6" className="printer" />
        <rect x="222" y="22" width="44" height="22" rx="2" className="sheet back" />
        <rect x="218" y="48" width="56" height="5" rx="1.5" className="slot-in" />
        <text x="246" y="88" className="cap">3. de volta na bandeja</text>
      </g>
    </svg>
  )
}

/** Miniatura de uma carta vista contra a luz, com o nome da opção como sai no papel. */
function NameTile({ text }: { text: string }) {
  return (
    <svg viewBox="0 0 64 80" aria-hidden="true" className="answer-art">
      <rect x="4" y="4" width="56" height="72" rx="3" className="card" />
      <text x="9" y="16" className="ghost">CARTA 1</text>
      {/* contra a luz o texto do verso aparece espelhado */}
      <g transform="translate(64 0) scale(-1 1)">
      {text.split(' ').length > 2 ? (
        <>
          <text x="32" y="40" className="name">{text.split(' ').slice(0, 1).join(' ')}</text>
          <text x="32" y="50" className="name">{text.split(' ').slice(1).join(' ')}</text>
        </>
      ) : (
        <text x="32" y="45" className="name">{text}</text>
      )}
      </g>
    </svg>
  )
}

function NothingTile() {
  return (
    <svg viewBox="0 0 64 80" aria-hidden="true" className="answer-art">
      <rect x="4" y="4" width="56" height="72" rx="3" className="card" />
      <text x="9" y="16" className="ghost">CARTA 1</text>
      <text x="32" y="48" className="pbig">?</text>
    </svg>
  )
}

function ArrowsTile({ same }: { same: boolean }) {
  return (
    <svg viewBox="0 0 64 80" aria-hidden="true" className="answer-art">
      <rect x="4" y="4" width="56" height="72" rx="3" className="card" />
      <path d="M22 60 V22 m-7 9 l7 -9 l7 9" className="black" />
      <path d={same ? 'M42 60 V22 m-7 9 l7 -9 l7 9' : 'M42 22 V60 m-7 -9 l7 9 l7 -9'} className="purple" />
    </svg>
  )
}

function PagesTile({ match }: { match: boolean }) {
  return (
    <svg viewBox="0 0 64 80" aria-hidden="true" className="answer-art">
      <rect x="4" y="4" width="56" height="72" rx="3" className="card" />
      <text x="32" y="26" className="pbig">FOLHA 1</text>
      <g transform="translate(64 0) scale(-1 1)">
        <text x="32" y="52" className="name">verso da</text>
        <text x="32" y="63" className="name">{match ? 'folha 1' : 'folha 2'}</text>
      </g>
    </svg>
  )
}

const NAMES: { id: FlipEdge; text: string }[] = [
  { id: 'none', text: 'SEM ESPELHAR' },
  { id: 'long', text: 'ESPELHAR BORDA LONGA' },
  { id: 'short', text: 'ESPELHAR BORDA CURTA' },
  { id: 'rot180', text: 'GIRAR 180°' },
]

function Choice<T>({ legend, value, options, onPick }: { legend: string; value: T | null; options: { v: T; label: string; art: React.ReactNode }[]; onPick: (v: T) => void }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div className={`answers n${options.length}`} role="radiogroup" aria-label={legend}>
        {options.map((o) => (
          <button key={String(o.v)} type="button" role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onPick(o.v)}>
            {o.art}
            <span>{o.label}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Modal: assistente de calibração em 3 passos + manual completo recolhido. */
export function DuplexGuide(props: {
  flip: FlipEdge
  setFlip: (f: FlipEdge) => void
  order: BackOrder
  ranges?: PageRanges
  onTestSheet: (neutral: boolean) => void
  busy: boolean
  onClose: () => void
  rotateArt?: boolean
  onApply: (r: WizardResult) => void
}) {
  const { flip, setFlip, order, ranges, onTestSheet, busy, onClose, rotateArt, onApply } = props
  const ref = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(1)
  const [name, setName] = useState<FlipEdge | 'nothing' | null>(null)
  const [arrow, setArrow] = useState<boolean | null>(null)
  const [pages, setPages] = useState<boolean | null>(order === 'interleaved' ? true : null)
  const [result, setResult] = useState<WizardResult | null>(null)
  const [downloaded, setDownloaded] = useState(false)
  useEffect(() => {
    const d = ref.current
    const opener = document.activeElement as HTMLElement | null
    d?.showModal()
    d?.querySelector<HTMLElement>('.icon')?.focus()
    return () => opener?.focus?.()
  }, [])
  // a cada passo, o foco vai para o título do passo (leitor de tela anuncia)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('.wiz-title')?.focus()
  }, [step])
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return
    const els = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
    const first = els[0]
    const last = els[els.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  const auto = order === 'interleaved'
  const nothing = name === 'nothing'
  const ready = name !== null && !nothing && arrow !== null && pages !== null
  const finish = () => {
    const r = wizardResult({ name: name as FlipEdge, arrowSameSide: arrow!, pagesMatch: pages! })
    onApply(r)
    setResult(r)
    setStep(4)
  }
  /** Depois de responder, rola até a próxima pergunta (ou o botão), sem caçar na tela pequena. */
  const next = (i: number) =>
    requestAnimationFrame(() => {
      const qs = ref.current?.querySelectorAll<HTMLElement>('.choice')
      const target = qs?.[i + 1] ?? ref.current?.querySelector<HTMLElement>('.wiz-step3-nav')
      target?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    })
  const restart = () => { setStep(1); setName(null); setArrow(null); setPages(auto ? true : null); setResult(null); setDownloaded(false) }
  return (
    <dialog ref={ref} className="picker guide-modal" aria-labelledby="guide-h" onClose={onClose} onKeyDown={trap} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="picker-head">
        <h3 id="guide-h">Acertar a frente e o verso</h3>
        <button className="icon" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </div>
      {step <= 3 && (
        <ol className="wiz-dots" aria-label={`Passo ${step} de 3`}>
          {[1, 2, 3].map((n) => <li key={n} className={n === step ? 'on' : n < step ? 'done' : ''} aria-current={n === step ? 'step' : undefined}>{n}</li>)}
        </ol>
      )}

      {step === 1 && (
        <div className="wiz">
          <h4 className="wiz-title" tabIndex={-1}>Passo 1 de 3: imprima a folha de teste</h4>
          <p>São 4 páginas: 2 de frente e 2 de verso. Leva uns 3 minutos.</p>
          <button className="primary" disabled={busy} onClick={() => { onTestSheet(true); setDownloaded(true) }}>{downloaded ? 'Baixar de novo' : 'Baixar folha de teste'}</button>
          <div className="wiz-tip" role="note">
            <PortraitArt />
            <p>Na tela de imprimir, escolha:<br />• <strong>Retrato</strong> (folha em pé)<br />• <strong>Tamanho real</strong> ou <strong>100%</strong><br />Não use <strong>Ajustar à página</strong>.</p>
          </div>
          <p className="wiz-do">{auto ? 'Ligue “Frente e verso” na impressora e imprima tudo.' : <>Em “Páginas”, escreva <strong>1-2</strong> para imprimir só as frentes.</>}</p>
          {!auto && <p className="hint">No celular, “Páginas” costuma ficar em “Mais opções” ou “Intervalo de páginas”.</p>}
          <div className="wiz-nav"><span /><button className="secondary" onClick={() => setStep(auto ? 3 : 2)}>Já imprimi →</button></div>
        </div>
      )}

      {step === 2 && (
        <div className="wiz">
          <h4 className="wiz-title" tabIndex={-1}>Passo 2 de 3: vire a pilha e imprima o verso</h4>
          <RefeedArt />
          <ol className="wiz-list">
            <li>Pegue as 2 folhas que saíram. <strong>Não mude a ordem.</strong></li>
            <li>Vire a pilha <strong>como uma página de livro</strong>: o lado direito passa para a esquerda.</li>
            <li>O lado <strong>em branco</strong> tem que ficar onde a impressora imprime. Na dúvida, veja o desenho na bandeja da sua impressora, ou faça como na 1ª vez: o lado em branco no mesmo lugar onde estava a folha nova.</li>
            <li>Ponha de volta na bandeja <strong>em pé, como estava antes</strong>, com a mesma borda entrando primeiro.</li>
            <li>Em “Páginas”, escreva <strong>3-4</strong> e imprima.</li>
          </ol>
          <p className="wiz-key"><strong>Guarde como você virou.</strong> Daqui para frente, vire sempre desse mesmo jeito. O teste ajusta o resto.</p>
          <div className="wiz-nav"><button className="link" onClick={() => setStep(1)}>← Voltar</button><button className="secondary" onClick={() => setStep(3)}>Já imprimi o verso →</button></div>
        </div>
      )}

      {step === 3 && (
        <div className="wiz">
          <h4 className="wiz-title" tabIndex={-1}>Passo 3 de 3: olhe contra a luz</h4>
          <p>Pegue a <strong>folha 1</strong> (escrito FOLHA 1 nas cartas). Com a frente virada para você, segure contra uma janela ou lâmpada.</p>
          <Choice legend="1. Que nome roxo aparece atrás da CARTA 1 (canto de cima, à esquerda)? Ele aparece espelhado, como num espelho." value={name} onPick={(v) => { setName(v); next(0) }} options={[...NAMES.map((n) => ({ v: n.id as FlipEdge | 'nothing', label: n.text.charAt(0) + n.text.slice(1).toLowerCase(), art: <NameTile text={n.text} /> })), { v: 'nothing' as const, label: 'Não aparece nome nenhum', art: <NothingTile /> }]} />
          {nothing && (
            <div className="wiz-key" role="alert">
              <p><strong>O verso saiu por cima da frente.</strong> Isso acontece quando o lado impresso fica onde a impressora imprime.</p>
              <p>Pegue 2 folhas novas e repita: imprima as páginas 1-2, vire a pilha como página de livro e, desta vez, ponha <strong>o lado impresso para o outro lado</strong>. Depois imprima 3-4.</p>
              <button className="secondary" onClick={() => { setName(null); setStep(2) }}>Refazer o passo 2</button>
            </div>
          )}
          <Choice legend="2. A seta roxa aponta para o mesmo lado da seta preta?" value={arrow} onPick={(v) => { setArrow(v); next(1) }} options={[{ v: true, label: 'Sim, mesmo lado', art: <ArrowsTile same /> }, { v: false, label: 'Não, ao contrário', art: <ArrowsTile same={false} /> }]} />
          {!auto && <Choice legend="3. No meio das cartas, aparece “verso da folha 1”?" value={pages} onPick={(v) => { setPages(v); next(2) }} options={[{ v: true, label: 'Sim', art: <PagesTile match /> }, { v: false, label: 'Não, outra folha', art: <PagesTile match={false} /> }]} />}
          <div className="wiz-nav wiz-step3-nav"><button className="link" onClick={() => setStep(auto ? 1 : 2)}>← Voltar</button><button className="primary" disabled={!ready} onClick={finish}>{ready ? 'Configurar' : 'Responda as perguntas'}</button></div>
        </div>
      )}

      {step === 4 && result && (
        <div className="wiz done">
          <h4 className="wiz-title" tabIndex={-1}>Pronto! Sua impressora está configurada.</h4>
          <p>Agora cada verso cai certinho atrás da sua frente.</p>
          <div className="wiz-key">
            <RefeedArt />
            <p><strong>Importante:</strong> daqui para frente, vire a pilha <strong>exatamente como virou no teste</strong> (como página de livro, de volta em pé). Se virar diferente, o verso sai errado.</p>
          </div>
          <details className="wiz-tech"><summary>O que mudou nas opções</summary><ul className="wiz-list">{wizardSummary(result).map((t) => <li key={t}>{t}</li>)}</ul></details>
          <p className="hint">Ficou salvo neste navegador. Da próxima vez, é só imprimir.</p>
          <button className="primary" onClick={() => ref.current?.close()}>Imprimir minhas cartas</button>
          <div className="wiz-nav"><button className="link" onClick={restart}>Fazer o teste de novo</button><button className="link" disabled={busy} onClick={() => onTestSheet(false)}>Conferir com nova folha</button></div>
        </div>
      )}

      <details className="manual">
        <summary>Ver manual completo</summary>
        <div className="flips" role="radiogroup" aria-label="Virar o papel pela">
          {(['long', 'short'] as const).map((e) => (
            <button key={e} role="radio" aria-checked={flip === e} className={flip === e ? 'on' : ''} onClick={() => setFlip(e)}>
              <FlipArt edge={e} />
              <strong>{e === 'long' ? 'Virar de lado' : 'Virar para cima'}</strong>
              <small>{e === 'long' ? 'como página de livro (borda longa)' : 'como bloco de notas (borda curta)'}</small>
            </button>
          ))}
        </div>
        <div className="guide-pics">
          <PortraitArt />
          {order === 'end' && <TrayArt flip={flip} />}
        </div>
        {order === 'end' && <StackArt />}
        <ol className="steps">
          {guideSteps(flip, order, ranges, rotateArt).map((t, i) => <li key={i}>{t}</li>)}
        </ol>
      </details>
    </dialog>
  )
}

/** Prévia da página de verso: onde cai o verso da carta 1 (destacado) e para onde a arte aponta. */
function OrientArt({ orient }: { orient: FlipEdge }) {
  const col = orient === 'long' || orient === 'rot180' ? 2 : 0
  const row = orient === 'short' || orient === 'rot180' ? 2 : 0
  const cells = []
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) cells.push(<rect key={`${r}${c}`} x={6 + c * 14} y={4 + r * 19} width={12} height={17} rx="1.5" className={r === row && c === col ? 'hit' : 'cell'} />)
  const cx = 12 + col * 14
  const cy = 12.5 + row * 19
  return (
    <svg viewBox="0 0 54 64" aria-hidden="true" className="orient-art">
      <rect x="2" y="1" width="50" height="62" rx="2" className="sheet" />
      {cells}
      <text x={cx} y={cy + 4} className="n" transform={orient === 'rot180' ? `rotate(180 ${cx} ${cy})` : undefined}>1↑</text>
    </svg>
  )
}

export function OrientPicker({ value, onChange, options }: { value: FlipEdge; onChange: (f: FlipEdge) => void; options: { id: FlipEdge; label: string }[] }) {
  return (
    <div className="orients" role="radiogroup" aria-label="Orientação do verso">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          <OrientArt orient={o.id} />
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}
