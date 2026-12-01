import { useEffect, useRef } from 'react'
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
      <text x="50" y="82" className="t">P1 fica em cima</text>
      <path d="M84 50 h24 m-5 -4 l5 4 l-5 4" className="arrow" />
      <text x="160" y="12" className="t">sem inverter</text>
      {sheet(138, 20, 'verso P1', true)}{sheet(138, 36, 'verso P2', true)}{sheet(138, 52, 'verso P3', true)}
      <text x="160" y="82" className="bad">P1 ✕ verso P3</text>
      <text x="252" y="12" className="t">invertendo versos</text>
      {sheet(230, 20, 'verso P3', true)}{sheet(230, 36, 'verso P2', true)}{sheet(230, 52, 'verso P1', true)}
      <text x="252" y="82" className="ok">P1 ✓ verso P1</text>
      <text x="150" y="104" className="t">Teste: atrás de P1 tem que estar “verso de P1”.</text>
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
export function DuplexGuide(props: {
  flip: FlipEdge
  setFlip: (f: FlipEdge) => void
  order: BackOrder
  ranges?: PageRanges
  onTestSheet: () => void
  busy: boolean
  onClose: () => void
  rotateArt?: boolean
}) {
  const { flip, setFlip, order, ranges, onTestSheet, busy, onClose, rotateArt } = props
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    const opener = document.activeElement as HTMLElement | null
    d?.showModal()
    d?.querySelector<HTMLElement>('.icon')?.focus()
    return () => opener?.focus?.()
  }, [])
  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !ref.current) return
    const els = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const first = els[0]
    const last = els[els.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  return (
    <dialog ref={ref} className="picker guide-modal" aria-labelledby="guide-h" onClose={onClose} onKeyDown={trap} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="picker-head">
        <h3 id="guide-h">Como imprimir frente e verso</h3>
        <button className="icon" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </div>
      <div className="flips" role="radiogroup" aria-label="Virar o papel pela">
        {(['long', 'short'] as const).map((e) => (
          <button key={e} role="radio" aria-checked={flip === e} className={flip === e ? 'on' : ''} onClick={() => setFlip(e)}>
            <FlipArt edge={e} />
            <strong>{e === 'long' ? 'Borda longa' : 'Borda curta'}</strong>
            <small>{e === 'long' ? 'vira de lado, como livro' : 'vira para cima, como bloco'}</small>
          </button>
        ))}
      </div>
      <div className="guide-pics">
        <PortraitArt />
        {order === 'end' && <TrayArt flip={flip} />}
      </div>
      {order === 'end' && <StackArt />}
      <ol className="steps">
        {guideSteps(flip, order, ranges, rotateArt).map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <button className="secondary" disabled={busy} onClick={onTestSheet}>Baixar folha de teste (2 páginas)</button>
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
