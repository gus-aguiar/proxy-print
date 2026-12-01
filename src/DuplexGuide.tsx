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

export function DuplexGuide(props: {
  flip: FlipEdge
  setFlip: (f: FlipEdge) => void
  order: BackOrder
  ranges?: PageRanges
  includeInPdf: boolean
  setIncludeInPdf: (v: boolean) => void
  onTestSheet: () => void
  busy: boolean
}) {
  const { flip, setFlip, order, ranges, includeInPdf, setIncludeInPdf, onTestSheet, busy } = props
  return (
    <section className="s-guide" aria-labelledby="guide-h">
      <h2 id="guide-h"><span>?</span> Como virar a folha</h2>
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
      <ol className="steps">
        {guideSteps(flip, order, ranges).map((s, i) => <li key={i}>{s}</li>)}
      </ol>
      <button className="secondary" disabled={busy} onClick={onTestSheet}>Baixar folha de teste (2 páginas)</button>
      <label className="check">
        <input type="checkbox" checked={includeInPdf} onChange={(e) => setIncludeInPdf(e.target.checked)} />
        <span>Incluir este manual como 1ª página do PDF</span>
      </label>
    </section>
  )
}
