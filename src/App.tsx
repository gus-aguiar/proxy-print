import { useEffect, useMemo, useRef, useState } from 'react'
import { BACK_ART, BACK_ART_MM, backArtUrl, backThumbUrl, type BackChoice } from './lib/backs'
import { idbKV } from './lib/cache'
import { fetchImages } from './lib/images'
import { PAPERS, computeLayout, type FlipEdge, type Layout, type PaperId } from './lib/layout'
import { parseDeckList } from './lib/parse'
import { DISCLAIMER, planPages, type BackOrder, type CutLines, type PlannedPage } from './lib/plan'
import { LANGUAGES, ScryfallClient, listPrintings, resolveDeck, type Printing, type ResolvedCard } from './lib/scryfall'
import type { WorkerIn, WorkerOut } from './pdf.worker'

const SAMPLE = `1 Sol Ring
4 Lightning Bolt
2 Counterspell
1 Delver of Secrets`

const sf = new ScryfallClient({ cache: idbKV('api') })
const imgCache = idbKV('img')

interface Progress {
  label: string
  done: number
  total: number
}

async function toPngOrJpeg(file: File): Promise<{ bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' }> {
  if (file.type === 'image/png' || file.type === 'image/jpeg') return { bytes: new Uint8Array(await file.arrayBuffer()), mime: file.type }
  const bmp = await createImageBitmap(file)
  const c = document.createElement('canvas')
  c.width = bmp.width
  c.height = bmp.height
  c.getContext('2d')!.drawImage(bmp, 0, 0)
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'))
  return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: 'image/png' }
}

function runWorker(msg: WorkerIn, onProgress: (d: number, t: number) => void): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<WorkerOut>) => {
      const m = e.data
      if (m.type === 'progress') onProgress(m.done, m.total)
      else {
        w.terminate()
        if (m.type === 'done') resolve(m.pdf)
        else reject(new Error(m.message))
      }
    }
    w.onerror = (e) => {
      w.terminate()
      reject(new Error(e.message || 'Falha no gerador de PDF'))
    }
    w.postMessage(msg, msg.images.map((i) => i.bytes.buffer as ArrayBuffer))
  })
}

