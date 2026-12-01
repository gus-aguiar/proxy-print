import { BACK_ORIENTS, LIMITS, PAPERS, type FlipEdge, type PaperId } from './layout'
import type { BackOrder } from './plan'

/** Opções de impressão lembradas por navegador (uma impressora por aparelho, na prática). */
export interface PrintPrefs {
  paper: PaperId
  flip: FlipEdge
  rotateArt: boolean
  backOrder: BackOrder
  reverseFronts: boolean
  reverseBacks: boolean
  scale: number
}

export const DEFAULT_PREFS: PrintPrefs = { paper: 'a4', flip: 'long', rotateArt: false, backOrder: 'end', reverseFronts: false, reverseBacks: false, scale: LIMITS.scale.def }
const KEY = 'proxy-print:print-prefs:v1'

/** Lê e valida; qualquer coisa estranha volta ao padrão campo a campo. Nunca lança. */
export function loadPrefs(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): { prefs: PrintPrefs; saved: boolean } {
  try {
    const raw = storage?.getItem(KEY)
    if (!raw) return { prefs: DEFAULT_PREFS, saved: false }
    const o = JSON.parse(raw) as Partial<PrintPrefs>
    const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d)
    const prefs: PrintPrefs = {
      paper: o.paper && o.paper in PAPERS ? o.paper : DEFAULT_PREFS.paper,
      flip: BACK_ORIENTS.some((b) => b.id === o.flip) ? o.flip! : DEFAULT_PREFS.flip,
      rotateArt: bool(o.rotateArt, false),
      backOrder: o.backOrder === 'interleaved' ? 'interleaved' : 'end',
      reverseFronts: bool(o.reverseFronts, false),
      reverseBacks: bool(o.reverseBacks, false),
      scale: typeof o.scale === 'number' && o.scale >= LIMITS.scale.min && o.scale <= LIMITS.scale.max ? o.scale : LIMITS.scale.def,
    }
    return { prefs, saved: true }
  } catch {
    return { prefs: DEFAULT_PREFS, saved: false }
  }
}

export const isDefault = (p: PrintPrefs) => (Object.keys(DEFAULT_PREFS) as (keyof PrintPrefs)[]).every((k) => p[k] === DEFAULT_PREFS[k])

/** Salva (ou apaga, se for tudo padrão). Devolve se ficou algo salvo. Nunca lança. */
export function savePrefs(p: PrintPrefs, storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.localStorage): boolean {
  try {
    if (isDefault(p)) {
      storage?.removeItem(KEY)
      return false
    }
    storage?.setItem(KEY, JSON.stringify(p))
    return true
  } catch {
    return false
  }
}

export function clearPrefs(storage: Pick<Storage, 'removeItem'> | undefined = globalThis.localStorage) {
  try {
    storage?.removeItem(KEY)
  } catch {
    /* modo privado / bloqueado: nada a fazer */
  }
}
