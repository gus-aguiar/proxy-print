import { LIMITS } from './layout'
import type { CutLines } from './plan'
import type { Printing } from './scryfall'

/** O que a pessoa estava montando: volta igual na próxima visita (só neste navegador). */
export interface Session {
  text: string
  lang: string
  margin: number
  bleed: number
  gap: number
  cutLines: CutLines
  withBack: boolean
  guidePage: boolean
  /** selo 'PLAYTEST' discreto em cada carta (prévia e PDF) */
  playtest: boolean
  skipBasics: boolean
  listPage: boolean
}

export const DEFAULT_SESSION: Session = { text: '', lang: 'pt', margin: LIMITS.margin.def, bleed: LIMITS.bleed.def, gap: LIMITS.gap.def, cutLines: 'marks', withBack: false, guidePage: false, playtest: false, skipBasics: false, listPage: false }
const KEY = 'proxy-print:session:v1'
const PICKS_KEY = 'proxy-print:picks:v1'
const MAX_TEXT = 20_000
const MAX_PICKS = 300

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
const store = (): Store | undefined => {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

/** Lê e valida campo a campo; qualquer coisa estranha volta ao padrão. Nunca lança. */
export function loadSession(langs: readonly string[], storage: Store | undefined = store()): Session {
  try {
    const o = JSON.parse(storage?.getItem(KEY) ?? 'null') as Partial<Session> | null
    if (!o || typeof o !== 'object') return DEFAULT_SESSION
    const mm = (f: 'margin' | 'bleed' | 'gap') => (typeof o[f] === 'number' && o[f]! >= LIMITS[f].min && o[f]! <= LIMITS[f].max ? o[f]! : LIMITS[f].def)
    return {
      text: typeof o.text === 'string' ? o.text.slice(0, MAX_TEXT) : '',
      lang: typeof o.lang === 'string' && langs.includes(o.lang) ? o.lang : DEFAULT_SESSION.lang,
      margin: mm('margin'),
      bleed: mm('bleed'),
      gap: mm('gap'),
      cutLines: o.cutLines === 'lines' || o.cutLines === 'none' ? o.cutLines : 'marks',
      withBack: o.withBack === true,
      guidePage: o.guidePage === true,
      playtest: o.playtest === true,
      skipBasics: o.skipBasics === true,
      listPage: o.listPage === true,
    }
  } catch {
    return DEFAULT_SESSION
  }
}

export function saveSession(s: Session, storage: Store | undefined = store()) {
  try {
    storage?.setItem(KEY, JSON.stringify({ ...s, text: s.text.slice(0, MAX_TEXT) }))
  } catch {
    /* modo privado / sem espaço: só não lembra */
  }
}

const isPrinting = (p: unknown): p is Printing => {
  const x = p as Printing
  return !!x && typeof x.id === 'string' && typeof x.oracleId === 'string' && typeof x.lang === 'string' && typeof x.printedName === 'string' && typeof x.set === 'string' &&
    Array.isArray(x.faces) && x.faces.length > 0 && x.faces.every((f) => f && typeof f.normal === 'string' && typeof f.large === 'string' && f.normal.startsWith('https://') && f.large.startsWith('https://'))
}

/** Artes escolhidas à mão (chave = idioma|nome|edição|número). */
export function loadPicks(storage: Store | undefined = store()): Map<string, Printing> {
  try {
    const a = JSON.parse(storage?.getItem(PICKS_KEY) ?? '[]') as unknown
    if (!Array.isArray(a)) return new Map()
    return new Map(a.filter((e): e is [string, Printing] => Array.isArray(e) && typeof e[0] === 'string' && isPrinting(e[1])).slice(-MAX_PICKS))
  } catch {
    return new Map()
  }
}

export function savePicks(picks: Map<string, Printing>, storage: Store | undefined = store()) {
  try {
    storage?.setItem(PICKS_KEY, JSON.stringify([...picks].slice(-MAX_PICKS)))
  } catch {
    /* só não lembra */
  }
}
