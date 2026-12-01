import { PDFDocument, rgb, StandardFonts, clip, endPath, popGraphicsState, pushGraphicsState, rectangle, type PDFImage, type PDFPage } from 'pdf-lib'
import type { BackChoice } from './backs'
import { MM, backSlotFor, computeLayout, paginate, type FlipEdge, type Layout, type LayoutOptions, type Slot } from './layout'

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

const pt = (mm: number) => mm * MM

function drawCutLines(page: PDFPage, layout: Layout, slots: Slot[], mode: CutLines) {
  if (mode === 'none' || slots.length === 0) return
  const xs = new Set<number>()
  const ys = new Set<number>()
  for (const s of slots) {
    xs.add(+s.x.toFixed(3)).add(+(s.x + s.w).toFixed(3))
    ys.add(+s.y.toFixed(3)).add(+(s.y + s.h).toFixed(3))
  }
  const color = rgb(0.45, 0.45, 0.45)
  const H = pt(layout.pageH)
  const W = pt(layout.pageW)
  const minX = Math.min(...slots.map((s) => s.x))
  const maxX = Math.max(...slots.map((s) => s.x + s.w))
  const minY = Math.min(...slots.map((s) => s.y))
  const maxY = Math.max(...slots.map((s) => s.y + s.h))
  for (const x of xs) {
    if (mode === 'lines') page.drawLine({ start: { x: pt(x), y: 0 }, end: { x: pt(x), y: H }, thickness: 0.25, color, dashArray: [3, 3] })
    else {
      page.drawLine({ start: { x: pt(x), y: H - pt(minY) + pt(2) }, end: { x: pt(x), y: H - pt(minY) + pt(7) }, thickness: 0.4, color })
      page.drawLine({ start: { x: pt(x), y: H - pt(maxY) - pt(2) }, end: { x: pt(x), y: H - pt(maxY) - pt(7) }, thickness: 0.4, color })
    }
  }
  for (const y of ys) {
    if (mode === 'lines') page.drawLine({ start: { x: 0, y: H - pt(y) }, end: { x: W, y: H - pt(y) }, thickness: 0.25, color, dashArray: [3, 3] })
    else {
      page.drawLine({ start: { x: pt(minX) - pt(2), y: H - pt(y) }, end: { x: pt(minX) - pt(7), y: H - pt(y) }, thickness: 0.4, color })
      page.drawLine({ start: { x: pt(maxX) + pt(2), y: H - pt(y) }, end: { x: pt(maxX) + pt(7), y: H - pt(y) }, thickness: 0.4, color })
    }
  }
}

export type ImageBytes = { bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' }

async function embed(doc: PDFDocument, img: ImageBytes): Promise<PDFImage> {
  const b = img.bytes
  if (b[0] === 0x89 && b[1] === 0x50) return doc.embedPng(b)
  if (b[0] === 0xff && b[1] === 0xd8) return doc.embedJpg(b)
  throw new Error('Imagem inválida (use PNG ou JPEG).')
}

export const DISCLAIMER = 'Proxy não oficial — uso pessoal, não vender. Magic: The Gathering © Wizards of the Coast. Imagens via Scryfall.'

/**
 * Builds the PDF. `images` are already-downloaded card faces in print order.
 */
export async function buildPdf(images: ImageBytes[], o: PdfOptions, onPage?: (done: number, total: number) => void): Promise<Uint8Array> {
  const layout = computeLayout(o)
  const doc = await PDFDocument.create()
  doc.setTitle('Proxies — uso pessoal')
  doc.setCreator('proxy-print')
  const small = await doc.embedFont(StandardFonts.Helvetica)
  const cache = new Map<number, PDFImage>()
  const backImg = o.back.kind === 'image' ? await embed(doc, o.back) : null
  const art = o.back.kind === 'image' ? o.back.artMm : undefined

  const plans = planPages(images.length, layout, o.back, o.flip, o.backOrder)
  let pageNo = 0
  for (const plan of plans) {
    const page = doc.addPage([pt(layout.pageW), pt(layout.pageH)])
    for (const { slot: s, imageIndex } of plan.slots) {
      const bx = pt(s.x - o.bleed)
      const by = pt(layout.pageH - s.y - s.h - o.bleed)
      const bw = pt(s.w + 2 * o.bleed)
      const bh = pt(s.h + 2 * o.bleed)
      const box = { x: pt(s.x), y: pt(layout.pageH - s.y - s.h), width: pt(s.w), height: pt(s.h) }
      if (plan.side === 'front') {
        if (o.bleed > 0) page.drawRectangle({ x: bx, y: by, width: bw, height: bh, color: rgb(...o.bleedColor) })
        let img = cache.get(imageIndex)
        if (!img) cache.set(imageIndex, (img = await embed(doc, images[imageIndex])))
        page.drawImage(img, box)
      } else if (backImg && art) {
        // arte maior que carta+sangria: centraliza e recorta exatamente na sangria escolhida
        page.pushOperators(pushGraphicsState(), rectangle(bx, by, bw, bh), clip(), endPath())
        page.drawImage(backImg, { x: box.x + (box.width - pt(art.w)) / 2, y: box.y + (box.height - pt(art.h)) / 2, width: pt(art.w), height: pt(art.h) })
        page.pushOperators(popGraphicsState())
      } else if (backImg) {
        page.drawImage(backImg, { x: bx, y: by, width: bw, height: bh })
      }
    }
    drawCutLines(page, layout, plan.slots.map((p) => p.slot), o.cutLines)
    if (plan.side === 'front') {
      const size = 6
      const w = small.widthOfTextAtSize(DISCLAIMER, size)
      page.drawText(DISCLAIMER, { x: (pt(layout.pageW) - w) / 2, y: pt(Math.min(3, o.margin / 2)) , size, font: small, color: rgb(0.4, 0.4, 0.4) })
    }
    onPage?.(++pageNo, plans.length)
  }
  return doc.save({ useObjectStreams: true })
}
