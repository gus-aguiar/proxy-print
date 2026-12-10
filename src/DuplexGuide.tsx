import { useEffect, useRef, useState } from 'react'
import { wizardResult, wizardSummary, type WizardResult } from './lib/wizard'
import { guideSteps, type PageRanges } from './lib/guideText'
import type { FlipEdge } from './lib/layout'
import type { BackOrder } from './lib/plan'
import { t } from './lib/i18n'

/** Folha F → V com o eixo da virada; ilustração própria. */
function FlipArt({ edge }: { edge: FlipEdge }) {
  const axis = edge === 'long' ? <line x1="23" y1="6" x2="23" y2="58" /> : <line x1="6" y1="32" x2="40" y2="32" />
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className="flip-art">
      <rect x="10" y="10" width="26" height="44" rx="2" className="sheet" />
      <text x="23" y="38" className="big">{t('F', 'F')}</text>
      <g className="axis">{axis}</g>
      {edge === 'long' ? <path d="M40 22 q20 -14 38 0" className="arrow" /> : <path d="M23 8 q30 -10 50 6" className="arrow" />}
      <path d={edge === 'long' ? 'M72 16 l6 6 l-8 2' : 'M66 8 l7 6 l-8 3'} className="arrow" />
      <rect x="84" y="10" width="26" height="44" rx="2" className="sheet" />
      <text x="97" y="38" className="big">{t('V', 'B')}</text>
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
  const back = t('verso', 'back')
  return (
    <svg viewBox="0 0 300 118" className="stack-art" role="img" aria-label={t('Diagrama da pilha: sem inverter, o verso de P2 cai atrás de P1; invertendo a ordem dos versos, cada verso cai atrás da sua frente.', 'Stack diagram: without reversing, the back of P2 lands behind P1; reversing the back order, each back lands behind its front.')}>
      <text x="50" y="12" className="t">{t('sai da impressora', 'out of the printer')}</text>
      {sheet(28, 20, 'P1')}{sheet(28, 36, 'P2')}{sheet(28, 52, 'P3')}
      <text x="50" y="82" className="t">{t('folha 1 em cima', 'sheet 1 on top')}</text>
      <path d="M84 50 h24 m-5 -4 l5 4 l-5 4" className="arrow" />
      <text x="160" y="12" className="t">{t('sem inverter', 'not reversed')}</text>
      {sheet(138, 20, `${back} P1`, true)}{sheet(138, 36, `${back} P2`, true)}{sheet(138, 52, `${back} P3`, true)}
      <text x="160" y="82" className="bad">{`P1 ✕ ${back} P3`}</text>
      <text x="252" y="12" className="t">{t('invertendo versos', 'backs reversed')}</text>
      {sheet(230, 20, `${back} P3`, true)}{sheet(230, 36, `${back} P2`, true)}{sheet(230, 52, `${back} P1`, true)}
      <text x="252" y="82" className="ok">{`P1 ✓ ${back} P1`}</text>
      <text x="150" y="104" className="t">{t('Teste: atrás da folha 1 tem que estar “verso da folha 1”.', 'Test: behind sheet 1 there must be “verso da folha 1” (back of sheet 1).')}</text>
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
      <text x="158" y="84" className="small c">{t('lápis', 'pencil')}</text>
      <path d="M124 40 l-18 0 m6 -5 l-6 5 l6 5" className="arrow" />
      <text x="196" y="30" className="small" textAnchor="start">{flip === 'long' ? t('topo', 'top') : t('base', 'bottom')}</text>
      <text x="196" y="42" className="small" textAnchor="start">{t('entra', 'goes in')}</text>
      <text x="196" y="54" className="small" textAnchor="start">{t('primeiro', 'first')}</text>
      <text x="196" y="74" className="small" textAnchor="start">{t('(no verso)', '(for backs)')}</text>
    </svg>
  )
}

function PortraitArt() {
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className="flip-art">
      <rect x="14" y="8" width="30" height="44" rx="2" className="sheet ok" />
      <text x="29" y="62" className="small">{t('retrato', 'portrait')}</text>
      <text x="29" y="36" className="big okc">✓</text>
      <rect x="64" y="16" width="44" height="30" rx="2" className="sheet no" />
      <text x="86" y="62" className="small">{t('paisagem', 'landscape')}</text>
      <text x="86" y="37" className="big noc">✕</text>
    </svg>
  )
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

