import { t } from './i18n'
import type { KV } from './cache'
import { memoryKV } from './cache'
import type { DeckEntry } from './parse'

export const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'it', label: 'Italiano' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'ru', label: 'Русский' },
  { code: 'zhs', label: '简体中文' },
  { code: 'zht', label: '繁體中文' },
] as const

export interface ResolvedFace {
  name: string
  /** ~488x680, para a prévia */
  normal: string
  /** ~672x936, para o PDF */
  large: string
}
export interface Printing {
  id: string
  oracleId: string
  name: string
  printedName: string
  lang: string
  set: string
  setName: string
  collector: string
  released: string
  faces: ResolvedFace[]
}
export interface ResolvedCard {
  entry: DeckEntry
  /** requested language not available → English */
  fallback: boolean
  printing: Printing
  /** tokens que a carta cria e resultado de meld (de all_parts), para "Incluir tokens e extras" */
  extras?: ExtraRef[]
  /** esta carta é um extra adicionado automaticamente (não veio da lista) */
  extra?: ExtraKind
}

export type ExtraKind = 'token' | 'meld'
export interface ExtraRef {
  id: string
  name: string
  kind: ExtraKind
}
export interface ResolveResult {
  cards: ResolvedCard[]
  notFound: string[]
  requests: number
}

interface SfCard {
  id: string
  oracle_id?: string
  name: string
  printed_name?: string
  lang: string
  set: string
  set_name: string
  collector_number: string
  released_at: string
  digital?: boolean
  image_uris?: { normal: string; large: string }
  card_faces?: { name: string; printed_name?: string; oracle_id?: string; image_uris?: { normal: string; large: string } }[]
  layout?: string
  all_parts?: { id: string; component: string; name: string }[]
}

/** Tokens (inclui emblemas) que a carta cria e o resultado de meld, sem repetir a própria carta. */
export function extrasOf(c: SfCard): ExtraRef[] {
  // o all_parts de um token lista outros tokens parecidos (Treasure → Smaug, Goblin Shaman…), não o que ele cria
  if (c.layout === 'token' || c.layout === 'double_faced_token' || c.layout === 'emblem') return []
  const out: ExtraRef[] = []
  for (const p of c.all_parts ?? []) {
    if (p.id === c.id || p.name === c.name) continue
    if (p.component === 'token') out.push({ id: p.id, name: p.name, kind: 'token' })
    else if (p.component === 'meld_result') out.push({ id: p.id, name: p.name, kind: 'meld' })
  }
  return out
}
interface SfList {
  data: SfCard[]
  has_more?: boolean
  next_page?: string
  not_found?: unknown[]
}

const API = 'https://api.scryfall.com'
const TTL_MS = 24 * 60 * 60 * 1000 // Scryfall pede cache de pelo menos 24 h
/** Scryfall: /cards/search, /cards/named e /cards/collection aceitam ~2 req/s; o resto ~10 req/s. */
export const SLOW_INTERVAL_MS = 550
export const FAST_INTERVAL_MS = 110
const isSlow = (path: string) => /^\/cards\/(search|named|collection|random)/.test(path)

export interface ScryfallDeps {
  fetch: typeof fetch
  sleep: (ms: number) => Promise<void>
  now: () => number
  cache: KV
}

export class ScryfallClient {
  requests = 0
  private last = -Infinity
  private queue: Promise<unknown> = Promise.resolve()
  private deps: ScryfallDeps
  constructor(deps: Partial<ScryfallDeps> = {}) {
    this.deps = {
      fetch: (...a) => fetch(...a),
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      now: () => Date.now(),
      cache: memoryKV(),
      ...deps,
    }
  }

  /** Serialised, throttled, cached request. Returns null on 404. */
  async request<T>(path: string, body?: unknown): Promise<T | null> {
    const key = path + (body ? '|' + JSON.stringify(body) : '')
    const hit = await this.deps.cache.get<{ t: number; v: T | null }>(key)
    if (hit && this.deps.now() - hit.t < TTL_MS) return hit.v
    const run = async (): Promise<T | null> => {
      for (let attempt = 0; ; attempt++) {
        const gap = isSlow(path) ? SLOW_INTERVAL_MS : FAST_INTERVAL_MS
        const wait = this.last + gap - this.deps.now()
        if (wait > 0) await this.deps.sleep(wait)
        this.last = this.deps.now()
        this.requests++
        const res = await this.deps.fetch(API + path, {
          method: body ? 'POST' : 'GET',
          headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
          ...(body ? { body: JSON.stringify(body) } : {}),
        })
        if (res.status === 429 && attempt < 2) {
          // Respeita o Retry-After: insistir leva a bloqueio de rede.
          const ra = Number(res.headers.get('retry-after'))
          await this.deps.sleep((Number.isFinite(ra) && ra > 0 ? ra : 10) * 1000)
          continue
        }
        if (res.status === 429) throw new Error(t('A Scryfall pediu para esperar um pouco (limite de uso). Tente de novo em 1 minuto.', 'Scryfall asked us to wait a bit (rate limit). Try again in 1 minute.'))
        if (res.status === 404) {
          await this.deps.cache.set(key, { t: this.deps.now(), v: null })
          return null
        }
        if (!res.ok) throw new Error(t(`Scryfall respondeu ${res.status}`, `Scryfall answered ${res.status}`))
        const json = (await res.json()) as T
        await this.deps.cache.set(key, { t: this.deps.now(), v: json })
        return json
      }
    }
    const p = this.queue.then(run, run)
    this.queue = p.catch(() => undefined)
    return p
  }

