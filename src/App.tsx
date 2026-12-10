import { useEffect, useMemo, useRef, useState } from 'react'
import { BACK_ART, BACK_ART_MM, backArtUrl, backThumbUrl, type BackChoice } from './lib/backs'
import { idbKV } from './lib/cache'
import { fetchImages } from './lib/images'
import { BACK_ORIENTS, LIMITS, PAPERS, clampMm, computeLayout, type FlipEdge, type Layout, type PaperId } from './lib/layout'
import { fmtSeconds, friendlyError } from './lib/errors'
import { parseDeckList } from './lib/parse'
import { planPages, type BackOrder, type CutLines, type PlannedPage, type PrintItem } from './lib/plan'
import { LANGUAGES, ScryfallClient, listPrintings, resolveDeck, resolveExtras, type Printing, type ResolvedCard } from './lib/scryfall'
import { Lightbox } from './Zoom'
import { useHoverZoom } from './useHoverZoom'
import type { ZoomItem } from './lib/zoom'
import { DuplexGuide, OrientPicker } from './DuplexGuide'
import { pageRanges, printSteps } from './lib/guideText'
import { loadPicks, loadSession, savePicks, saveSession } from './lib/session'
import { addBack, idbBackStore, listBacks, removeBack, type MyBack } from './lib/myBacks'
import { WIZARD_SHEET } from './lib/wizard'
import { SAMPLE_SET, sampleDeck } from './lib/sample'
import { Hero } from './Hero'
import { HowItWorks } from './HowItWorks'
import { DEFAULT_PREFS, clearPrefs, isDefault, loadPrefs, savePrefs, type PrintPrefs } from './lib/prefs'
import type { WorkerIn, WorkerOut } from './pdf.worker'

const SAMPLE = `1 Sol Ring
4 Lightning Bolt
2 Counterspell
1 Delver of Secrets`

/** escolha de arte vale para o mesmo nome E a mesma edição escrita na lista */
const pickKey = (lang: string, e: { name: string; set?: string; collector?: string }) => `${lang}|${e.name.toLowerCase()}|${e.set ?? ''}|${e.collector ?? ''}`

const sf = new ScryfallClient({ cache: idbKV('api') })
const imgCache = idbKV('img')

interface Progress {
  label: string
  done: number
  total: number
}

const backStore = idbBackStore()
const CHOICE_KEY = 'proxy-print:back-choice:v1'
type BackPick = { kind: 'preset' | 'mine'; id: string }
function loadChoice(): BackPick | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHOICE_KEY) ?? 'null') as BackPick | null
    return v && (v.kind === 'preset' || v.kind === 'mine') && typeof v.id === 'string' ? v : null
  } catch {
    return null
  }
}
function saveChoice(v: BackPick) {
  try {
    localStorage.setItem(CHOICE_KEY, JSON.stringify(v))
  } catch {
    /* sem storage: só não lembra */
  }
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

type ZoomProps = { items: ZoomItem[]; open: (i: number) => void; enter: (it: ZoomItem, el: HTMLElement) => void; leave: () => void }

function PageView({ page, layout, faces, backUrl, bleed, big, zoom }: { page: PlannedPage; layout: Layout; faces: string[]; backUrl: string | null; bleed: number; big?: boolean; zoom?: ZoomProps }) {
  const pct = (v: number, of: number) => `${(v / of) * 100}%`
  return (
    <div className={`page ${big ? 'big' : ''}`} style={{ aspectRatio: `${layout.pageW} / ${layout.pageH}` }}>
      {page.slots.map(({ slot, imageIndex, genericBack, rotate }, k) => {
        const src = genericBack ? backUrl : faces[imageIndex]
        // mesma regra do PDF: caixa = carta + sangria; arte da carta ampliada por trás, carta no corte por cima
        return (
          <div
            key={slot.index + '-' + imageIndex}
            className={zoom ? 'slot zoomable' : 'slot'}
            {...(zoom && zoom.items[k] && {
              role: 'button',
              tabIndex: 0,
              'aria-label': `Ampliar ${zoom.items[k].label}`,
              onClick: () => { zoom.leave(); zoom.open(k) },
              onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoom.leave(); zoom.open(k) } },
              onPointerEnter: (e: React.PointerEvent<HTMLDivElement>) => zoom.enter(zoom.items[k], e.currentTarget),
              onPointerLeave: zoom.leave,
            })}
            style={{ left: pct(slot.x - bleed, layout.pageW), top: pct(slot.y - bleed, layout.pageH), width: pct(slot.w + 2 * bleed, layout.pageW), height: pct(slot.h + 2 * bleed, layout.pageH), transform: rotate ? 'rotate(180deg)' : undefined }}>
            {src && (genericBack ? (
              <img src={src} alt="" loading="lazy" className="back" />
            ) : (
              <>
                {bleed > 0 && <img src={src} alt="" loading="lazy" className="bleed" />}
                <img src={src} alt="" loading="lazy" className="trim" style={{ left: pct(bleed, slot.w + 2 * bleed), top: pct(bleed, slot.h + 2 * bleed), width: pct(slot.w, slot.w + 2 * bleed), height: pct(slot.h, slot.h + 2 * bleed) }} />
              </>
            ))}
          </div>
        )
      })}
    </div>
  )
}

