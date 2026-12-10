import { useEffect, useMemo, useRef, useState } from 'react'
import { BACK_ART, BACK_ART_MM, backArtUrl, backThumbUrl, type BackChoice } from './lib/backs'
import { idbKV } from './lib/cache'
import { fetchImages } from './lib/images'
import { BACK_ORIENTS, LIMITS, PAPERS, clampMm, computeLayout, type FlipEdge, type Layout, type PaperId } from './lib/layout'
import { fmtSeconds, friendlyError } from './lib/errors'
import { parseDeckList } from './lib/parse'
import { PLAYTEST, isBasicLand, planPages, type BackOrder, type CutLines, type PlannedPage, type PrintItem } from './lib/plan'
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
import { AdSlot } from './AdSlot'
import { ADS_SLOTS } from './lib/ads'
import { SUPPORT_ON } from './lib/support'
import { ConsentBanner } from './ConsentBanner'
import { loadConsent, saveConsent, type Consent } from './lib/consent'
import { HowItWorks } from './HowItWorks'
import { applyDocLang, setUiLang, t, uiLang, type UiLang } from './lib/i18n'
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
      reject(new Error(e.message || t('Falha no gerador de PDF', 'PDF generator failed')))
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

function PageView({ page, layout, faces, backUrl, bleed, big, zoom, playtest }: { playtest?: boolean; page: PlannedPage; layout: Layout; faces: string[]; backUrl: string | null; bleed: number; big?: boolean; zoom?: ZoomProps }) {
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
                {playtest && <span className="playtest" style={{ width: pct(PLAYTEST.w, slot.w + 2 * bleed), height: pct(PLAYTEST.h, slot.h + 2 * bleed), left: pct(bleed + (slot.w - PLAYTEST.w) / 2, slot.w + 2 * bleed), bottom: pct(bleed + PLAYTEST.bottom, slot.h + 2 * bleed) }}>PLAYTEST</span>}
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
        <button className="icon" onClick={() => ref.current?.close()} aria-label={t('Fechar', 'Close')}>✕</button>
      </div>
      {err && <p className="hint err">{err}</p>}
      {!prints && !err && <p className="hint">{t('Carregando impressões…', 'Loading printings…')}</p>}
      {prints && (
        <>
          <p className="hint">{t(`${prints.length} impressões. Toque para trocar.`, `${prints.length} printings. Tap to switch.`)}</p>
          <div className="prints">
            {prints.slice(0, shown).map((p) => (
              <button key={p.id} className={p.id === card.printing.id ? 'on' : ''} onClick={() => { onPick(p); ref.current?.close() }}>
                <img src={p.faces[0].normal} alt={`${p.printedName} — ${p.setName}`} loading="lazy" />
                {p.faces.length > 1 && <img className="face2" src={p.faces[1].normal} alt="" loading="lazy" />}
                <span>{p.set.toUpperCase()} #{p.collector} · {p.lang.toUpperCase()}</span>
              </button>
            ))}
          </div>
          {prints.length > shown && <button className="secondary" onClick={() => setShown((n) => n + 48)}>{t('Mostrar mais', 'Show more')} ({prints.length - shown})</button>}
        </>
      )}
    </dialog>
  )
}

const BACK_EN: Record<string, string> = { 'Mandala Violeta': 'Violet Mandala', 'Runas Arcanas': 'Arcane Runes', 'Céu Estrelado': 'Starry Sky', 'Geometria Sagrada': 'Sacred Geometry', 'Portal Lunar': 'Lunar Portal', 'Vitral Deco': 'Deco Stained Glass', 'Cristal Ametista': 'Amethyst Crystal', 'Labirinto Astral': 'Astral Maze', 'Ondas Etéreas': 'Ethereal Waves', 'Sigilo Estelar': 'Star Sigil', 'Ametista Traço (pouca tinta)': 'Amethyst Line (low ink)' }
const ORIENT_EN: Record<string, string> = { long: 'Flip on long edge', short: 'Flip on short edge', none: 'No flip', rot180: 'Rotate 180°' }
const backLabel = (l: string) => t(l, BACK_EN[l] ?? l)

