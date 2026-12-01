import { useMemo, useState } from 'react'
import { BACK_ART, BACK_ART_MM, backArtUrl, backThumbUrl, type BackChoice } from './lib/backs'
import { PAPERS, computeLayout, type FlipEdge, type PaperId } from './lib/layout'
import { parseDeckList } from './lib/parse'
import { DISCLAIMER, buildPdf, type CutLines, type ImageBytes } from './lib/pdf'
import { LANGUAGES, resolveDeck, type ResolvedCard } from './lib/scryfall'

const SAMPLE = `1 Sol Ring
4 Lightning Bolt
2 Counterspell
1 Delver of Secrets`

async function fetchImage(url: string): Promise<ImageBytes> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Imagem falhou (${res.status})`)
  const mime = res.headers.get('content-type')?.includes('png') ? 'image/png' : 'image/jpeg'
  return { bytes: new Uint8Array(await res.arrayBuffer()), mime }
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

async function pool<T, R>(items: T[], n: number, fn: (t: T, i: number) => Promise<R>, tick: () => void): Promise<R[]> {
  const out: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i], i)
        tick()
      }
    }),
  )
  return out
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
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [resolved, setResolved] = useState<ResolvedCard[]>([])
  const [notFound, setNotFound] = useState<string[]>([])

  const backPreview = useMemo(() => (backFile ? URL.createObjectURL(backFile) : null), [backFile])
  const entries = useMemo(() => parseDeckList(text), [text])
  const totalCards = entries.reduce((n, e) => n + e.qty, 0)
  const layoutInfo = useMemo(() => {
    try {
      return computeLayout({ paper, margin, bleed, gap })
    } catch (e) {
      return (e as Error).message
    }
  }, [paper, margin, bleed, gap])

  async function generate() {
    setError('')
    setBusy(true)
    try {
      if (typeof layoutInfo === 'string') throw new Error(layoutInfo)
      if (backMode === 'image' && !backFile) throw new Error('Escolha a imagem do verso.')
      setStatus('Buscando cartas na Scryfall…')
      const r = await resolveDeck(entries, lang, undefined, (d, t) => setStatus(`Buscando cartas na Scryfall… ${d}/${t}`))
      setResolved(r.cards)
      setNotFound(r.notFound)
      const faces = r.cards.flatMap((c) => Array.from({ length: c.entry.qty }, () => c.faces).flat())
      if (!faces.length) throw new Error('Nenhuma carta encontrada.')
      const unique = [...new Set(faces.map((f) => f.imageUrl))]
      let done = 0
      setStatus(`Baixando imagens… 0/${unique.length}`)
      const imgs = await pool(unique, 4, fetchImage, () => setStatus(`Baixando imagens… ${++done}/${unique.length}`))
      const byUrl = new Map(unique.map((u, i) => [u, imgs[i]]))
      const back: BackChoice =
        backMode === 'none'
          ? { kind: 'none' }
          : backMode === 'preset'
            ? { kind: 'image', ...(await fetchImage(backArtUrl(presetId))), artMm: BACK_ART_MM }
            : { kind: 'image', ...(await toPngOrJpeg(backFile!)) }
      setStatus('Montando o PDF…')
      const pdf = await buildPdf(faces.map((f) => byUrl.get(f.imageUrl)!), { paper, margin, bleed, gap, cutLines, back, flip, bleedColor: [0.08, 0.08, 0.08] })
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `proxies-${lang}-${paper}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      const sheets = Math.ceil(faces.length / (layoutInfo as Exclude<typeof layoutInfo, string>).perPage)
      setStatus(`Pronto: ${faces.length} cartas em ${sheets} folha(s)${back.kind !== 'none' ? ' com verso' : ''}.`)
    } catch (e) {
      setError((e as Error).message)
      setStatus('')
    } finally {
      setBusy(false)
    }
  }

  const fallbacks = resolved.filter((c) => c.fallback)

  return (
    <main>
      <header>
        <svg className="logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="7" y="4" width="22" height="30" rx="3" transform="rotate(-10 18 19)" fill="var(--accent-soft)" /><rect x="12" y="6" width="22" height="30" rx="3" fill="var(--accent)" /><path d="M23 13l1.6 4.4L29 19l-4.4 1.6L23 25l-1.6-4.4L17 19l4.4-1.6z" fill="var(--accent-ink)" /></svg>
        <h1>Proxy Print</h1>
        <p className="sub">Folhas de proxy em PDF, no seu idioma, com verso alinhado para frente e verso.</p>
      </header>

      <section>
        <h2><span>1</span> Lista do deck</h2>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={SAMPLE} rows={8} aria-label="Lista do deck" />
        <p className="hint">
          Cole o texto do Moxfield (Exportar → Copiar texto), Arena ou uma carta por linha.{' '}
          {totalCards > 0 && <strong>{totalCards} cartas, {entries.length} nomes.</strong>}
          {!text && <button className="link" onClick={() => setText(SAMPLE)}>Usar exemplo</button>}
        </p>
      </section>

      <section>
        <h2><span>2</span> Idioma</h2>
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Idioma">
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <p className="hint">Sem impressão nesse idioma, a carta sai em inglês (avisamos quais).</p>
      </section>

      <section>
        <h2><span>3</span> Página</h2>
        <div className="grid">
          <label>Papel
            <select value={paper} onChange={(e) => setPaper(e.target.value as PaperId)}>
              {Object.entries(PAPERS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </label>
          <label>Margem (mm)<input type="number" min={0} max={30} step={0.5} value={margin} onChange={(e) => setMargin(+e.target.value)} /></label>
          <label>Sangria (mm)<input type="number" min={0} max={3} step={0.5} value={bleed} onChange={(e) => setBleed(+e.target.value)} /></label>
          <label>Espaço entre cartas (mm)<input type="number" min={0} max={10} step={0.5} value={gap} onChange={(e) => setGap(+e.target.value)} /></label>
          <label>Linhas de corte
            <select value={cutLines} onChange={(e) => setCutLines(e.target.value as CutLines)}>
              <option value="marks">Marcas nas bordas</option>
              <option value="lines">Linhas tracejadas</option>
              <option value="none">Nenhuma</option>
            </select>
          </label>
        </div>
        <p className={typeof layoutInfo === 'string' ? 'hint err' : 'hint'}>
          {typeof layoutInfo === 'string' ? layoutInfo : `${layoutInfo.cols}×${layoutInfo.rows} = ${layoutInfo.perPage} cartas por folha, 63×88 mm.`}
        </p>
      </section>

      <section>
        <h2><span>4</span> Verso</h2>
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
          <label className="row">Impressão frente e verso virando pela
            <select value={flip} onChange={(e) => setFlip(e.target.value as FlipEdge)}>
              <option value="long">borda longa (padrão)</option>
              <option value="short">borda curta</option>
            </select>
          </label>
        )}
        {backMode === 'preset' && <p className="hint">Arte original em 300 dpi, com 3 mm de sangria própria. {BACK_ART.find((b) => b.id === presetId)?.ink}.</p>}
        {backMode !== 'none' && <p className="hint">Cada folha de frente ganha logo depois uma de verso, espelhada. Imprima em 100% (sem “ajustar à página”).</p>}
      </section>

      <div className="cta">
        <button className="primary" disabled={busy || totalCards === 0} onClick={generate}>
          {busy ? 'Gerando…' : 'Baixar PDF'}
        </button>
        <p className="status" aria-live="polite">{status}</p>
        {error && <p className="hint err" role="alert">{error}</p>}
      </div>

      {(fallbacks.length > 0 || notFound.length > 0) && (
        <section className="report">
          {fallbacks.length > 0 && <p><strong>Em inglês</strong> (sem impressão no idioma): {fallbacks.map((c) => c.entry.name).join(', ')}</p>}
          {notFound.length > 0 && <p className="err"><strong>Não encontradas:</strong> {notFound.join(', ')}</p>}
        </section>
      )}

      <footer>
        <p>{DISCLAIMER}</p>
        <p>Não afiliado à Wizards of the Coast nem à Scryfall. Dados e imagens da <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>; respostas ficam em cache por 24 h no seu navegador.</p>
      </footer>
    </main>
  )
}