function ProgressBar({ p }: { p: Progress | null }) {
  if (!p) return null
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0
  return (
    <div className="progress" role="status" aria-live="polite">
      <div className="progress-label"><span>{p.label}</span><span>{p.total > 1 ? `${p.done}/${p.total}` : ''}</span></div>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

function PageView({ page, layout, faces, backUrl, big }: { page: PlannedPage; layout: Layout; faces: string[]; backUrl: string | null; big?: boolean }) {
  return (
    <div className={`page ${big ? 'big' : ''}`} style={{ aspectRatio: `${layout.pageW} / ${layout.pageH}` }}>
      {page.slots.map(({ slot, imageIndex }) => (
        <div key={slot.index + '-' + imageIndex} className="slot" style={{ left: `${(slot.x / layout.pageW) * 100}%`, top: `${(slot.y / layout.pageH) * 100}%`, width: `${(slot.w / layout.pageW) * 100}%`, height: `${(slot.h / layout.pageH) * 100}%` }}>
          {page.side === 'front' ? <img src={faces[imageIndex]} alt="" loading="lazy" /> : backUrl ? <img src={backUrl} alt="" loading="lazy" className="back" /> : null}
        </div>
      ))}
    </div>
  )
}

function PrintPicker({ card, lang, onPick, onClose }: { card: ResolvedCard; lang: string; onPick: (p: Printing) => void; onClose: () => void }) {
  const [prints, setPrints] = useState<Printing[] | null>(null)
  const [err, setErr] = useState('')
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
    listPrintings(card.printing.oracleId, lang, sf).then(setPrints, (e: Error) => setErr(e.message))
  }, [card, lang])
  return (
    <dialog ref={ref} className="picker" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="picker-head">
        <h3>{card.printing.printedName}</h3>
        <button className="icon" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      </div>
      {err && <p className="hint err">{err}</p>}
      {!prints && !err && <p className="hint">Carregando impressões…</p>}
      {prints && (
        <>
          <p className="hint">{prints.length} impressões. Toque para trocar.</p>
          <div className="prints">
            {prints.map((p) => (
              <button key={p.id} className={p.id === card.printing.id ? 'on' : ''} onClick={() => { onPick(p); ref.current?.close() }}>
                <img src={p.faces[0].normal} alt={`${p.printedName} — ${p.setName}`} loading="lazy" />
                <span>{p.set.toUpperCase()} #{p.collector} · {p.lang.toUpperCase()}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </dialog>
  )
}

export default function App() {
  const [text, setText] = useState('')
  const [lang, setLang] = useState('pt')
  const [paper, setPaper] = useState<PaperId>('a4')
  const [margin, setMargin] = useState(5)
  const [bleed, setBleed] = useState(0)
  const [gap, setGap] = useState(0)
  const [cutLines, setCutLines] = useState<CutLines>('marks')
  const [backMode, setBackMode] = useState<'none' | 'preset' | 'image'>('preset')
  const [presetId, setPresetId] = useState(BACK_ART[0].id)
  const [backFile, setBackFile] = useState<File | null>(null)
  const [flip, setFlip] = useState<FlipEdge>('long')
  const [backOrder, setBackOrder] = useState<BackOrder>('end')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [cards, setCards] = useState<ResolvedCard[]>([])
  const [notFound, setNotFound] = useState<string[]>([])
  const [resolvedFor, setResolvedFor] = useState('')
  const [picking, setPicking] = useState<number | null>(null)
  const [pageIdx, setPageIdx] = useState(0)
  const thumbsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    thumbsRef.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [pageIdx])

  const backPreview = useMemo(() => (backFile ? URL.createObjectURL(backFile) : null), [backFile])
  const entries = useMemo(() => parseDeckList(text), [text])
  const totalCards = entries.reduce((n, e) => n + e.qty, 0)
  const layout = useMemo(() => {
    try {
      return computeLayout({ paper, margin, bleed, gap })
    } catch (e) {
      return (e as Error).message
    }
  }, [paper, margin, bleed, gap])
  const stale = resolvedFor !== `${lang}|${text}`

  const faces = useMemo(() => cards.flatMap((c) => Array.from({ length: c.entry.qty }, () => c.printing.faces).flat()), [cards])
  const backChoiceKind: BackChoice['kind'] = backMode === 'none' ? 'none' : 'image'
  const pages = useMemo(
    () => (typeof layout === 'string' || !faces.length ? [] : planPages(faces.length, layout, { kind: backChoiceKind } as BackChoice, flip, backOrder)),
    [layout, faces.length, backChoiceKind, flip, backOrder],
  )
  const backUrl = backMode === 'preset' ? backArtUrl(presetId) : backMode === 'image' ? backPreview : null
  const previewFaces = useMemo(() => faces.map((f) => f.normal), [faces])

  async function search() {
    setError('')
    setBusy(true)
    const t0 = performance.now()
    try {
      setProgress({ label: 'Buscando cartas na Scryfall', done: 0, total: 1 })
      const r = await resolveDeck(entries, lang, sf, (d, t) => setProgress({ label: 'Buscando cartas na Scryfall', done: d, total: t }))
      setCards(r.cards)
      setNotFound(r.notFound)
      setResolvedFor(`${lang}|${text}`)
      setPageIdx(0)
      setStatus(`${r.cards.length} cartas encontradas em ${((performance.now() - t0) / 1000).toFixed(1)} s. Toque numa carta para trocar a arte.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  async function download() {
    setError('')
    setBusy(true)
    const t0 = performance.now()
    try {
      if (typeof layout === 'string') throw new Error(layout)
      if (backMode === 'image' && !backFile) throw new Error('Escolha a imagem do verso.')
      if (!faces.length) throw new Error('Nenhuma carta encontrada.')
      setProgress({ label: 'Baixando imagens em alta', done: 0, total: faces.length })
      const imgs = await fetchImages(faces.map((f) => f.large), { concurrency: 8, cache: imgCache, onProgress: (d, t) => setProgress({ label: 'Baixando imagens em alta', done: d, total: t }) })
      const back: BackChoice =
        backMode === 'none'
          ? { kind: 'none' }
          : backMode === 'preset'
            ? { kind: 'image', ...(await fetchImages([backArtUrl(presetId)])).get(backArtUrl(presetId))!, artMm: BACK_ART_MM }
            : { kind: 'image', ...(await toPngOrJpeg(backFile!)) }
      setProgress({ label: 'Montando o PDF', done: 0, total: pages.length })
      // cópias: os buffers vão para o worker (transfer) e o cache precisa dos originais
      const images = faces.map((f) => ({ ...imgs.get(f.large)!, bytes: imgs.get(f.large)!.bytes.slice() }))
      const pdf = await runWorker(
        { images, options: { paper, margin, bleed, gap, cutLines, back, flip, backOrder, bleedColor: [0.08, 0.08, 0.08] } },
        (d, t) => setProgress({ label: 'Montando o PDF', done: d, total: t }),
      )
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `proxies-${lang}-${paper}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      const sheets = pages.filter((p) => p.side === 'front').length
      setStatus(`PDF pronto em ${((performance.now() - t0) / 1000).toFixed(1)} s: ${faces.length} cartas, ${sheets} folha(s)${back.kind !== 'none' ? (backOrder === 'end' ? ' + versos no final' : ' intercaladas com versos') : ''}.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  const fallbacks = cards.filter((c) => c.fallback)
  const page = pages[Math.min(pageIdx, pages.length - 1)]

  return (
    <main>
      <header>
        <svg className="logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="4" width="22" height="30" rx="3" transform="rotate(-10 18 19)" fill="var(--accent-soft)" /><rect x="12" y="6" width="22" height="30" rx="3" fill="var(--accent)" /><path d="M23 13l1.6 4.4L29 19l-4.4 1.6L23 25l-1.6-4.4L17 19l4.4-1.6z" fill="var(--accent-ink)" /></svg>
        <h1>Proxy Print</h1>
        <p className="sub">Folhas de proxy em PDF, no seu idioma, com a arte que você escolher e verso alinhado.</p>
      </header>

      <section className="s-list">
        <h2><span>1</span> Lista do deck</h2>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} rows={8} aria-label="Lista do deck" />
        <p className="hint">
          Cole o texto do Moxfield (Exportar → Copiar texto), Arena ou uma carta por linha.{' '}
          {totalCards > 0 && <strong>{totalCards} cartas, {entries.length} nomes.</strong>}
          {!text && <button className="link" onClick={() => setText(SAMPLE)}>Usar exemplo</button>}
        </p>
      </section>

      <section className="s-lang">
        <h2><span>2</span> Idioma</h2>
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Idioma">
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <p className="hint">Sem impressão nesse idioma, a carta sai em inglês (avisamos quais).</p>
        <button className="secondary" disabled={busy || totalCards === 0} onClick={search}>{stale || !cards.length ? 'Buscar cartas' : 'Buscar de novo'}</button>
      </section>

      <section className="s-page">
        <h2><span>3</span> Página</h2>
        <div className="grid">
          <label>Papel
            <select value={paper} onChange={(e) => setPaper(e.target.value as PaperId)}>
              {Object.entries(PAPERS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </label>
          <label>Margem (mm)<input type="number" min={0} max={30} step={0.5} value={margin} onChange={(e) => setMargin(+e.target.value)} /></label>
          <label>Sangria (mm)<input type="number" min={0} max={3} step={0.5} value={bleed} onChange={(e) => setBleed(Math.min(3, +e.target.value))} /></label>
          <label>Espaço entre cartas (mm)<input type="number" min={0} max={10} step={0.5} value={gap} onChange={(e) => setGap(+e.target.value)} /></label>
          <label>Linhas de corte
            <select value={cutLines} onChange={(e) => setCutLines(e.target.value as CutLines)}>
              <option value="marks">Marcas nas bordas</option>
              <option value="lines">Linhas tracejadas</option>
              <option value="none">Nenhuma</option>
            </select>
          </label>
        </div>
        <p className={typeof layout === 'string' ? 'hint err' : 'hint'}>
          {typeof layout === 'string' ? layout : `${layout.cols}×${layout.rows} = ${layout.perPage} cartas por folha, 63×88 mm.`}
        </p>
      </section>

      {cards.length > 0 && (
        <section className="s-cards">
          <h2><span>4</span> Artes <small>{stale && '· lista ou idioma mudou, busque de novo'}</small></h2>
          <p className="hint">Toque numa carta para escolher outra impressão.</p>
          <div className="cards">
            {cards.map((c, i) => (
              <button key={i} className="card" onClick={() => setPicking(i)} aria-label={`Trocar arte de ${c.printing.printedName}`}>
                <img src={c.printing.faces[0]?.normal} alt="" loading="lazy" />
                {c.entry.qty > 1 && <b className="qty">×{c.entry.qty}</b>}
                {c.fallback && <b className="tag">EN</b>}
                <span>{c.printing.set.toUpperCase()}</span>
              </button>
            ))}
          </div>
          {(fallbacks.length > 0 || notFound.length > 0) && (
            <div className="report">
              {fallbacks.length > 0 && <p><strong>Em inglês</strong> (sem impressão no idioma): {fallbacks.map((c) => c.entry.name).join(', ')}</p>}
              {notFound.length > 0 && <p className="err"><strong>Não encontradas:</strong> {notFound.join(', ')}</p>}
            </div>
          )}
        </section>
      )}

      <section className="s-back">
        <h2><span>5</span> Verso</h2>
        <div className="backs" role="radiogroup" aria-label="Verso">
          <button role="radio" aria-checked={backMode === 'none'} className={backMode === 'none' ? 'on' : ''} onClick={() => setBackMode('none')}>
            <i className="sw none" /><span>Sem verso</span>
          </button>
          {BACK_ART.map((p) => (
            <button key={p.id} role="radio" aria-checked={backMode === 'preset' && presetId === p.id} className={backMode === 'preset' && presetId === p.id ? 'on' : ''} onClick={() => { setBackMode('preset'); setPresetId(p.id) }}>
              <img className="sw" src={backThumbUrl(p.id)} alt="" loading="lazy" width={120} height={163} />
              <span>{p.label}</span>
            </button>
          ))}
          <label className={`upload ${backMode === 'image' ? 'on' : ''}`}>
            <i className="sw img" style={backPreview ? { backgroundImage: `url(${backPreview})` } : undefined} />
            <span>{backFile ? backFile.name : 'Enviar imagem'}</span>
            <input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setBackFile(f); setBackMode('image') } }} />
          </label>
        </div>
        {backMode !== 'none' && (
          <div className="grid two">
            <label>Onde ficam os versos
              <select value={backOrder} onChange={(e) => setBackOrder(e.target.value as BackOrder)}>
                <option value="end">No final do PDF (padrão)</option>
                <option value="interleaved">Intercalados (duplex automático)</option>
              </select>
            </label>
            <label>Virar o papel pela
              <select value={flip} onChange={(e) => setFlip(e.target.value as FlipEdge)}>
                <option value="long">borda longa (padrão)</option>
                <option value="short">borda curta</option>
              </select>
            </label>
          </div>
        )}
        {backMode !== 'none' && (
          <p className="hint">
            {backOrder === 'end'
              ? 'Imprima as frentes, recoloque a pilha virada na bandeja e imprima as páginas de verso, na mesma ordem.'
              : 'Use frente e verso automático da impressora.'}{' '}
            Imprima em 100% (sem “ajustar à página”).
          </p>
        )}
      </section>

      {pages.length > 0 && typeof layout !== 'string' && page && (
        <section className="s-preview">
          <h2><span>6</span> Prévia <small>{pages.length} páginas</small></h2>
          <div className="preview-main">
            <button className="nav" disabled={pageIdx === 0} onClick={() => setPageIdx((i) => i - 1)} aria-label="Página anterior">‹</button>
            <PageView page={page} layout={layout} faces={previewFaces} backUrl={backUrl} big />
            <button className="nav" disabled={pageIdx >= pages.length - 1} onClick={() => setPageIdx((i) => i + 1)} aria-label="Próxima página">›</button>
          </div>
          <p className="hint center">Página {pageIdx + 1} de {pages.length} · {page.side === 'front' ? 'frente' : 'verso'} da folha {page.sheet}</p>
          <div className="thumbs" ref={thumbsRef} role="tablist" aria-label="Páginas">
            {pages.map((p, i) => (
              <button key={i} role="tab" aria-selected={i === pageIdx} className={i === pageIdx ? 'on' : ''} onClick={() => setPageIdx(i)}>
                <PageView page={p} layout={layout} faces={previewFaces} backUrl={backMode === 'preset' ? backThumbUrl(presetId) : backUrl} />
                <span>{p.side === 'front' ? 'F' : 'V'}{p.sheet}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="cta">
        <ProgressBar p={progress} />
        {cards.length === 0 || stale ? (
          <button className="primary" disabled={busy || totalCards === 0} onClick={search}>{busy ? 'Buscando…' : 'Buscar cartas'}</button>
        ) : (
          <button className="primary" disabled={busy} onClick={download}>{busy ? 'Gerando…' : 'Baixar PDF'}</button>
        )}
        {!progress && <p className="status" aria-live="polite">{status}</p>}
        {error && <p className="hint err" role="alert">{error}</p>}
      </div>

      {picking !== null && cards[picking] && (
        <PrintPicker
          card={cards[picking]}
          lang={lang}
          onClose={() => setPicking(null)}
          onPick={(p) => setCards((cs) => cs.map((c, i) => (i === picking ? { ...c, printing: p, fallback: p.lang !== lang } : c)))}
        />
      )}

      <footer>
        <p>{DISCLAIMER}</p>
        <p>Não afiliado à Wizards of the Coast nem à Scryfall. Dados e imagens da <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>; respostas ficam em cache no seu navegador.</p>
      </footer>
    </main>
  )
}