export default function App() {
  const [ui, setUi] = useState<UiLang>(uiLang)
  useEffect(() => applyDocLang(), [])
  const changeUi = (l: UiLang) => {
    setUiLang(l); setUi(l); setStatus('')
    // deck de exemplo carregado: troca para as cartas no novo idioma
    if (cards.length && cards.every((c) => c.printing.set === SAMPLE_SET) && resolvedFor === `${lang}|${text}`) {
      const d = sampleDeck(lang)
      setText(d.text); setCards(d.cards); setResolvedFor(`${lang}|${d.text}`)
    }
  }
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
        setMineMsg((await backStore.persistent()) ? t('Verso guardado neste navegador.', 'Back saved in this browser.') : t('Verso em uso, mas este navegador não deixa guardar (modo privado?).', 'Back in use, but this browser will not let us save it (private mode?).'))
      } catch (e) {
        // sem espaço ou no limite: usa a imagem mesmo assim, só não guarda
        setBackFile(f)
        setMineId(null)
        setBackMode('image')
        setMineMsg(`${(e as Error).message} ${t('A imagem será usada só agora.', 'The image will be used just this time.')}`)
      }
    } catch {
      setMineMsg(t('Não consegui abrir essa imagem. Use PNG ou JPEG.', 'Could not open that image. Use PNG or JPEG.'))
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
  const [playtest, setPlaytest] = useState(session.playtest)
  const [skipBasics, setSkipBasics] = useState(session.skipBasics)
  const [listPage, setListPage] = useState(session.listPage)
  useEffect(() => {
    saveSession({ text, lang, margin, bleed, gap, cutLines, withBack, guidePage, playtest, skipBasics, listPage })
  }, [text, lang, margin, bleed, gap, cutLines, withBack, guidePage, playtest, skipBasics, listPage])
  /** passo a passo do PDF que acabou de ser baixado (some quando algo muda) */
  const [howto, setHowto] = useState<{ steps: string[]; backs: boolean; key: string } | null>(null)
  const howtoRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (howto) howtoRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [howto])
  /** barra fixa só depois que o hero sai da tela (não compete com o CTA do hero) */
  const [heroVisible, setHeroVisible] = useState(true)
  // consentimento LGPD: anúncio só carrega com ADS_ON e aceite
  const [consent, setConsent] = useState<Consent>(() => loadConsent())
  const adConsent = consent === 'accept'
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
  const basicCount = useMemo(() => cards.filter((c) => isBasicLand(c.printing.name)).reduce((n, c) => n + c.entry.qty, 0), [cards])
  const printCards = useMemo(() => {
    const deck = skipBasics ? cards.filter((c) => !isBasicLand(c.printing.name)) : cards
    return withExtras && extras ? [...deck, ...extras] : deck
  }, [cards, extras, withExtras, skipBasics])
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
    setProgress({ label: t('Buscando tokens e extras', 'Fetching tokens and extras'), done: 0, total: 1 })
    try {
      const x = await resolveExtras(cards, sf)
      setExtras(x)
      setStatus(x.length ? `${x.length} ${x.length === 1 ? t('extra adicionado', 'extra added') : t('extras adicionados', 'extras added')} ${t('(1 de cada)', '(1 of each)')}.` : t('Nenhum token ou extra encontrado.', 'No tokens or extras found.'))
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
      setProgress({ label: t('Buscando cartas na Scryfall', 'Fetching cards from Scryfall'), done: 0, total: 1 })
      const r = await resolveDeck(entries, lang, sf, (d, tot) => setProgress({ label: t('Buscando cartas na Scryfall', 'Fetching cards from Scryfall'), done: d, total: tot }))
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
      setStatus(n === 0 ? '' : `${n} ${n === 1 ? t('carta encontrada', 'card found') : t('cartas encontradas', 'cards found')} ${performance.now() - t0 < 100 ? t('(do cache)', '(from cache)') : `${t('em', 'in')} ${fmtSeconds(performance.now() - t0)} s`}. ${t('Toque numa carta para trocar a arte.', 'Tap a card to change its art.')}`)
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
    setStatus(t(`Deck de exemplo carregado: ${d.cards.reduce((n, c) => n + c.entry.qty, 0)} cartas fictícias. Veja a prévia e baixe o PDF.`, `Sample deck loaded: ${d.cards.reduce((n, c) => n + c.entry.qty, 0)} made-up cards. Check the preview and download the PDF.`))
    requestAnimationFrame(() => document.querySelector('.s-cards')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  async function download() {
    setError('')
    setBusy(true)
    const t0 = performance.now()
    try {
      if (typeof layout === 'string') throw new Error(layout)
      if (backMode === 'image' && !backFile) throw new Error(t('Escolha a imagem do verso.', 'Choose the back image.'))
      if (!items.length) throw new Error(t('Nenhuma carta encontrada.', 'No cards found.'))
      setProgress({ label: t('Baixando imagens em alta', 'Downloading high-res images'), done: 0, total: faces.length })
      const imgs = await fetchImages(faces.map((f) => f.large), { concurrency: 8, cache: imgCache, onProgress: (d, tot) => setProgress({ label: t('Baixando imagens em alta', 'Downloading high-res images'), done: d, total: tot }) })
      const back: BackChoice =
        backMode === 'none'
          ? { kind: 'none' }
          : backMode === 'preset'
            ? { kind: 'image', ...(await fetchImages([backArtUrl(presetId)])).get(backArtUrl(presetId))!, artMm: BACK_ART_MM }
            : { kind: 'image', ...(await toPngOrJpeg(backFile!)) }
      setProgress({ label: t('Montando o PDF', 'Building the PDF'), done: 0, total: pages.length })
      // cópias: os buffers vão para o worker (transfer) e o cache precisa dos originais
      const images = faces.map((f) => ({ ...imgs.get(f.large)!, bytes: imgs.get(f.large)!.bytes.slice() }))
      const pdf = await runWorker(
        { images, options: { paper, margin, bleed, gap, cutLines, playtest, deckList: listPage ? printCards.map((c) => ({ qty: c.entry.qty, name: c.printing.printedName, alt: c.printing.name })) : undefined, back, flip, backOrder, items, guidePage: withBack && guidePage, scale, rotateArt, reverseFronts, reverseBacks } },
        (d, tot) => setProgress({ label: t('Montando o PDF', 'Building the PDF'), done: d, total: tot }),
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
      setStatus(`${t('PDF pronto em', 'PDF ready in')} ${fmtSeconds(performance.now() - t0)} s: ${items.length} ${t('cartas', 'cards')}, ${sheets} ${sheets === 1 ? t('folha', 'sheet') : t('folhas', 'sheets')}${hasBacks ? (backOrder === 'end' ? t(' + versos no final', ' + backs at the end') : t(' intercaladas com versos', ' interleaved with backs')) : ''}.`)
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
      setStatus(t('Folha de teste baixada.', 'Test sheet downloaded.'))
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  // páginas do manual antes das cartas (2 no intercalado, para não desalinhar o duplex)
  const guideOffset = withBack && guidePage ? (backOrder === 'interleaved' && pages.some((p) => p.side === 'back') ? 2 : 1) : 0
  // tudo o que muda o PDF: se mudar depois do download, o passo a passo deixa de valer
  const pdfKey = JSON.stringify([resolvedFor, paper, margin, bleed, gap, cutLines, playtest, skipBasics, listPage, backMode, presetId, mineId, flip, backOrder, rotateArt, reverseFronts, reverseBacks, scale, guideOffset, items.length, pages.length])
  const page = pages[Math.min(pageIdx, pages.length - 1)]
  const frontSheets = pages.filter((p) => p.side === 'front').length
  // cartas da página atual em tamanho grande (imagem 'large' da Scryfall; verso em alta)
  const zoomItems: ZoomItem[] = (page?.slots ?? []).map(({ imageIndex, genericBack, rotate }) =>
    genericBack
      ? { src: backUrl ?? '', thumb: backMode === 'preset' ? backThumbUrl(presetId) : backUrl ?? '', label: t('Verso', 'Back'), rotate }
      : { src: faces[imageIndex]?.large ?? '', thumb: faces[imageIndex]?.normal ?? '', label: faces[imageIndex]?.name ?? t('Carta', 'Card'), rotate })

  return (
    <div className={ADS_SLOTS ? 'layout has-side' : 'layout'}>
    <main>
      <Hero onTry={tryExample} onVisible={setHeroVisible} lang={ui} onLang={changeUi} />


      <section className={`s-list step${totalCards > 0 ? ' done' : ''}`}>
        <h2><span>1</span> {t('Lista do deck', 'Deck list')}</h2>
        <textarea value={text} onChange={(e) => { setText(e.target.value); setRestored(false); setUndoText('') }} placeholder={SAMPLE} rows={8} aria-label={t('Lista do deck', 'Deck list')} />
        <p className="hint">
          {t('Cole o texto do Moxfield (Exportar → Copiar texto), Arena ou uma carta por linha.', 'Paste the Moxfield text (Export → Copy text), Arena, or one card per line.')}{' '}
          {totalCards > 0 && <strong>{t(`${totalCards} cartas, ${entries.length} nomes.`, `${totalCards} cards, ${entries.length} names.`)}</strong>}
          {!text && <button className="link" onClick={() => setText(SAMPLE)}>{t('Usar exemplo', 'Use example')}</button>}
          {text && <>{' '}<button className="link" onClick={() => { setUndoText(text); setText(''); setRestored(false) }}>{t('Limpar lista', 'Clear list')}</button></>}
          {!text && undoText && <>{' '}<button className="link" onClick={() => { setText(undoText); setUndoText('') }}>{t('Desfazer limpeza', 'Undo clear')}</button></>}
        </p>
        {restored && text && <p className="saved" role="status"><span>{t('✓ Sua lista e as opções da última visita. Toque em “Buscar cartas” para continuar.', '✓ Your list and options from your last visit. Tap “Find cards” to continue.')}</span></p>}
      </section>

      <section className="s-lang step done">
        <h2><span>2</span> {t('Idioma das cartas', 'Card language')}</h2>
        <select value={lang} onChange={(e) => {
            const l = e.target.value
            setLang(l)
            // deck de exemplo não depende de idioma: continua pronto, sem ir ao Scryfall
            if (cards.length && cards.every((c) => c.printing.set === SAMPLE_SET) && resolvedFor === `${lang}|${text}`) setResolvedFor(`${l}|${text}`)
          }} aria-label={t('Idioma das cartas', 'Card language')}>
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
        <p className="hint">{t('Carta sem impressão nesse idioma sai em inglês.', 'Cards with no printing in that language come out in English.')}</p>
      </section>

      <section className={`s-page step${typeof layout === 'string' ? '' : ' done'}`}>
        <h2><span>3</span> {t('Página', 'Page')}</h2>
        <div className="grid">
          <label>{t('Papel', 'Paper')}
            <select value={paper} onChange={(e) => setPaper(e.target.value as PaperId)}>
              {Object.entries(PAPERS).map(([id, p]) => <option key={id} value={id}>{id === 'letter' ? t('Carta (Letter)', 'Letter') : p.label}</option>)}
            </select>
          </label>
          {(['margin', 'bleed', 'gap'] as const).map((f) => (
            <label key={f}>{{ margin: t('Margem (mm)', 'Margin (mm)'), bleed: t('Sangria (mm)', 'Bleed (mm)'), gap: t('Espaço entre cartas (mm)', 'Gap between cards (mm)') }[f]}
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
          <label>{t('Linhas de corte', 'Cut lines')}
            <select value={cutLines} onChange={(e) => setCutLines(e.target.value as CutLines)}>
              <option value="marks">{t('Marcas', 'Marks')}</option>
              <option value="lines">{t('Tracejado', 'Dashed')}</option>
              <option value="none">{t('Nenhuma', 'None')}</option>
            </select>
          </label>
          <label>{t('Ajuste fino de escala (%)', 'Fine scale adjustment (%)')}
            <input
              type="text" inputMode="decimal" value={scaleField} aria-describedby="scale-hint"
              onChange={(e) => {
                setScaleField(e.target.value)
                const n = parseFloat(e.target.value.replace(',', '.'))
                if (Number.isFinite(n) && n >= LIMITS.scale.min && n <= LIMITS.scale.max) setScale(n)
              }}
              onBlur={(e) => { const v = clampMm('scale', e.target.value); setScale(v); setScaleField(String(v).replace('.', ',')) }}
            />
            <small id="scale-hint">{t('100 = tamanho real. Se a régua de 100 mm da folha de teste medir 98 mm, use 102,0.', '100 = actual size. If the 100 mm ruler on the test sheet measures 98 mm, use 102.0.')}</small>
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={playtest} onChange={(e) => setPlaytest(e.target.checked)} />
          <span>{t('Selo “PLAYTEST” discreto em cada carta', 'Small “PLAYTEST” mark on each card')}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={listPage} onChange={(e) => setListPage(e.target.checked)} />
          <span>{t('Página final com a lista do deck, para conferir o corte', 'Last page with the deck list, to check after cutting')}</span>
        </label>
        {prefsSaved && (
          <p className="saved" role="status">
            <span>{t('✓ Configuração salva desta impressora', '✓ Saved settings for this printer')}</span>{' '}
            <button className="link" onClick={resetPrefs}>{t('Resetar', 'Reset')}</button>
          </p>
        )}
        <p className={typeof layout === 'string' ? 'hint err' : 'hint'}>
          {typeof layout === 'string' ? layout : t(`${layout.cols}×${layout.rows} = ${layout.perPage} cartas por folha, 63×88 mm. Margem ${LIMITS.margin.min}–${LIMITS.margin.max} mm, sangria até ${LIMITS.bleed.max} mm.`, `${layout.cols}×${layout.rows} = ${layout.perPage} cards per sheet, 63×88 mm. Margin ${LIMITS.margin.min}–${LIMITS.margin.max} mm, bleed up to ${LIMITS.bleed.max} mm.`)}
        </p>
        {typeof layout !== 'string' && fullGrid > layout.perPage && (
          <p className="warn" role="note">
            Com {String(bleed).replace('.', ',')} mm de sangria cabem {layout.perPage} cartas por folha (sem sangria: {fullGrid}).{' '}
            <button className="link" onClick={() => { setBleed(0); setFields((x) => ({ ...x, bleed: '0' })) }}>{t('Usar sem sangria', 'Use no bleed')}</button>
          </p>
        )}
      </section>

      {cards.length === 0 && (
        <section className="s-cards step" aria-busy={busy}>
          <h2><span>4</span> {t('Artes', 'Art')}</h2>
          {busy ? (
            <div className="cards skeleton" aria-hidden="true">
              {Array.from({ length: Math.min(Math.max(entries.length, 4), 12) }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 6) * 90}ms` }} />)}
            </div>
          ) : (
            <div className="empty">
              <div className="empty-cards" aria-hidden="true"><i /><i /><i /></div>
              <p>{totalCards > 0 ? t(`Toque em Buscar cartas para ver as ${totalCards} cartas e escolher a arte de cada uma.`, `Tap Find cards to see all ${totalCards} cards and pick the art for each one.`) : t('Cole a lista no passo 1. As cartas aparecem aqui para você escolher a arte de cada uma.', 'Paste your list in step 1. The cards show up here so you can pick the art for each one.')}</p>
            </div>
          )}
        </section>
      )}
      {cards.length > 0 && (
        <section className={`s-cards step${stale ? '' : ' done'}`}>
          <h2><span>4</span> {t('Artes', 'Art')} <small>{stale && t('· lista ou idioma mudou, busque de novo', '· list or language changed, search again')}</small></h2>
          <p className="hint">{cards.some((c) => c.printing.set === SAMPLE_SET) ? t('Cartas fictícias de exemplo. Com a sua lista, toque numa carta para escolher outra impressão.', 'Made-up sample cards. With your own list, tap a card to pick another printing.') : t('Toque numa carta para escolher outra impressão.', 'Tap a card to pick another printing.')}</p>
          <div className="cards">
            {cards.map((c, i) => (
              <button key={i} className={skipBasics && isBasicLand(c.printing.name) ? "card skipped" : "card"} onClick={() => c.printing.set !== SAMPLE_SET && setPicking(i)} aria-label={c.printing.set === SAMPLE_SET ? `${c.printing.printedName} (exemplo)` : `Trocar arte de ${c.printing.printedName}`}>
                <img src={c.printing.faces[0]?.normal} alt="" loading="lazy" />
                {c.entry.qty > 1 && <b className="qty">×{c.entry.qty}</b>}
                {c.printing.faces.length > 1 && <img className="face2" src={c.printing.faces[1].normal} alt="" loading="lazy" title={t('Face 2', 'Face 2')} />}
                <span>{c.printing.set === SAMPLE_SET ? t('EXEMPLO', 'SAMPLE') : c.printing.set.toUpperCase()}</span>
              </button>
            ))}
            {withExtras && extras?.map((c) => (
              <div key={c.printing.id} className="card extra" role="img" aria-label={`${c.extra === 'meld' ? 'Meld' : 'Token'}: ${c.printing.printedName}`}>
                <img src={c.printing.faces[0]?.normal} alt="" loading="lazy" />
                {c.printing.faces.length > 1 && <img className="face2" src={c.printing.faces[1].normal} alt="" loading="lazy" title={t('Face 2', 'Face 2')} />}
                <span>{c.extra === 'meld' ? 'MELD' : 'TOKEN'}</span>
              </div>
            ))}
          </div>
          {basicCount > 0 && (
            <label className="switch extras-switch">
              <input type="checkbox" role="switch" checked={skipBasics} onChange={(e) => setSkipBasics(e.target.checked)} />
              <span>{t('Pular terrenos básicos', 'Skip basic lands')} ({basicCount})</span>
            </label>
          )}
          {extraCount > 0 && (
            <label className="switch extras-switch">
              <input type="checkbox" role="switch" checked={withExtras} disabled={busy} onChange={(e) => void toggleExtras(e.target.checked)} />
              <span>{t('Incluir tokens e extras do deck', 'Include the deck’s tokens and extras')} ({extraCount})</span>
            </label>
          )}
          {extraCount > 0 && withExtras && <p className="hint">{t('Tokens que as cartas criam e o resultado das cartas meld, 1 de cada. Para mais cópias, escreva na lista (ex.: “4 Treasure”).', 'Tokens your cards create and meld results, 1 of each. For more copies, write them in the list (e.g. “4 Treasure”).')}</p>}
        </section>
      )}

      {notFound.length > 0 && (
        <div className="report" role="alert">
          <p className="err"><strong>{notFound.length === 1 ? t('Não encontrei 1 carta', 'Could not find 1 card') : t(`Não encontrei ${notFound.length} cartas`, `Could not find ${notFound.length} cards`)}:</strong> {notFound.join(', ')}</p>
          <p className="hint">{cards.length > 0 && !stale ? t('Elas ficam fora do PDF. ', 'They are left out of the PDF. ') : ''}{t('Confira a grafia na lista (uma carta por linha, nome em inglês funciona sempre) e busque de novo.', 'Check the spelling in the list (one card per line; English names always work) and search again.')}</p>
        </div>
      )}

      <section className={`s-back step${pages.length > 0 ? ' done' : ''}`}>
        <h2><span>5</span> {t('Verso', 'Card back')}</h2>
        <label className="switch">
          <input type="checkbox" role="switch" checked={withBack} onChange={(e) => setWithBack(e.target.checked)} />
          <span>{t('Incluir verso', 'Include backs')}</span>
        </label>
        {!withBack && <p className="hint">{t('Desligado: o PDF sai só com as frentes.', 'Off: the PDF has fronts only.')}</p>}
        {withBack && (<>
        <div className="backs" role="radiogroup" aria-label={t('Verso', 'Card back')}>
          {BACK_ART.map((p) => (
            <button key={p.id} role="radio" aria-checked={backMode === 'preset' && presetId === p.id} className={backMode === 'preset' && presetId === p.id ? 'on' : ''} onClick={() => { backTouched.current = true; setBackMode('preset'); setPresetId(p.id); setMineId(null); saveChoice({ kind: 'preset', id: p.id }) }}>
              <img className="sw" src={backThumbUrl(p.id)} alt="" loading="lazy" width={120} height={163} />
              <span>{backLabel(p.label)}</span>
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
            <span>{backMode === 'image' && !mineId && backFile ? backFile.name : t('Enviar meu verso', 'Upload my back')}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { backTouched.current = true; void uploadBack(f) } }} />
          </label>
        </div>
        {mineMsg && <p className="hint" role="status">{mineMsg}</p>}
        {mine.length === 0 && !mineMsg && <p className="hint">{t('Envie a sua arte (PNG, JPEG ou WebP, em pé, de preferência 69×94 mm). Ela fica guardada neste navegador para as próximas vezes.', 'Upload your art (PNG, JPEG or WebP, portrait, ideally 69×94 mm). It stays saved in this browser for next time.')}</p>}
        {backMode !== 'none' && (
          <div className="grid two">
            <label>{t('Onde ficam os versos', 'Where the backs go')}
              <select value={backOrder} onChange={(e) => setBackOrder(e.target.value as BackOrder)}>
                <option value="end">{t('No final do PDF (padrão)', 'At the end of the PDF (default)')}</option>
                <option value="interleaved">{t('Intercalados (duplex automático)', 'Interleaved (automatic duplex)')}</option>
              </select>
            </label>
          </div>
        )}
        {backMode !== 'none' && (
          <p className="hint">
            {backOrder === 'end'
              ? t('Imprima as frentes, recoloque a pilha virada na bandeja e imprima as páginas de verso, na mesma ordem.', 'Print the fronts, put the stack back in the tray flipped over and print the back pages, in the same order.')
              : t('Use frente e verso automático da impressora.', 'Use your printer’s automatic two-sided printing.')}{' '}
            {t('Imprima em 100% (sem “ajustar à página”).', 'Print at 100% (no “fit to page”).')}
          </p>
        )}
        <h3 className="sub-h">{t('Orientação do verso', 'Back orientation')}</h3>
        <OrientPicker value={flip} onChange={setFlip} options={BACK_ORIENTS.map((o) => ({ ...o, label: t(o.label, ORIENT_EN[o.id] ?? o.label) }))} />
        <label className="switch">
          <input type="checkbox" role="switch" checked={rotateArt} onChange={(e) => setRotateArt(e.target.checked)} />
          <span>{t('Girar arte do verso 180°', 'Rotate back art 180°')}</span>
        </label>
        <p className="hint">{t('Gira só a imagem dentro de cada carta, sem mudar a posição. Use se as posições batem mas o verso sai de ponta-cabeça.', 'Rotates only the image inside each card, without moving it. Use it if positions match but the back prints upside down.')}</p>
        <h3 className="sub-h">{t('Ordem das páginas', 'Page order')}</h3>
        <label className="switch">
          <input type="checkbox" role="switch" checked={reverseFronts} onChange={(e) => setReverseFronts(e.target.checked)} />
          <span>{t('Inverter ordem das frentes', 'Reverse front order')}</span>
        </label>
        {backOrder === 'end' && (
          <label className="switch">
            <input type="checkbox" role="switch" checked={reverseBacks} onChange={(e) => setReverseBacks(e.target.checked)} />
            <span>{t('Inverter ordem das páginas do verso', 'Reverse back page order')}</span>
          </label>
        )}
        <p className="hint">{t('Sua impressora imprime da última página para a primeira? Na folha de teste, atrás da folha 1 tem que estar “verso da folha 1”. Se vier o verso de outra folha, inverta a ordem dos versos.', 'Does your printer print from the last page to the first? On the test sheet, behind sheet 1 you should see “back of sheet 1”. If you get another sheet’s back, reverse the back order.')}</p>
        <p className="hint">{t('Versos fora do lugar? Imprima a folha de teste (no “Como imprimir”): o nome atrás da carta 1 é a posição certa, e a seta do verso mostra se precisa girar a arte.', 'Backs out of place? Print the test sheet (in “How to print”): the name behind card 1 is the right position, and the arrow on the back shows whether to rotate the art.')}</p>
        <button className="link guide-link" onClick={() => setGuideOpen(true)} aria-haspopup="dialog">{t('Frente e verso saindo errado? Acerte em 3 passos', 'Two-sided printing coming out wrong? Fix it in 3 steps')}</button>
        <label className="check">
          <input type="checkbox" checked={guidePage} onChange={(e) => setGuidePage(e.target.checked)} />
          <span>{t('Incluir o manual como 1ª página do PDF', 'Include the guide as page 1 of the PDF')}</span>
        </label>
        </>)}
      </section>

      {pages.length > 0 && typeof layout !== 'string' && page && (
        <section className="s-preview step">
          <h2><span>6</span> {t('Prévia', 'Preview')} <small>{pages.length} {pages.length === 1 ? t('página', 'page') : t('páginas', 'pages')}</small></h2>
          <div className="preview-main">
            <button className="nav" disabled={pageIdx === 0} onClick={() => setPageIdx((i) => i - 1)} aria-label={t('Página anterior', 'Previous page')}>‹</button>
            <PageView playtest={playtest} page={page} layout={layout} faces={previewFaces} backUrl={backUrl} bleed={bleed} big zoom={{ items: zoomItems, open: setLightbox, enter: hover.enter, leave: hover.leave }} />
            <button className="nav" disabled={pageIdx >= pages.length - 1} onClick={() => setPageIdx((i) => i + 1)} aria-label={t('Próxima página', 'Next page')}>›</button>
          </div>
          <p className="hint center">{t(`Página ${pageIdx + 1} de ${pages.length} · ${page.side === 'front' ? 'frente' : 'verso'} da folha ${page.sheet}`, `Page ${pageIdx + 1} of ${pages.length} · ${page.side === 'front' ? 'front' : 'back'} of sheet ${page.sheet}`)}</p>
          <div className="thumbs" ref={thumbsRef} role="tablist" aria-label={t('Páginas', 'Pages')}>
            {pages.map((p, i) => (
              <button key={i} role="tab" aria-selected={i === pageIdx} className={i === pageIdx ? 'on' : ''} onClick={() => setPageIdx(i)}>
                <PageView playtest={playtest} page={p} layout={layout} faces={previewFaces} backUrl={backMode === 'preset' ? backThumbUrl(presetId) : backUrl} bleed={bleed} />
                <span>{p.side === 'front' ? 'F' : t('V', 'B')}{p.sheet}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!progress && status && <p className="status" aria-live="polite">{status}</p>}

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
          <dl className="summary" aria-label={t('Resumo do PDF', 'PDF summary')}>
            <div><dt>{t('cartas', 'cards')}</dt><dd>{items.length}</dd></div>
            <div><dt>{frontSheets === 1 ? t('folha', 'sheet') : t('folhas', 'sheets')}</dt><dd>{frontSheets}</dd></div>
            <div><dt>{t('verso', 'backs')}</dt><dd>{!withBack || backMode === 'none' ? t('sem', 'none') : backOrder === 'end' ? t('no final', 'at end') : t('intercalado', 'interleaved')}</dd></div>
          </dl>
        )}
        <p className="print-warn">{t('Imprima em', 'Print at')} <strong>{t('Tamanho real / 100%', 'Actual size / 100%')}</strong>{t(', sem “Ajustar à página”.', ', no “Fit to page”.')}</p>
        {cards.length === 0 || stale ? (
          <button className="primary" disabled={busy || totalCards === 0} onClick={search}>{busy ? t('Buscando…', 'Searching…') : totalCards === 0 ? t('Cole uma lista para buscar', 'Paste a list to search') : t('Buscar cartas', 'Find cards')}</button>
        ) : (
          <button className="primary" disabled={busy} onClick={download}>{busy ? t('Gerando…', 'Generating…') : t('Baixar PDF', 'Download PDF')}</button>
        )}
      </div>
      {howto && howto.key === pdfKey && !busy && (
        <section className="howto" ref={howtoRef} aria-labelledby="howto-h">
          <h2 id="howto-h">{t('Como imprimir este PDF', 'How to print this PDF')}</h2>
          <ol>{howto.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          {SUPPORT_ON && <p className="support-nudge">{t('O app é grátis. Se te ajudou,', 'The app is free. If it helped,')} <a href="/apoiar" target="_blank" rel="noopener noreferrer">{t('apoie o projeto', 'support the project')}</a>.</p>}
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
          <button className="link" onClick={() => setError('')}>{t('Fechar aviso', 'Dismiss')}</button>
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
          <p><strong>{t('Proxy não oficial, para uso pessoal.', 'Unofficial proxy, for personal use.')}</strong> {t('Serve para testar decks e jogar com os amigos. Não venda, não troque e não misture com cartas originais em eventos oficiais.', 'For testing decks and playing with friends. Do not sell, trade or mix them with real cards at official events.')}</p>
        </div>
        <nav className="footer-links" aria-label={t('Links do rodapé', 'Footer links')}>
          <a href="/imprimir-em-casa">{t('Imprimir em casa: papel, corte e sleeve', 'Printing at home (Portuguese)')}</a>
          <a href="/privacidade">{t('Privacidade', 'Privacy')}</a>
          {SUPPORT_ON && <a href="/apoiar" target="_blank" rel="noopener noreferrer">{t('Apoiar (grátis para sempre)', 'Support (free forever)')}</a>}
        </nav>
        <p className="legal">Magic: The Gathering © Wizards of the Coast. {t('Não afiliado à Wizards of the Coast nem à Scryfall. Dados e imagens da', 'Not affiliated with Wizards of the Coast or Scryfall. Data and images from')} <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>{t(', guardados em cache no seu navegador. As cartas do exemplo são fictícias.', ', cached in your browser. The sample cards are made up.')} <a href="/privacidade">{t('Privacidade', 'Privacy')}</a></p>
      </footer>
    </main>
    <AdSlot kind="side" consent={adConsent} />
    {ADS_SLOTS && consent === null && <ConsentBanner onChoose={(v) => { saveConsent(v); setConsent(v) }} />}
    </div>
  )
}