function PrintPicker({ card, lang, onPick, onClose }: { card: ResolvedCard; lang: string; onPick: (p: Printing) => void; onClose: () => void }) {
  const [prints, setPrints] = useState<Printing[] | null>(null)
  const [err, setErr] = useState('')
  const [shown, setShown] = useState(24)
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
    listPrintings(card.printing.oracleId, lang, sf).then(setPrints, (e) => setErr(friendlyError(e)))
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
            {prints.slice(0, shown).map((p) => (
              <button key={p.id} className={p.id === card.printing.id ? 'on' : ''} onClick={() => { onPick(p); ref.current?.close() }}>
                <img src={p.faces[0].normal} alt={`${p.printedName} — ${p.setName}`} loading="lazy" />
                {p.faces.length > 1 && <img className="face2" src={p.faces[1].normal} alt="" loading="lazy" />}
                <span>{p.set.toUpperCase()} #{p.collector} · {p.lang.toUpperCase()}</span>
              </button>
            ))}
          </div>
          {prints.length > shown && <button className="secondary" onClick={() => setShown((n) => n + 48)}>Mostrar mais ({prints.length - shown})</button>}
        </>
      )}
    </dialog>
  )
}

export default function App() {
  // lista e opções da última visita (só neste navegador)
  const [session] = useState(() => loadSession(LANGUAGES.map((l) => l.code)))
  const [text, setText] = useState(session.text)
  const [restored, setRestored] = useState(session.text.trim() !== '')
  /** lista apagada pelo "Limpar lista", para desfazer */
  const [undoText, setUndoText] = useState('')
  const [lang, setLang] = useState(session.lang)
  const [initial] = useState(() => loadPrefs())
  const [paper, setPaper] = useState<PaperId>(initial.prefs.paper)
  const [margin, setMargin] = useState<number>(session.margin)
  const [bleed, setBleed] = useState<number>(session.bleed)
  const [gap, setGap] = useState<number>(session.gap)
  const [fields, setFields] = useState({ margin: String(session.margin), bleed: String(session.bleed), gap: String(session.gap) })
  /** artes escolhidas pelo usuário, por idioma + nome, sobrevivem a uma nova busca */
  const picks = useRef<Map<string, Printing>>(null!)
  picks.current ??= loadPicks()
  const [cutLines, setCutLines] = useState<CutLines>(session.cutLines)
  const [withBack, setWithBack] = useState(session.withBack)
  const [backPick, setBackMode] = useState<'preset' | 'image'>('preset')
  const backMode: 'none' | 'preset' | 'image' = withBack ? backPick : 'none'
  const [guideOpen, setGuideOpen] = useState(false)
  const [presetId, setPresetId] = useState(() => {
    const c = loadChoice()
    return c?.kind === 'preset' && BACK_ART.some((b) => b.id === c.id) ? c.id : BACK_ART[0].id
  })
  const [backFile, setBackFile] = useState<File | null>(null)
  // versos enviados e guardados neste navegador
  const [mine, setMine] = useState<MyBack[]>([])
  const [mineId, setMineId] = useState<string | null>(null)
  const [mineMsg, setMineMsg] = useState('')
  const mineUrls = useMemo(() => new Map(mine.map((b) => [b.id, URL.createObjectURL(new Blob([b.bytes as BlobPart], { type: b.mime }))])), [mine])
  useEffect(() => () => mineUrls.forEach((u) => URL.revokeObjectURL(u)), [mineUrls])
  const backTouched = useRef(false)
  function pickMine(b: MyBack) {
    setBackFile(new File([b.bytes as BlobPart], `${b.name}.${b.mime === 'image/png' ? 'png' : 'jpg'}`, { type: b.mime }))
    setMineId(b.id)
    setBackMode('image')
    saveChoice({ kind: 'mine', id: b.id })
  }
  useEffect(() => {
    let live = true
    listBacks(backStore).then((list) => {
      if (!live) return
      setMine(list)
      const c = loadChoice()
      const b = c?.kind === 'mine' ? list.find((x) => x.id === c.id) : undefined
      // não sobrescreve um verso que a pessoa escolheu enquanto o IndexedDB carregava
      if (b && !backTouched.current) pickMine(b)
    })
    return () => { live = false }
  }, [])
  async function uploadBack(f: File) {
    setMineMsg('')
    try {
      const img = await toPngOrJpeg(f)
      try {
        const b = await addBack(backStore, { ...img, name: f.name })
        setMine(await listBacks(backStore))
        pickMine(b)
        setMineMsg((await backStore.persistent()) ? 'Verso guardado neste navegador.' : 'Verso em uso, mas este navegador não deixa guardar (modo privado?).')
      } catch (e) {
        // sem espaço ou no limite: usa a imagem mesmo assim, só não guarda
        setBackFile(f)
        setMineId(null)
        setBackMode('image')
        setMineMsg(`${(e as Error).message} A imagem será usada só agora.`)
      }
    } catch {
      setMineMsg('Não consegui abrir essa imagem. Use PNG ou JPEG.')
    }
  }
  async function deleteMine(b: MyBack) {
    await removeBack(backStore, b.id).catch(() => {})
    setMine(await listBacks(backStore))
    if (mineId === b.id) {
      setMineId(null)
      setBackFile(null)
      setBackMode('preset')
      saveChoice({ kind: 'preset', id: presetId })
    }
    setMineMsg(`“${b.name}” apagado.`)
  }
  const [flip, setFlip] = useState<FlipEdge>(initial.prefs.flip)
  const [rotateArt, setRotateArt] = useState(initial.prefs.rotateArt)
  const [scale, setScale] = useState<number>(initial.prefs.scale)
  const [scaleField, setScaleField] = useState(String(initial.prefs.scale).replace('.', ','))
  const [backOrder, setBackOrder] = useState<BackOrder>(initial.prefs.backOrder)
  const [reverseFronts, setReverseFronts] = useState(initial.prefs.reverseFronts)
  const [reverseBacks, setReverseBacks] = useState(initial.prefs.reverseBacks)
  // opções desta impressora ficam salvas no navegador
  const prefs: PrintPrefs = { paper, flip, rotateArt, backOrder, reverseFronts, reverseBacks, scale }
  // salvo = diferente do padrão (o padrão não é gravado)
  const prefsSaved = !isDefault(prefs)
  useEffect(() => {
    savePrefs({ paper, flip, rotateArt, backOrder, reverseFronts, reverseBacks, scale })
  }, [paper, flip, rotateArt, backOrder, reverseFronts, reverseBacks, scale])
  function resetPrefs() {
    clearPrefs()
    const d: PrintPrefs = DEFAULT_PREFS
    setPaper(d.paper); setFlip(d.flip); setRotateArt(d.rotateArt); setBackOrder(d.backOrder)
    setReverseFronts(d.reverseFronts); setReverseBacks(d.reverseBacks); setScale(d.scale); setScaleField(String(d.scale))
  }
  const [guidePage, setGuidePage] = useState(session.guidePage)
  useEffect(() => {
    saveSession({ text, lang, margin, bleed, gap, cutLines, withBack, guidePage })
  }, [text, lang, margin, bleed, gap, cutLines, withBack, guidePage])
  /** passo a passo do PDF que acabou de ser baixado (some quando algo muda) */
  const [howto, setHowto] = useState<{ steps: string[]; backs: boolean; key: string } | null>(null)
  const howtoRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (howto) howtoRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [howto])
  /** barra fixa só depois que o hero sai da tela (não compete com o CTA do hero) */
  const [heroVisible, setHeroVisible] = useState(true)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<Progress | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [cards, setCards] = useState<ResolvedCard[]>([])
  // tokens e resultados de meld que o deck cria (buscados sob demanda)
  const [extras, setExtras] = useState<ResolvedCard[] | null>(null)
  const [withExtras, setWithExtras] = useState(false)
  const extraCount = useMemo(() => {
    const inDeck = new Set(cards.map((c) => c.printing.name.toLowerCase()))
    return new Set(cards.flatMap((c) => c.extras ?? []).map((x) => x.name.toLowerCase()).filter((n) => !inDeck.has(n))).size
  }, [cards])
  const printCards = useMemo(() => (withExtras && extras ? [...cards, ...extras] : cards), [cards, extras, withExtras])
  const [notFound, setNotFound] = useState<string[]>([])
  const [resolvedFor, setResolvedFor] = useState('')
  const [picking, setPicking] = useState<number | null>(null)
  const [pageIdx, setPageIdx] = useState(0)
  const thumbsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    thumbsRef.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [pageIdx])

  const backPreview = useMemo(() => (backFile ? URL.createObjectURL(backFile) : null), [backFile])
  // libera a URL anterior a cada troca de verso (senão cada clique num verso guardado vaza memória)
  useEffect(() => () => { if (backPreview) URL.revokeObjectURL(backPreview) }, [backPreview])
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

  const backChoiceKind: BackChoice['kind'] = backMode === 'none' ? 'none' : 'image'
  // Imagens únicas por carta física + itens: carta de duas faces imprime a face 2 no verso
  // quando há páginas de verso; sem verso, as faces saem lado a lado.
  const { faces, items } = useMemo(() => {
    const faces: { normal: string; large: string; name: string }[] = []
    const items: PrintItem[] = []
    for (const c of printCards)
      for (let k = 0; k < c.entry.qty; k++) {
        const idx = c.printing.faces.map((f, n) => faces.push({ ...f, name: c.printing.faces.length > 1 ? `${c.printing.printedName} (face ${n + 1})` : c.printing.printedName }) - 1)
        if (idx.length > 1 && backChoiceKind !== 'none') items.push({ front: idx[0], back: idx[1] })
        else for (const i of idx) items.push({ front: i })
      }
    return { faces, items }
  }, [printCards, backChoiceKind])
  const pages = useMemo(
    () => (typeof layout === 'string' || !items.length ? [] : planPages(items, layout, { kind: backChoiceKind } as BackChoice, flip, backOrder, rotateArt, { fronts: reverseFronts, backs: reverseBacks })),
    [layout, items, backChoiceKind, flip, backOrder, rotateArt, reverseFronts, reverseBacks],
  )
  const fullGrid = useMemo(() => {
    try {
      return computeLayout({ paper, margin, bleed: 0, gap }).perPage
    } catch {
      return 0
    }
  }, [paper, margin, gap])
  const backUrl = backMode === 'preset' ? backArtUrl(presetId) : backMode === 'image' ? backPreview : null
  const previewFaces = useMemo(() => faces.map((f) => f.normal), [faces])
  const [lightbox, setLightbox] = useState<number | null>(null)
  const hover = useHoverZoom()

  async function toggleExtras(on: boolean) {
    setWithExtras(on)
    if (!on || extras) return
    setError('')
    setBusy(true)
    setProgress({ label: 'Buscando tokens e extras', done: 0, total: 1 })
    try {
      const x = await resolveExtras(cards, sf)
      setExtras(x)
      setStatus(x.length ? `${x.length} ${x.length === 1 ? 'extra adicionado' : 'extras adicionados'} (1 de cada).` : 'Nenhum token ou extra encontrado.')
    } catch (e) {
      setWithExtras(false)
      setError(friendlyError(e))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  async function search() {
    setError('')
    setBusy(true)
    const t0 = performance.now()
    try {
      setProgress({ label: 'Buscando cartas na Scryfall', done: 0, total: 1 })
      const r = await resolveDeck(entries, lang, sf, (d, t) => setProgress({ label: 'Buscando cartas na Scryfall', done: d, total: t }))
      const kept = r.cards.map((c) => {
        const p = picks.current.get(pickKey(lang, c.entry))
        return p ? { ...c, printing: p, fallback: p.lang !== lang } : c
      })
      setCards(kept)
      setExtras(null)
      setWithExtras(false)
      setNotFound(r.notFound)
      setResolvedFor(`${lang}|${text}`)
      setPageIdx(0)
      const n = r.cards.reduce((s, c) => s + c.entry.qty, 0)
      setRestored(false)
      setStatus(n === 0 ? '' : `${n} ${n === 1 ? 'carta encontrada' : 'cartas encontradas'} ${performance.now() - t0 < 100 ? '(do cache)' : `em ${fmtSeconds(performance.now() - t0)} s`}. Toque numa carta para trocar a arte.`)
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  /** deck de exemplo: sem rede, cartas fictícias servidas pelo próprio site */
  function tryExample() {
    const d = sampleDeck(lang)
    setError('')
    setText(d.text)
    setCards(d.cards)
    setExtras(null)
    setWithExtras(false)
    setNotFound([])
    setResolvedFor(`${lang}|${d.text}`)
    setPageIdx(0)
    setRestored(false)
    setUndoText('')
    setStatus(`Deck de exemplo carregado: ${d.cards.reduce((n, c) => n + c.entry.qty, 0)} cartas fictícias. Veja a prévia e baixe o PDF.`)
    requestAnimationFrame(() => document.querySelector('.s-cards')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  async function download() {
    setError('')
    setBusy(true)
    const t0 = performance.now()
    try {
      if (typeof layout === 'string') throw new Error(layout)
      if (backMode === 'image' && !backFile) throw new Error('Escolha a imagem do verso.')
      if (!items.length) throw new Error('Nenhuma carta encontrada.')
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
        { images, options: { paper, margin, bleed, gap, cutLines, back, flip, backOrder, items, guidePage: withBack && guidePage, scale, rotateArt, reverseFronts, reverseBacks } },
        (d, t) => setProgress({ label: 'Montando o PDF', done: d, total: t }),
      )
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `proxies-${lang}-${paper}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      const sheets = pages.filter((p) => p.side === 'front').length
      const hasBacks = pages.some((p) => p.side === 'back')
      setHowto({ steps: printSteps(flip, backOrder, pageRanges(pages, guideOffset), guideOffset), backs: hasBacks, key: pdfKey })
      setStatus(`PDF pronto em ${fmtSeconds(performance.now() - t0)} s: ${items.length} cartas, ${sheets} ${sheets === 1 ? 'folha' : 'folhas'}${hasBacks ? (backOrder === 'end' ? ' + versos no final' : ' intercaladas com versos') : ''}.`)
    } catch (e) {
      setError(friendlyError(e))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }

  async function testSheet(neutral = false) {
    setError('')
    try {
      if (typeof layout === 'string') throw new Error(layout)
      const { buildTestSheet } = await import('./lib/guide')
      // assistente: folha neutra (mede a impressora); senão, com a configuração atual (para conferir)
      const cfg = neutral ? { ...WIZARD_SHEET, order: backOrder } : { flip, rotateArt, reverseFronts, reverseBacks, order: backOrder }
      const pdf = await buildTestSheet({ paper, margin, bleed, gap, scale, ...cfg })
      const url = URL.createObjectURL(new Blob([pdf as BlobPart], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `teste-frente-verso-${paper}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus('Folha de teste baixada.')
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  // páginas do manual antes das cartas (2 no intercalado, para não desalinhar o duplex)
  const guideOffset = withBack && guidePage ? (backOrder === 'interleaved' && pages.some((p) => p.side === 'back') ? 2 : 1) : 0
  // tudo o que muda o PDF: se mudar depois do download, o passo a passo deixa de valer
  const pdfKey = JSON.stringify([resolvedFor, paper, margin, bleed, gap, cutLines, backMode, presetId, mineId, flip, backOrder, rotateArt, reverseFronts, reverseBacks, scale, guideOffset, items.length, pages.length])
  const page = pages[Math.min(pageIdx, pages.length - 1)]
  const frontSheets = pages.filter((p) => p.side === 'front').length
  // cartas da página atual em tamanho grande (imagem 'large' da Scryfall; verso em alta)
  const zoomItems: ZoomItem[] = (page?.slots ?? []).map(({ imageIndex, genericBack, rotate }) =>
    genericBack
      ? { src: backUrl ?? '', thumb: backMode === 'preset' ? backThumbUrl(presetId) : backUrl ?? '', label: 'Verso', rotate }
      : { src: faces[imageIndex]?.large ?? '', thumb: faces[imageIndex]?.normal ?? '', label: faces[imageIndex]?.name ?? 'Carta', rotate })

  return (
    <main>
      <Hero onTry={tryExample} onVisible={setHeroVisible} />


      <section className={`s-list step${totalCards > 0 ? ' done' : ''}`}>
        <h2><span>1</span> Lista do deck</h2>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setRestored(false); setUndoText('') }} placeholder={SAMPLE} rows={8} aria-label="Lista do deck" />
        <p className="hint">
          Cole o texto do Moxfield (Exportar → Copiar texto), Arena ou uma carta por linha.{' '}
          {totalCards > 0 && <strong>{totalCards} cartas, {entries.length} nomes.</strong>}
          {!text && <button className="link" onClick={() => setText(SAMPLE)}>Usar exemplo</button>}
          {text && <>{' '}<button className="link" onClick={() => { setUndoText(text); setText(''); setRestored(false) }}>Limpar lista</button></>}
          {!text && undoText && <>{' '}<button className="link" onClick={() => { setText(undoText); setUndoText('') }}>Desfazer limpeza</button></>}
        </p>
        {restored && text && <p className="saved" role="status"><span>✓ Sua lista e as opções da última visita. Toque em “Buscar cartas” para continuar.</span></p>}
      </section>

      <section className="s-lang step done">
        <h2><span>2</span> Idioma</h2>
        <select value={lang} onChange={(e) => {
            const l = e.target.value
            setLang(l)
            // deck de exemplo não depende de idioma: continua pronto, sem ir ao Scryfall
            if (cards.length && cards.every((c) => c.printing.set === SAMPLE_SET) && resolvedFor === `${lang}|${text}`) setResolvedFor(`${l}|${text}`)
          }} aria-label="Idioma">
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <p className="hint">Carta sem impressão nesse idioma sai em inglês.</p>
      </section>

      <section className={`s-page step${typeof layout === 'string' ? '' : ' done'}`}>
        <h2><span>3</span> Página</h2>
        <div className="grid">
          <label>Papel
            <select value={paper} onChange={(e) => setPaper(e.target.value as PaperId)}>
              {Object.entries(PAPERS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </label>
          {(['margin', 'bleed', 'gap'] as const).map((f) => (
            <label key={f}>{{ margin: 'Margem (mm)', bleed: 'Sangria (mm)', gap: 'Espaço entre cartas (mm)' }[f]}
              <input
                type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" min={LIMITS[f].min} max={LIMITS[f].max} step={0.5} value={fields[f]}
                onChange={(e) => {
                  setFields((x) => ({ ...x, [f]: e.target.value }))
                  const n = parseFloat(e.target.value.replace(',', '.'))
                  if (Number.isFinite(n) && n >= LIMITS[f].min && n <= LIMITS[f].max) ({ margin: setMargin, bleed: setBleed, gap: setGap })[f](n)
                }}
                onBlur={(e) => {
                  const v = clampMm(f, e.target.value)
                  setFields((x) => ({ ...x, [f]: String(v) }))
                  ;({ margin: setMargin, bleed: setBleed, gap: setGap })[f](v)
                }}
              />
            </label>
          ))}
          <label>Linhas de corte
            <select value={cutLines} onChange={(e) => setCutLines(e.target.value as CutLines)}>
              <option value="marks">Marcas</option>
              <option value="lines">Tracejado</option>
              <option value="none">Nenhuma</option>
            </select>
          </label>
          <label>Ajuste fino de escala (%)
            <input
              type="text" inputMode="decimal" value={scaleField} aria-describedby="scale-hint"
              onChange={(e) => {
                setScaleField(e.target.value)
                const n = parseFloat(e.target.value.replace(',', '.'))
                if (Number.isFinite(n) && n >= LIMITS.scale.min && n <= LIMITS.scale.max) setScale(n)
              }}
              onBlur={(e) => { const v = clampMm('scale', e.target.value); setScale(v); setScaleField(String(v).replace('.', ',')) }}
            />
            <small id="scale-hint">100 = tamanho real. Se a régua de 100 mm da folha de teste medir 98 mm, use 102,0.</small>
          </label>
        </div>
        {prefsSaved && (
          <p className="saved" role="status">
            <span>✓ Configuração salva desta impressora</span>{' '}
            <button className="link" onClick={resetPrefs}>Resetar</button>
          </p>
        )}
        <p className={typeof layout === 'string' ? 'hint err' : 'hint'}>
          {typeof layout === 'string' ? layout : `${layout.cols}×${layout.rows} = ${layout.perPage} cartas por folha, 63×88 mm. Margem ${LIMITS.margin.min}–${LIMITS.margin.max} mm, sangria até ${LIMITS.bleed.max} mm.`}
        </p>
        {typeof layout !== 'string' && fullGrid > layout.perPage && (
          <p className="warn" role="note">
            Com {String(bleed).replace('.', ',')} mm de sangria cabem {layout.perPage} cartas por folha (sem sangria: {fullGrid}).{' '}
            <button className="link" onClick={() => { setBleed(0); setFields((x) => ({ ...x, bleed: '0' })) }}>Usar sem sangria</button>
          </p>
        )}
      </section>

      {cards.length === 0 && (
        <section className="s-cards step" aria-busy={busy}>
          <h2><span>4</span> Artes</h2>
          {busy ? (
            <div className="cards skeleton" aria-hidden="true">
              {Array.from({ length: Math.min(Math.max(entries.length, 4), 12) }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 6) * 90}ms` }} />)}
            </div>
          ) : (
            <div className="empty">
              <div className="empty-cards" aria-hidden="true"><i /><i /><i /></div>
              <p>{totalCards > 0 ? <>Toque em <strong>Buscar cartas</strong> para ver as {totalCards} cartas e escolher a arte de cada uma.</> : <>Cole a lista no passo 1. As cartas aparecem aqui para você escolher a arte de cada uma.</>}</p>
            </div>
          )}
        </section>
      )}
      {cards.length > 0 && (
        <section className={`s-cards step${stale ? '' : ' done'}`}>
          <h2><span>4</span> Artes <small>{stale && '· lista ou idioma mudou, busque de novo'}</small></h2>
          <p className="hint">{cards.some((c) => c.printing.set === SAMPLE_SET) ? "Cartas fictícias de exemplo. Com a sua lista, toque numa carta para escolher outra impressão." : "Toque numa carta para escolher outra impressão."}</p>
          <div className="cards">
            {cards.map((c, i) => (
              <button key={i} className="card" onClick={() => c.printing.set !== SAMPLE_SET && setPicking(i)} aria-label={c.printing.set === SAMPLE_SET ? `${c.printing.printedName} (exemplo)` : `Trocar arte de ${c.printing.printedName}`}>
                <img src={c.printing.faces[0]?.normal} alt="" loading="lazy" />
                {c.entry.qty > 1 && <b className="qty">×{c.entry.qty}</b>}
                {c.printing.faces.length > 1 && <img className="face2" src={c.printing.faces[1].normal} alt="" loading="lazy" title="Face 2" />}
                <span>{c.printing.set.toUpperCase()}</span>
              </button>
            ))}
            {withExtras && extras?.map((c) => (
              <div key={c.printing.id} className="card extra" role="img" aria-label={`${c.extra === 'meld' ? 'Meld' : 'Token'}: ${c.printing.printedName}`}>
                <img src={c.printing.faces[0]?.normal} alt="" loading="lazy" />
                {c.printing.faces.length > 1 && <img className="face2" src={c.printing.faces[1].normal} alt="" loading="lazy" title="Face 2" />}
                <span>{c.extra === 'meld' ? 'MELD' : 'TOKEN'}</span>
              </div>
            ))}
          </div>
          {extraCount > 0 && (
            <label className="switch extras-switch">
              <input type="checkbox" role="switch" checked={withExtras} disabled={busy} onChange={(e) => void toggleExtras(e.target.checked)} />
              <span>Incluir tokens e extras do deck ({extraCount})</span>
            </label>
          )}
          {extraCount > 0 && withExtras && <p className="hint">Tokens que as cartas criam e o resultado das cartas meld, 1 de cada. Para mais cópias, escreva na lista (ex.: “4 Treasure”).</p>}
        </section>
      )}

      {notFound.length > 0 && (
        <div className="report" role="alert">
          <p className="err"><strong>{notFound.length === 1 ? 'Não encontrei 1 carta' : `Não encontrei ${notFound.length} cartas`}:</strong> {notFound.join(', ')}</p>
          <p className="hint">{cards.length > 0 && !stale ? 'Elas ficam fora do PDF. ' : ''}Confira a grafia na lista (uma carta por linha, nome em inglês funciona sempre) e busque de novo.</p>
        </div>
      )}

      <section className={`s-back step${pages.length > 0 ? ' done' : ''}`}>
        <h2><span>5</span> Verso</h2>
        <label className="switch">
          <input type="checkbox" role="switch" checked={withBack} onChange={(e) => setWithBack(e.target.checked)} />
          <span>Incluir verso</span>
        </label>
        {!withBack && <p className="hint">Desligado: o PDF sai só com as frentes.</p>}
        {withBack && (<>
        <div className="backs" role="radiogroup" aria-label="Verso">
          {BACK_ART.map((p) => (
            <button key={p.id} role="radio" aria-checked={backMode === 'preset' && presetId === p.id} className={backMode === 'preset' && presetId === p.id ? 'on' : ''} onClick={() => { backTouched.current = true; setBackMode('preset'); setPresetId(p.id); setMineId(null); saveChoice({ kind: 'preset', id: p.id }) }}>
              <img className="sw" src={backThumbUrl(p.id)} alt="" loading="lazy" width={120} height={163} />
              <span>{p.label}</span>
            </button>
          ))}
          {mine.map((b) => (
            <div key={b.id} className={`mine ${backMode === 'image' && mineId === b.id ? 'on' : ''}`}>
              <button role="radio" aria-checked={backMode === 'image' && mineId === b.id} onClick={() => { backTouched.current = true; pickMine(b) }}>
                <img className="sw" src={mineUrls.get(b.id)} alt="" />
                <span>{b.name}</span>
              </button>
              <button className="del" onClick={() => deleteMine(b)} aria-label={`Apagar o verso ${b.name}`}>✕</button>
            </div>
          ))}
          <label className={`upload ${backMode === 'image' && !mineId ? 'on' : ''}`}>
            <i className="sw img" style={backMode === 'image' && !mineId && backPreview ? { backgroundImage: `url(${backPreview})` } : undefined} />
            <span>{backMode === 'image' && !mineId && backFile ? backFile.name : 'Enviar meu verso'}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { backTouched.current = true; void uploadBack(f) } }} />
          </label>
        </div>
        {mineMsg && <p className="hint" role="status">{mineMsg}</p>}
        {mine.length === 0 && !mineMsg && <p className="hint">Envie a sua arte (PNG, JPEG ou WebP, em pé, de preferência 69×94 mm). Ela fica guardada neste navegador para as próximas vezes.</p>}
        {backMode !== 'none' && (
          <div className="grid two">
            <label>Onde ficam os versos
              <select value={backOrder} onChange={(e) => setBackOrder(e.target.value as BackOrder)}>
                <option value="end">No final do PDF (padrão)</option>
                <option value="interleaved">Intercalados (duplex automático)</option>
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
        <h3 className="sub-h">Orientação do verso</h3>
        <OrientPicker value={flip} onChange={setFlip} options={BACK_ORIENTS} />
        <label className="switch">
          <input type="checkbox" role="switch" checked={rotateArt} onChange={(e) => setRotateArt(e.target.checked)} />
          <span>Girar arte do verso 180°</span>
        </label>
        <p className="hint">Gira só a imagem dentro de cada carta, sem mudar a posição. Use se as posições batem mas o verso sai de ponta-cabeça.</p>
        <h3 className="sub-h">Ordem das páginas</h3>
        <label className="switch">
          <input type="checkbox" role="switch" checked={reverseFronts} onChange={(e) => setReverseFronts(e.target.checked)} />
          <span>Inverter ordem das frentes</span>
        </label>
        {backOrder === 'end' && (
          <label className="switch">
            <input type="checkbox" role="switch" checked={reverseBacks} onChange={(e) => setReverseBacks(e.target.checked)} />
            <span>Inverter ordem das páginas do verso</span>
          </label>
        )}
        <p className="hint">Sua impressora imprime da última página para a primeira? Na folha de teste, atrás da folha 1 tem que estar “verso da folha 1”. Se vier o verso de outra folha, inverta a ordem dos versos.</p>
        <p className="hint">Versos fora do lugar? Imprima a folha de teste (no “Como imprimir”): o nome atrás da carta 1 é a posição certa, e a seta do verso mostra se precisa girar a arte.</p>
        <button className="link guide-link" onClick={() => setGuideOpen(true)} aria-haspopup="dialog">Frente e verso saindo errado? Acerte em 3 passos</button>
        <label className="check">
          <input type="checkbox" checked={guidePage} onChange={(e) => setGuidePage(e.target.checked)} />
          <span>Incluir o manual como 1ª página do PDF</span>
        </label>
        </>)}
      </section>

      {pages.length > 0 && typeof layout !== 'string' && page && (
        <section className="s-preview step">
          <h2><span>6</span> Prévia <small>{pages.length} páginas</small></h2>
          <div className="preview-main">
            <button className="nav" disabled={pageIdx === 0} onClick={() => setPageIdx((i) => i - 1)} aria-label="Página anterior">‹</button>
            <PageView page={page} layout={layout} faces={previewFaces} backUrl={backUrl} bleed={bleed} big zoom={{ items: zoomItems, open: setLightbox, enter: hover.enter, leave: hover.leave }} />
            <button className="nav" disabled={pageIdx >= pages.length - 1} onClick={() => setPageIdx((i) => i + 1)} aria-label="Próxima página">›</button>
          </div>
          <p className="hint center">Página {pageIdx + 1} de {pages.length} · {page.side === 'front' ? 'frente' : 'verso'} da folha {page.sheet}</p>
          <div className="thumbs" ref={thumbsRef} role="tablist" aria-label="Páginas">
            {pages.map((p, i) => (
              <button key={i} role="tab" aria-selected={i === pageIdx} className={i === pageIdx ? 'on' : ''} onClick={() => setPageIdx(i)}>
                <PageView page={p} layout={layout} faces={previewFaces} backUrl={backMode === 'preset' ? backThumbUrl(presetId) : backUrl} bleed={bleed} />
                <span>{p.side === 'front' ? 'F' : 'V'}{p.sheet}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {withBack && guideOpen && (
        <DuplexGuide
          flip={flip} setFlip={setFlip} order={backOrder} rotateArt={rotateArt}
          ranges={pages.length ? pageRanges(pages, guideOffset) : undefined}
          onTestSheet={testSheet} busy={busy} onClose={() => setGuideOpen(false)}
          onApply={(r) => { setFlip(r.flip); setRotateArt(r.rotateArt); setReverseBacks(r.reverseBacks) }}
        />
      )}

      <div className={heroVisible ? 'cta at-rest' : 'cta'}>
        <ProgressBar p={progress} />
        {cards.length > 0 && !stale && !progress && (
          <dl className="summary" aria-label="Resumo do PDF">
            <div><dt>cartas</dt><dd>{items.length}</dd></div>
            <div><dt>{frontSheets === 1 ? 'folha' : 'folhas'}</dt><dd>{frontSheets}</dd></div>
            <div><dt>verso</dt><dd>{!withBack || backMode === 'none' ? 'sem' : backOrder === 'end' ? 'no final' : 'intercalado'}</dd></div>
          </dl>
        )}
        <p className="print-warn">Imprima em <strong>Tamanho real / 100%</strong>, sem “Ajustar à página”.</p>
        {cards.length === 0 || stale ? (
          <button className="primary" disabled={busy || totalCards === 0} onClick={search}>{busy ? 'Buscando…' : totalCards === 0 ? 'Cole uma lista para buscar' : 'Buscar cartas'}</button>
        ) : (
          <button className="primary" disabled={busy} onClick={download}>{busy ? 'Gerando…' : 'Baixar PDF'}</button>
        )}
      </div>
      {!progress && status && <p className="status" aria-live="polite">{status}</p>}
      {howto && howto.key === pdfKey && !busy && (
        <section className="howto" ref={howtoRef} aria-labelledby="howto-h">
          <h2 id="howto-h">Como imprimir este PDF</h2>
          <ol>{howto.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          {howto.backs && (
            <p className="hint">
              Primeira vez nesta impressora? Teste com uma folha antes de gastar papel:{' '}
              <button className="link" onClick={() => setGuideOpen(true)} aria-haspopup="dialog">acertar frente e verso em 3 passos</button>
            </p>
          )}
        </section>
      )}
      {error && (
        <div className="error-box" role="alert">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.5" /></svg>
          <p>{error}</p>
          <button className="link" onClick={() => setError('')}>Fechar aviso</button>
        </div>
      )}

      {hover.node}
      {lightbox !== null && zoomItems[lightbox] && (
        <Lightbox items={zoomItems} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} />
      )}

      {picking !== null && cards[picking] && (
        <PrintPicker
          card={cards[picking]}
          lang={lang}
          onClose={() => setPicking(null)}
          onPick={(p) => {
            picks.current.set(pickKey(lang, cards[picking].entry), p)
            savePicks(picks.current)
            setCards((cs) => cs.map((c, i) => (i === picking ? { ...c, printing: p, fallback: p.lang !== lang } : c)))
          }}
        />
      )}

      <HowItWorks />

      <footer className="site-footer">
        <div className="notice" role="note">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
          <p><strong>Proxy não oficial, para uso pessoal.</strong> Serve para testar decks e jogar com os amigos. Não venda, não troque e não misture com cartas originais em eventos oficiais.</p>
        </div>
        <p className="legal">Magic: The Gathering © Wizards of the Coast. Não afiliado à Wizards of the Coast nem à Scryfall. Dados e imagens da <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>, guardados em cache no seu navegador. As cartas do exemplo são fictícias.</p>
      </footer>
    </main>
  )
}
