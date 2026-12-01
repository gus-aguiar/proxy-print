import type { BackChoice } from './backs'
import { backSlotFor, paginate, type FlipEdge, type Layout, type LayoutOptions, type Slot } from './layout'

export type CutLines = 'none' | 'marks' | 'lines'

/** 'end': todas as frentes e depois todos os versos (padrão). 'interleaved': frente, verso, frente… (duplex automático). */
export type BackOrder = 'end' | 'interleaved'

export interface PdfOptions extends LayoutOptions {
  cutLines: CutLines
  backOrder?: BackOrder
  back: BackChoice
  flip: FlipEdge
  /** Colour painted in the bleed area (behind the rounded corners). */
  bleedColor: [number, number, number]
}

export interface PlannedPage {
  side: 'front' | 'back'
  /** sheet number, 1-based */
  sheet: number
  slots: { slot: Slot; imageIndex: number }[]
}

/** Pure plan: which image goes in which slot on each page. */
export function planPages(imageCount: number, layout: Layout, back: BackChoice, flip: FlipEdge, order: BackOrder = 'end'): PlannedPage[] {
  const ids = Array.from({ length: imageCount }, (_, i) => i)
  const fronts: PlannedPage[] = paginate(ids, layout.perPage).map((chunk, p) => ({
    side: 'front',
    sheet: p + 1,
    slots: chunk.map((imageIndex, i) => ({ slot: layout.slots[i], imageIndex })),
  }))
  if (back.kind === 'none') return fronts
  const backs: PlannedPage[] = fronts.map((f) => ({
    side: 'back',
    sheet: f.sheet,
    slots: f.slots.map((s) => ({ slot: backSlotFor(s.slot, layout, flip), imageIndex: s.imageIndex })),
  }))
  return order === 'interleaved' ? fronts.flatMap((f, i) => [f, backs[i]]) : [...fronts, ...backs]
}

export type ImageBytes = { bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' }

export const DISCLAIMER = 'Proxy não oficial — uso pessoal, não vender. Magic: The Gathering © Wizards of the Coast. Imagens via Scryfall.'