  /** Follows has_more/next_page. */
  async all(path: string, maxPages = 6): Promise<SfCard[]> {
    const out: SfCard[] = []
    let p: string | undefined = path
    for (let i = 0; p && i < maxPages; i++) {
      const res: SfList | null = await this.request<SfList>(p)
      if (!res) break
      out.push(...res.data)
      p = res.has_more && res.next_page ? res.next_page.replace(API, '') : undefined
    }
    return out
  }
}

export function toPrinting(c: SfCard): Printing {
  const faces: ResolvedFace[] = c.image_uris
    ? [{ name: c.printed_name ?? c.name, normal: c.image_uris.normal, large: c.image_uris.large }]
    : (c.card_faces ?? []).filter((f) => f.image_uris).map((f) => ({ name: f.printed_name ?? f.name, normal: f.image_uris!.normal, large: f.image_uris!.large }))
  return {
    id: c.id,
    oracleId: c.oracle_id ?? c.card_faces?.[0]?.oracle_id ?? c.id,
    name: c.name,
    printedName: c.printed_name ?? c.card_faces?.[0]?.printed_name ?? c.name,
    lang: c.lang,
    set: c.set,
    setName: c.set_name,
    collector: c.collector_number,
    released: c.released_at,
    faces,
  }
}

const front = (name: string) => name.split(' // ')[0].toLowerCase()
const q = encodeURIComponent

/** Agrupa nomes em consultas OR que cabem numa URL segura. */
export function orQueries(names: string[], prefix: string, maxLen = 1000): string[] {
  const out: string[] = []
  let cur: string[] = []
  const build = (list: string[]) => `${prefix} (${list.map((n) => `!"${n.replace(/"/g, '')}"`).join(' or ')})`
  for (const n of names) {
    if (cur.length && q(build([...cur, n])).length > maxLen) {
      out.push(build(cur))
      cur = []
    }
    cur.push(n)
  }
  if (cur.length) out.push(build(cur))
  return out
}