/** Manual de frente e verso num modal: fecha no X, no Esc e tocando fora; foco preso; bottom-sheet no celular. */
/** Pilha saindo, virando e voltando para a bandeja (sem jargão: "vire como você faria"). */
function RefeedArt() {
  return (
    <svg viewBox="0 0 300 92" className="refeed-art" role="img" aria-label={t('Pegue as folhas que saíram, vire a pilha e coloque de volta na bandeja.', 'Take the printed sheets, turn the stack over and put it back in the tray.')}>
      <g>
        <rect x="14" y="20" width="44" height="58" rx="2" className="sheet" />
        <rect x="18" y="16" width="44" height="58" rx="2" className="sheet" />
        <text x="40" y="50" className="big">1</text>
        <text x="40" y="88" className="cap">{t('1. pegue as folhas', '1. take the sheets')}</text>
      </g>
      <path d="M72 46 h20 m-5 -4 l5 4 l-5 4" className="arrow" />
      <g>
        <rect x="112" y="16" width="44" height="58" rx="2" className="sheet back" />
        <path d="M134 10 q26 -10 34 20" className="arrow" />
        <path d="M163 26 l5 4 l2 -6" className="arrow" />
        <text x="134" y="88" className="cap">{t('2. vire a pilha', '2. turn the stack')}</text>
      </g>
      <path d="M176 46 h20 m-5 -4 l5 4 l-5 4" className="arrow" />
      <g>
        <rect x="206" y="40" width="80" height="34" rx="6" className="printer" />
        <rect x="222" y="22" width="44" height="22" rx="2" className="sheet back" />
        <rect x="218" y="48" width="56" height="5" rx="1.5" className="slot-in" />
        <text x="246" y="88" className="cap">{t('3. de volta na bandeja', '3. back in the tray')}</text>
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
        <h3 id="guide-h">{t('Acertar a frente e o verso', 'Line up fronts and backs')}</h3>
        <button className="icon" onClick={() => ref.current?.close()} aria-label={t('Fechar', 'Close')}>✕</button>
      </div>
      {step <= 3 && (
        <ol className="wiz-dots" aria-label={t(`Passo ${step} de 3`, `Step ${step} of 3`)}>
          {[1, 2, 3].map((n) => <li key={n} className={n === step ? 'on' : n < step ? 'done' : ''} aria-current={n === step ? 'step' : undefined}>{n}</li>)}
        </ol>
      )}

      {step === 1 && (
        <div className="wiz">
          <h4 className="wiz-title" tabIndex={-1}>{t('Passo 1 de 3: imprima a folha de teste', 'Step 1 of 3: print the test sheet')}</h4>
          <p>{t('São 4 páginas: 2 de frente e 2 de verso. Leva uns 3 minutos.', '4 pages: 2 fronts and 2 backs. Takes about 3 minutes.')}</p>
          <button className="primary" disabled={busy} onClick={() => { onTestSheet(true); setDownloaded(true) }}>{downloaded ? t('Baixar de novo', 'Download again') : t('Baixar folha de teste', 'Download test sheet')}</button>
          <div className="wiz-tip" role="note">
            <PortraitArt />
            <p>{t('Na tela de imprimir, escolha:', 'In the print dialog, choose:')}<br />• <strong>{t('Retrato', 'Portrait')}</strong> {t('(folha em pé)', '(upright sheet)')}<br />• <strong>{t('Tamanho real', 'Actual size')}</strong> {t('ou', 'or')} <strong>100%</strong><br />{t('Não use', 'Do not use')} <strong>{t('Ajustar à página', 'Fit to page')}</strong>.</p>
          </div>
          <p className="wiz-do">{auto ? t('Ligue “Frente e verso” na impressora e imprima tudo.', 'Turn on duplex on the printer and print everything.') : <>{t('Em “Páginas”, escreva', 'In “Pages”, type')} <strong>1-2</strong> {t('para imprimir só as frentes.', 'to print only the fronts.')}</>}</p>
          {!auto && <p className="hint">{t('No celular, “Páginas” costuma ficar em “Mais opções” ou “Intervalo de páginas”.', 'On a phone, “Pages” is usually under “More options” or “Page range”.')}</p>}
          <div className="wiz-nav"><span /><button className="secondary" onClick={() => setStep(auto ? 3 : 2)}>{t('Já imprimi →', 'I printed it →')}</button></div>
        </div>
      )}

      {step === 2 && (
        <div className="wiz">
          <h4 className="wiz-title" tabIndex={-1}>{t('Passo 2 de 3: vire a pilha e imprima o verso', 'Step 2 of 3: turn the stack and print the backs')}</h4>
          <RefeedArt />
          <ol className="wiz-list">
            <li>{t('Pegue as 2 folhas que saíram.', 'Take the 2 sheets that came out.')} <strong>{t('Não mude a ordem.', 'Keep them in order.')}</strong></li>
            <li>{t('Vire a pilha', 'Turn the stack over')} <strong>{t('como uma página de livro', 'like a book page')}</strong>{t(': o lado direito passa para a esquerda.', ': the right side goes to the left.')}</li>
            <li>{t('O lado', 'The')} <strong>{t('em branco', 'blank')}</strong> {t('tem que ficar onde a impressora imprime. Na dúvida, veja o desenho na bandeja da sua impressora, ou faça como na 1ª vez: o lado em branco no mesmo lugar onde estava a folha nova.', 'side must face where the printer prints. If unsure, check the icon on your printer tray, or do as the first time: blank side where the fresh sheet was.')}</li>
            <li>{t('Ponha de volta na bandeja', 'Put it back in the tray')} <strong>{t('em pé, como estava antes', 'upright, as before')}</strong>{t(', com a mesma borda entrando primeiro.', ', with the same edge going in first.')}</li>
            <li>{t('Em “Páginas”, escreva', 'In “Pages”, type')} <strong>3-4</strong> {t('e imprima.', 'and print.')}</li>
          </ol>
          <p className="wiz-key"><strong>{t('Guarde como você virou.', 'Remember how you turned it.')}</strong> {t('Daqui para frente, vire sempre desse mesmo jeito. O teste ajusta o resto.', 'From now on, always turn it the same way. The test sets the rest.')}</p>
          <div className="wiz-nav"><button className="link" onClick={() => setStep(1)}>{t('← Voltar', '← Back')}</button><button className="secondary" onClick={() => setStep(3)}>{t('Já imprimi o verso →', 'I printed the backs →')}</button></div>
        </div>
      )}

      {step === 3 && (
        <div className="wiz">
          <h4 className="wiz-title" tabIndex={-1}>{t('Passo 3 de 3: olhe contra a luz', 'Step 3 of 3: hold it against the light')}</h4>
          <p>{t('Pegue a', 'Take')} <strong>{t('folha 1', 'sheet 1')}</strong> {t('(escrito FOLHA 1 nas cartas). Com a frente virada para você, segure contra uma janela ou lâmpada.', '(FOLHA 1 is written on the cards). With the front facing you, hold it against a window or lamp.')}</p>
          <Choice legend={t('1. Que nome roxo aparece atrás da CARTA 1 (canto de cima, à esquerda)? Ele aparece espelhado, como num espelho.', '1. Which purple name shows behind CARTA 1 (top-left corner)? It appears mirrored.')} value={name} onPick={(v) => { setName(v); next(0) }} options={[...NAMES.map((n) => ({ v: n.id as FlipEdge | 'nothing', label: n.text.charAt(0) + n.text.slice(1).toLowerCase(), art: <NameTile text={n.text} /> })), { v: 'nothing' as const, label: t('Não aparece nome nenhum', 'No name shows up'), art: <NothingTile /> }]} />
          {nothing && (
            <div className="wiz-key" role="alert">
              <p><strong>{t('O verso saiu por cima da frente.', 'The back printed over the front.')}</strong> {t('Isso acontece quando o lado impresso fica onde a impressora imprime.', 'This happens when the printed side faces where the printer prints.')}</p>
              <p>{t('Pegue 2 folhas novas e repita: imprima as páginas 1-2, vire a pilha como página de livro e, desta vez, ponha', 'Take 2 fresh sheets and repeat: print pages 1-2, turn the stack like a book page and, this time, put')} <strong>{t('o lado impresso para o outro lado', 'the printed side the other way')}</strong>{t('. Depois imprima 3-4.', '. Then print 3-4.')}</p>
              <button className="secondary" onClick={() => { setName(null); setStep(2) }}>{t('Refazer o passo 2', 'Redo step 2')}</button>
            </div>
          )}
          <Choice legend={t('2. A seta roxa aponta para o mesmo lado da seta preta?', '2. Does the purple arrow point the same way as the black arrow?')} value={arrow} onPick={(v) => { setArrow(v); next(1) }} options={[{ v: true, label: t('Sim, mesmo lado', 'Yes, same way'), art: <ArrowsTile same /> }, { v: false, label: t('Não, ao contrário', 'No, opposite'), art: <ArrowsTile same={false} /> }]} />
          {!auto && <Choice legend={t('3. No meio das cartas, aparece “verso da folha 1”?', '3. In the middle of the cards, does “verso da folha 1” (back of sheet 1) show?')} value={pages} onPick={(v) => { setPages(v); next(2) }} options={[{ v: true, label: t('Sim', 'Yes'), art: <PagesTile match /> }, { v: false, label: t('Não, outra folha', 'No, another sheet'), art: <PagesTile match={false} /> }]} />}
          <div className="wiz-nav wiz-step3-nav"><button className="link" onClick={() => setStep(auto ? 1 : 2)}>← Voltar</button><button className="primary" disabled={!ready} onClick={finish}>{ready ? t('Configurar', 'Apply settings') : t('Responda as perguntas', 'Answer the questions')}</button></div>
        </div>
      )}

      {step === 4 && result && (
        <div className="wiz done">
          <h4 className="wiz-title" tabIndex={-1}>{t('Pronto! Sua impressora está configurada.', 'Done! Your printer is set up.')}</h4>
          <p>{t('Agora cada verso cai certinho atrás da sua frente.', 'Each back now lands right behind its front.')}</p>
          <div className="wiz-key">
            <RefeedArt />
            <p><strong>{t('Importante:', 'Important:')}</strong> {t('daqui para frente, vire a pilha', 'from now on, turn the stack')} <strong>{t('exatamente como virou no teste', 'exactly as in the test')}</strong> {t('(como página de livro, de volta em pé). Se virar diferente, o verso sai errado.', '(like a book page, back upright). Turn it differently and the backs come out wrong.')}</p>
          </div>
          <details className="wiz-tech"><summary>{t('O que mudou nas opções', 'What changed in the settings')}</summary><ul className="wiz-list">{wizardSummary(result).map((s) => <li key={s}>{s}</li>)}</ul></details>
          <p className="hint">{t('Ficou salvo neste navegador. Da próxima vez, é só imprimir.', 'Saved in this browser. Next time, just print.')}</p>
          <button className="primary" onClick={() => ref.current?.close()}>{t('Imprimir minhas cartas', 'Print my cards')}</button>
          <div className="wiz-nav"><button className="link" onClick={restart}>{t('Fazer o teste de novo', 'Run the test again')}</button><button className="link" disabled={busy} onClick={() => onTestSheet(false)}>{t('Conferir com nova folha', 'Check with a new sheet')}</button></div>
        </div>
      )}

      <details className="manual">
        <summary>{t('Ver manual completo', 'See full guide')}</summary>
        <div className="flips" role="radiogroup" aria-label={t('Virar o papel pela', 'Flip the paper on the')}>
          {(['long', 'short'] as const).map((e) => (
            <button key={e} role="radio" aria-checked={flip === e} className={flip === e ? 'on' : ''} onClick={() => setFlip(e)}>
              <FlipArt edge={e} />
              <strong>{e === 'long' ? t('Virar de lado', 'Flip sideways') : t('Virar para cima', 'Flip upward')}</strong>
              <small>{e === 'long' ? t('como página de livro (borda longa)', 'like a book page (flip on long edge)') : t('como bloco de notas (borda curta)', 'like a notepad (flip on short edge)')}</small>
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
    <div className="orients" role="radiogroup" aria-label={t('Orientação do verso', 'Back orientation')}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>
          <OrientArt orient={o.id} />
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}
