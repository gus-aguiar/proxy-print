import { t } from './i18n'
export const MM = 72 / 25.4 // PDF points per millimetre

export const PAPERS = {
  a4: { label: 'A4', w: 210, h: 297 },
  letter: { label: 'Carta (Letter)', w: 215.9, h: 279.4 },
} as const
export type PaperId = keyof typeof PAPERS

export const CARD_W = 63
export const CARD_H = 88

/**
 * Onde cada verso vai na página de verso (a impressora/virada de cada um é diferente):
 * - 'long': espelha pela borda longa (vira de lado, como livro) — padrão.
 * - 'short': espelha pela borda curta (vira para cima, como bloco).
 * - 'none': mesma posição da frente, sem espelhar.
 * - 'rot180': página de verso inteira girada 180° (posição e arte).
 */
export type FlipEdge = 'long' | 'short' | 'none' | 'rot180'
export const BACK_ORIENTS: { id: FlipEdge; label: string }[] = [
  { id: 'long', label: 'Espelhar pela borda longa' },
  { id: 'short', label: 'Espelhar pela borda curta' },
  { id: 'none', label: 'Sem espelhar' },
  { id: 'rot180', label: 'Girar 180°' },
]
/** Na opção 'rot180' a arte do verso também gira 180°. */
export const backRotates = (flip: FlipEdge) => flip === 'rot180'

export interface LayoutOptions {
  paper: PaperId
  /** Minimum page margin in mm (grid is centred inside it). */
  margin: number
  /** Bleed in mm added around every card (image is scaled to cover it). */
  bleed: number
  /** Extra gap in mm between neighbouring cards (outside the bleed). */
  gap: number
}

/** A slot in millimetres, origin at the TOP-LEFT of the page. Trim box = the 63x88 card. */
export interface Slot {
  index: number
  row: number
  col: number
  x: number
  y: number
  w: number
  h: number
}

export interface Layout {
  pageW: number
  pageH: number
  cols: number
  rows: number
  perPage: number
  slots: Slot[]
}

export function computeLayout(o: LayoutOptions): Layout {
  const { w: pageW, h: pageH } = PAPERS[o.paper]
  const cellW = CARD_W + 2 * o.bleed
  const cellH = CARD_H + 2 * o.bleed
  const fit = (avail: number, cell: number) => Math.max(0, Math.floor((avail + o.gap) / (cell + o.gap) + 1e-9))
  const cols = fit(pageW - 2 * o.margin, cellW)
  const rows = fit(pageH - 2 * o.margin, cellH)
  if (cols < 1 || rows < 1) throw new Error(t('Margens/sangria grandes demais: nenhuma carta cabe na página.', 'Margins/bleed too large: no card fits on the page.'))
  const gridW = cols * cellW + (cols - 1) * o.gap
  const gridH = rows * cellH + (rows - 1) * o.gap
  const x0 = (pageW - gridW) / 2
  const y0 = (pageH - gridH) / 2
  const slots: Slot[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      slots.push({
        index: r * cols + c,
        row: r,
        col: c,
        x: x0 + c * (cellW + o.gap) + o.bleed,
        y: y0 + r * (cellH + o.gap) + o.bleed,
        w: CARD_W,
        h: CARD_H,
      })
  return { pageW, pageH, cols, rows, perPage: cols * rows, slots }
}

/**
 * Where the back of `front` must be drawn on the back page so that, after a
 * duplex print, it lands exactly behind the front.
 * - long-edge flip (padrão, retrato): mirror horizontally.
 * - short-edge flip: mirror vertically.
 */
export function backSlotFor(front: Slot, layout: Layout, flip: FlipEdge): Slot {
  if (flip === 'none') return { ...front }
  if (flip === 'long') {
    return { ...front, col: layout.cols - 1 - front.col, x: layout.pageW - front.x - front.w }
  }
  if (flip === 'rot180')
    return { ...front, col: layout.cols - 1 - front.col, row: layout.rows - 1 - front.row, x: layout.pageW - front.x - front.w, y: layout.pageH - front.y - front.h }
  return { ...front, row: layout.rows - 1 - front.row, y: layout.pageH - front.y - front.h }
}

export function paginate<T>(items: T[], perPage: number): T[][] {
  const pages: T[][] = []
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage))
  return pages
}

export const LIMITS = {
  margin: { min: 3, max: 30, def: 5 },
  bleed: { min: 0, max: 3, def: 0 },
  gap: { min: 0, max: 10, def: 0 },
  scale: { min: 95, max: 105, def: 100 },
} as const

/** Normaliza o valor de um campo em mm: vazio/inválido volta ao padrão; fora da faixa é limitado. */
export function clampMm(field: keyof typeof LIMITS, raw: string | number): number {
  const l = LIMITS[field]
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'))
  if (!Number.isFinite(n)) return l.def
  return Math.min(l.max, Math.max(l.min, Math.round(n * (field === 'scale' ? 10 : 2)) / (field === 'scale' ? 10 : 2)))
}