/** Resolves every deck entry to a printing in `lang` (English fallback) with batched requests. */
export async function resolveDeck(
  entries: DeckEntry[],
  lang: string,
  sf = new ScryfallClient(),
  onProgress?: (done: number, total: number) => void,
): Promise<ResolveResult> {
  const start = sf.requests
  const english = new Map<DeckEntry, SfCard>()
  // nomes que o /collection respondeu com um token de outro nome (ex.: Treasure → "Dinosaur // Treasure")
  const tokenish = new Set<DeckEntry>()
  // 1) Identidade em inglês: /cards/collection, 75 por requisição (inclui set+número).
  const batches = Math.ceil(entries.length / 75)
  for (let i = 0; i < entries.length; i += 75) {
    const chunk = entries.slice(i, i + 75)
    const identifiers = chunk.map((e) =>
      e.set && e.collector ? { set: e.set, collector_number: e.collector } : e.set ? { name: e.name.split(' // ')[0], set: e.set } : { name: e.name.split(' // ')[0] },
    )
    const res = await sf.request<SfList>('/cards/collection', { identifiers })
    const data = res?.data ?? []
    for (const e of chunk) {
      const hit = data.find((c) =>
        e.set && e.collector ? c.set === e.set && c.collector_number === e.collector : front(c.name) === front(e.name) || c.name.toLowerCase() === e.name.toLowerCase(),
      )
      if (hit) english.set(e, hit)
      else if (!e.set && data.some((c) => c.layout?.includes('token') && c.name.toLowerCase().split(' // ').includes(e.name.toLowerCase()))) tokenish.add(e)
    }
    onProgress?.(Math.min(i + 75, entries.length), entries.length * (lang === 'en' ? 1 : 2))
    void batches
  }

  // 1b) Tokens digitados na lista ("3 Treasure"): o /collection devolve um token de duas faces
  // qualquer ("Dinosaur // Treasure"), que não bate com o nome. Busca o token de uma face pelo nome exato.
  // só para esses: nome errado ou inexistente não gera requisição extra
  const missing = entries.filter((e) => !english.has(e) && tokenish.has(e))
  if (missing.length) {
    const names = [...new Set(missing.map((e) => e.name))]
    for (const query of orQueries(names, '(t:token or t:emblem) -layout:double_faced_token')) {
      const found = await sf.all(`/cards/search?q=${q(query)}&unique=cards&order=released&dir=desc&include_extras=true`, 1)
      for (const e of missing) {
        const hit = found.find((c) => c.name.toLowerCase() === e.name.toLowerCase())
        if (hit && !english.has(e)) english.set(e, hit)
      }
    }
  }

  // 2) Impressões localizadas: uma busca OR para várias cartas por vez.
  const localized = new Map<string, SfCard[]>() // english name (lower) → prints in lang, newest first
  if (lang !== 'en') {
    const names = [...new Set([...english.values()].map((c) => c.name))]
    const queries = orQueries(names, `lang:${lang} -is:digital`)
    let done = 0
    for (const query of queries) {
      // unique=cards: uma impressão (a mais recente no idioma) por carta → sem paginar as dezenas de terras básicas.
      // A galeria completa de impressões vem sob demanda em listPrintings().
      const cards = await sf.all(`/cards/search?q=${q(query)}&unique=cards&order=released&dir=desc&include_extras=true`)
      for (const c of cards) {
        const k = c.name.toLowerCase()
        if (!localized.has(k)) localized.set(k, [])
        localized.get(k)!.push(c)
      }
      done++
      onProgress?.(entries.length + Math.round((done / queries.length) * entries.length), entries.length * 2)
    }
  }

  const cards: ResolvedCard[] = []
  const notFound: string[] = []
  for (const e of entries) {
    const en = english.get(e)
    if (!en) {
      notFound.push(e.name)
      continue
    }
    let chosen = en
    if (lang !== 'en') {
      const prints = (localized.get(en.name.toLowerCase()) ?? []).filter((c) => toPrinting(c).faces.length)
      chosen = prints.find((c) => c.set === en.set && (!e.collector || c.collector_number === en.collector_number)) ?? prints.find((c) => c.set === en.set) ?? prints[0] ?? en
      if (!e.set && prints.length) chosen = prints[0]
    }
    cards.push({ entry: e, fallback: chosen.lang !== lang, printing: toPrinting(chosen), extras: extrasOf(en) })
  }
  onProgress?.(1, 1)
  return { cards, notFound, requests: sf.requests - start }
}

/**
 * Tokens e resultados de meld que o deck cria, 1 de cada, em inglês (tokens quase nunca têm impressão localizada).
 * Pula o que já está na lista (mesmo oracle_id). Busca em lote no /cards/collection por id.
 */
export async function resolveExtras(cards: ResolvedCard[], sf = new ScryfallClient()): Promise<ResolvedCard[]> {
  const inDeckOracle = new Set(cards.map((c) => c.printing.oracleId))
  // junta por id aqui e por oracle_id depois da busca: dois "Spirit" diferentes (1/1 e 4/4) são 2 extras;
  // o mesmo Treasure vindo de cartas diferentes (ids de impressões diferentes) é 1
  const refs = new Map<string, ExtraRef>()
  for (const c of cards)
    for (const x of c.extras ?? []) refs.set(x.id, x)
  const ids = [...refs.keys()]
  const out: ResolvedCard[] = []
  const seenOracle = new Set<string>()
  for (let i = 0; i < ids.length; i += 75) {
    const res = await sf.request<SfList>('/cards/collection', { identifiers: ids.slice(i, i + 75).map((id) => ({ id })) })
    for (const c of res?.data ?? []) {
      const ref = refs.get(c.id)
      const printing = toPrinting(c)
      if (!ref || !printing.faces.length) continue
      if (inDeckOracle.has(printing.oracleId) || seenOracle.has(printing.oracleId)) continue
      seenOracle.add(printing.oracleId)
      out.push({ entry: { qty: 1, name: c.name }, fallback: false, printing, extra: ref.kind })
    }
  }
  // tokens primeiro, depois meld; ordem alfabética dentro de cada grupo
  return out.sort((a, b) => (a.extra === b.extra ? a.printing.name.localeCompare(b.printing.name) : a.extra === 'token' ? -1 : 1))
}

/** Todas as impressões de uma carta: primeiro no idioma pedido, depois em inglês. */
export async function listPrintings(oracleId: string, lang: string, sf: ScryfallClient): Promise<Printing[]> {
  const base = `/cards/search?unique=prints&order=released&dir=desc&include_extras=true&q=`
  const local = lang === 'en' ? [] : await sf.all(base + q(`oracleid:${oracleId} lang:${lang} -is:digital`), 2)
  const en = await sf.all(base + q(`oracleid:${oracleId} lang:en -is:digital`), 2)
  return [...local, ...en].map(toPrinting).filter((p) => p.faces.length)
}
