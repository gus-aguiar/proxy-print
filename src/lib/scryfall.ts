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
export type Lang = (typeof LANGUAGES)[number]['code']

export interface ResolvedFace {
  name: string
  imageUrl: string
}
export interface ResolvedCard {
  entry: DeckEntry
  lang: string
  /** true when the requested language wasn't available and English was used */
  fallback: boolean
  printedName: string
  set: string
  faces: ResolvedFace[]
}
export interface ResolveResult {
  cards: ResolvedCard[]
  notFound: string[]
}

interface SfCard {
  name: string
  printed_name?: string
  lang: string
  set: string
  collector_number: string
  image_uris?: { large: string; png: string }
  card_faces?: { name: string; printed_name?: string; image_uris?: { large: string } }[]
}

const API = 'https://api.scryfall.com'
const CACHE_PREFIX = 'pp:sf:'
const TTL_MS = 24 * 60 * 60 * 1000 // Scryfall pede cache de pelo menos 24 h
const MIN_INTERVAL_MS = 110 // < 10 req/s, como pedem as diretrizes

type Fetch = typeof fetch
export interface ScryfallDeps {
  fetch: Fetch
  sleep: (ms: number) => Promise<void>
  now: () => number
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
}

const defaultDeps = (): ScryfallDeps => ({
  fetch: (...a) => fetch(...a),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: () => Date.now(),
  storage: typeof localStorage !== 'undefined' ? localStorage : null,
})

export class ScryfallClient {
  private last = 0
  private queue: Promise<unknown> = Promise.resolve()
  private deps: ScryfallDeps
  constructor(deps: Partial<ScryfallDeps> = {}) {
    this.deps = { ...defaultDeps(), ...deps }
  }

  private cacheGet(key: string): unknown {
    try {
      const raw = this.deps.storage?.getItem(CACHE_PREFIX + key)
      if (!raw) return undefined
      const { t, v } = JSON.parse(raw)
      if (this.deps.now() - t > TTL_MS) {
        this.deps.storage?.removeItem(CACHE_PREFIX + key)
        return undefined
      }
      return v
    } catch {
      return undefined
    }
  }
  private cacheSet(key: string, v: unknown) {
    try {
      this.deps.storage?.setItem(CACHE_PREFIX + key, JSON.stringify({ t: this.deps.now(), v }))
    } catch {
      /* storage cheio ou bloqueado: segue sem cache */
    }
  }

  /** Serialised, throttled request. Returns null on 404. */
  request<T>(path: string, init?: RequestInit): Promise<T | null> {
    const key = path + (init?.body ? '|' + String(init.body) : '')
    const hit = this.cacheGet(key)
    if (hit !== undefined) return Promise.resolve(hit as T | null)
    const run = async (): Promise<T | null> => {
      for (let attempt = 0; ; attempt++) {
        const wait = this.last + MIN_INTERVAL_MS - this.deps.now()
        if (wait > 0) await this.deps.sleep(wait)
        this.last = this.deps.now()
        const res = await this.deps.fetch(API + path, {
          ...init,
          headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
        })
        if (res.status === 429 && attempt < 3) {
          await this.deps.sleep(1000 * (attempt + 1))
          continue
        }
        if (res.status === 404) {
          this.cacheSet(key, null)
          return null
        }
        if (!res.ok) throw new Error(`Scryfall respondeu ${res.status}`)
        const json = (await res.json()) as T
        this.cacheSet(key, json)
        return json
      }
    }
    const p = this.queue.then(run, run)
    this.queue = p.catch(() => undefined)
    return p
  }
}

function faces(c: SfCard): ResolvedFace[] {
  if (c.image_uris) return [{ name: c.printed_name ?? c.name, imageUrl: c.image_uris.large }]
  return (c.card_faces ?? [])
    .filter((f) => f.image_uris)
    .map((f) => ({ name: f.printed_name ?? f.name, imageUrl: f.image_uris!.large }))
}

function toResolved(entry: DeckEntry, c: SfCard, lang: string): ResolvedCard {
  return {
    entry,
    lang: c.lang,
    fallback: c.lang !== lang,
    printedName: c.printed_name ?? c.card_faces?.[0]?.printed_name ?? c.name,
    set: c.set,
    faces: faces(c),
  }
}

const q = (s: string) => encodeURIComponent(s)

async function findLocalized(sf: ScryfallClient, englishName: string, lang: string, set?: string): Promise<SfCard | null> {
  const base = `!"${englishName.replace(/"/g, '')}" lang:${lang} -is:digital`
  const tries = set ? [`${base} set:${set}`, base] : [base]
  for (const query of tries) {
    const res = await sf.request<{ data: SfCard[] }>(
      `/cards/search?q=${q(query)}&unique=prints&order=released&dir=desc&include_extras=true`,
    )
    const hit = res?.data.find((c) => faces(c).length > 0)
    if (hit) return hit
  }
  return null
}

/** Resolves every deck entry to a printable card in `lang`, falling back to English. */
export async function resolveDeck(
  entries: DeckEntry[],
  lang: string,
  sf = new ScryfallClient(),
  onProgress?: (done: number, total: number) => void,
): Promise<ResolveResult> {
  const cards: ResolvedCard[] = []
  const notFound: string[] = []
  const english = new Map<DeckEntry, SfCard>()

  // 1) English identity, in batches of 75 (/cards/collection).
  const byName = entries.filter((e) => !(e.set && e.collector))
  for (let i = 0; i < byName.length; i += 75) {
    const chunk = byName.slice(i, i + 75)
    const identifiers = chunk.map((e) => (e.set ? { name: e.name.split(' // ')[0], set: e.set } : { name: e.name.split(' // ')[0] }))
    const res = await sf.request<{ data: SfCard[]; not_found: unknown[] }>('/cards/collection', {
      method: 'POST',
      body: JSON.stringify({ identifiers }),
    })
    const data = res?.data ?? []
    for (const e of chunk) {
      const front = e.name.split(' // ')[0].toLowerCase()
      const hit = data.find((c) => c.name.toLowerCase() === front || c.name.toLowerCase().split(' // ')[0] === front)
      if (hit) english.set(e, hit)
    }
  }
  for (const e of entries.filter((e) => e.set && e.collector)) {
    const c = await sf.request<SfCard>(`/cards/${q(e.set!)}/${q(e.collector!)}`)
    if (c) english.set(e, c)
  }

  // 2) Localised printing when needed.
  let done = 0
  for (const e of entries) {
    const en = english.get(e)
    if (!en) {
      notFound.push(e.name)
    } else if (lang === 'en') {
      cards.push(toResolved(e, en, lang))
    } else {
      let loc: SfCard | null = null
      if (e.set && e.collector) loc = await sf.request<SfCard>(`/cards/${q(e.set)}/${q(e.collector)}/${lang}`)
      if (!loc) loc = await findLocalized(sf, en.name, lang, e.set)
      cards.push(toResolved(e, loc ?? en, lang))
    }
    onProgress?.(++done, entries.length)
  }
  return { cards, notFound }
}
