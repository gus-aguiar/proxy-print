import type { BackChoice } from './backs'
import { backRotates, backSlotFor, paginate, type FlipEdge, type Layout, type LayoutOptions, type Slot } from './layout'

export type CutLines = 'none' | 'marks' | 'lines'

/** 'end': todas as frentes e depois todos os versos (padrão). 'interleaved': frente, verso, frente… (duplex automático). */
export type BackOrder = 'end' | 'interleaved'

/** Impressoras que imprimem da última página para a primeira: inverte a ordem das frentes e/ou dos versos. */
export interface PageReverse {
  fronts?: boolean
  backs?: boolean
}

export interface PdfOptions extends LayoutOptions {
  cutLines: CutLines
  backOrder?: BackOrder
  back: BackChoice
  flip: FlipEdge
  /** Deprecated: a sangria agora é preenchida com a própria arte da carta. */
  bleedColor?: [number, number, number]
  /** Gira só a arte do verso 180° dentro de cada posição (independe da orientação). */
  rotateArt?: boolean
  /** Inverter a ordem das páginas de frente / de verso. */
  reverseFronts?: boolean
  reverseBacks?: boolean
  /** Ajuste fino de escala em % (100 = tamanho real), aplicado à página toda a partir do centro. */
  scale?: number
  /** Inclui a página do manual de frente e verso no início do PDF. */
  guidePage?: boolean
  /** Selo 'PLAYTEST' discreto no pé de cada frente. */
  playtest?: boolean
  /** Página final com a lista do deck, para conferir o corte. */
  deckList?: { qty: number; name: string; alt?: string }[]
  /** Cartas a imprimir. Sem isto, cada imagem é uma carta de face única. */
  items?: PrintItem[]
}

/** Uma carta física: a imagem da frente e, numa carta de duas faces, a imagem do verso. */
export interface PrintItem {
  front: number
  back?: number
}

export interface PlannedSlot {
  slot: Slot
  /** imagem a desenhar (frente, ou a face 2 de uma carta de duas faces) */
  imageIndex: number
  /** true = verso genérico (galeria/upload) */
  genericBack: boolean
  /** arte girada 180° (verso com orientação 'rot180') */
  rotate?: boolean
}

export interface PlannedPage {
  side: 'front' | 'back'
  /** sheet number, 1-based */
  sheet: number
  slots: PlannedSlot[]
}

/**
 * Plano puro: o que vai em cada posição de cada página.
 * Páginas de verso existem se houver verso genérico ou carta de duas faces; a face 2
 * vai na posição espelhada, exatamente atrás da face 1.
 */
export function planPages(items: PrintItem[] | number, layout: Layout, back: BackChoice, flip: FlipEdge, order: BackOrder = 'end', rotateArt = false, reverse: PageReverse = {}): PlannedPage[] {
  const list: PrintItem[] = typeof items === 'number' ? Array.from({ length: items }, (_, i) => ({ front: i })) : items
  const fronts = paginate(list, layout.perPage).map((chunk, p) => ({
    sheet: p + 1,
    chunk,
    page: {
      side: 'front' as const,
      sheet: p + 1,
      slots: chunk.map((it, i) => ({ slot: layout.slots[i], imageIndex: it.front, genericBack: false })),
    },
  }))
  const withBacks = back.kind !== 'none' || list.some((i) => i.back !== undefined)
  const rev = <T,>(a: T[], on?: boolean) => (on ? [...a].reverse() : a)
  if (!withBacks) return rev(fronts.map((f) => f.page), reverse.fronts)
  const backs: PlannedPage[] = fronts.map((f) => ({
    side: 'back',
    sheet: f.sheet,
    slots: f.chunk
      .map((it, i) => ({ slot: backSlotFor(layout.slots[i], layout, flip), imageIndex: it.back ?? it.front, genericBack: it.back === undefined, rotate: backRotates(flip) !== rotateArt }))
      // sem verso genérico, só as cartas de duas faces ganham verso
      .filter((s) => back.kind !== 'none' || !s.genericBack),
  }))
  const pages = fronts.map((f) => f.page)
  // duplex automático: a impressora casa frente/verso sozinha; a inversão vale para o bloco de folhas
  if (order === 'interleaved') return rev(pages.map((f, i) => [f, backs[i]]), reverse.fronts).flat()
  return [...rev(pages, reverse.fronts), ...rev(backs, reverse.backs)]
}

/** Retângulo (mm) para desenhar uma imagem de proporção iw:ih cobrindo a caixa (cover), centralizada. */
export function coverRect(box: { x: number; y: number; w: number; h: number }, iw: number, ih: number) {
  const k = Math.max(box.w / iw, box.h / ih)
  const w = iw * k
  const h = ih * k
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h }
}

/** Espaço livre (mm) abaixo da grade, onde o aviso cabe sem ser cortado pela impressora. */
export function footerSpace(layout: Layout, bleed: number): number {
  const bottom = Math.max(...layout.slots.map((s) => s.y + s.h)) + bleed
  return layout.pageH - bottom
}

export type ImageBytes = { bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' }

export const DISCLAIMER = 'Proxy não oficial — uso pessoal, não vender. Magic: The Gathering © Wizards of the Coast. Imagens via Scryfall.'

/** Espaço livre (mm) à esquerda da grade. */
export function sideSpace(layout: Layout, bleed: number): number {
  return Math.min(...layout.slots.map((s) => s.x)) - bleed
}

/** Selo de playtest, em mm: vertical na borda esquerda, no meio da altura (não cobre nome, arte, texto nem crédito do artista). */
export const PLAYTEST = { label: 'PLAYTEST', w: 13, h: 2.2, left: 0.35 }

/** Terrenos básicos (nome em inglês da Scryfall), para 'pular terrenos básicos'. */
const BASICS = new Set(['plains', 'island', 'swamp', 'mountain', 'forest', 'wastes'])
export const isBasicLand = (englishName: string) => BASICS.has(englishName.toLowerCase().replace(/^snow-covered /, ''))
