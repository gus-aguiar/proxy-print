import { PDFDocument, rgb, degrees, StandardFonts, type PDFImage, type PDFPage, type PDFFont } from 'pdf-lib'
import { BACK_PRESETS, type BackChoice, type BackPreset } from './backs'
import { MM, backSlotFor, computeLayout, paginate, type FlipEdge, type Layout, type LayoutOptions, type Slot } from './layout'

export type CutLines = 'none' | 'marks' | 'lines'

export interface PdfOptions extends LayoutOptions {
  cutLines: CutLines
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

/** Pure plan: which image goes in which slot, front followed by its back. */
export function planPages(imageCount: number, layout: Layout, back: BackChoice, flip: FlipEdge): PlannedPage[] {
  const ids = Array.from({ length: imageCount }, (_, i) => i)
  const out: PlannedPage[] = []
  paginate(ids, layout.perPage).forEach((chunk, p) => {
    const front = chunk.map((imageIndex, i) => ({ slot: layout.slots[i], imageIndex }))
    out.push({ side: 'front', sheet: p + 1, slots: front })
    if (back.kind !== 'none')
      out.push({
        side: 'back',
        sheet: p + 1,
        slots: front.map((f) => ({ slot: backSlotFor(f.slot, layout, flip), imageIndex: f.imageIndex })),
      })
  })
  return out
}

const pt = (mm: number) => mm * MM

function drawPreset(page: PDFPage, s: Slot, bleed: number, pageH: number, p: BackPreset, font: PDFFont) {
  const x = pt(s.x - bleed)
  const y = pt(pageH - s.y - s.h - bleed)
  const w = pt(s.w + 2 * bleed)
  const h = pt(s.h + 2 * bleed)
  const ink = rgb(...p.ink)
  page.drawRectangle({ x, y, width: w, height: h, color: rgb(...p.bg) })
  const tx = pt(s.x)
  const ty = pt(pageH - s.y - s.h)
  const tw = pt(s.w)
  const th = pt(s.h)
  if (p.pattern === 'diagonal') {
    for (let d = -th; d < tw; d += pt(5))
      page.drawLine({ start: { x: tx + Math.max(d, 0), y: ty + Math.max(-d, 0) }, end: { x: tx + Math.min(d + th, tw), y: ty + Math.min(th, tw - d) }, thickness: 0.6, color: ink, opacity: 0.35 })
  } else if (p.pattern === 'dots') {
    for (let i = pt(4); i < tw; i += pt(5)) for (let j = pt(4); j < th; j += pt(5)) page.drawCircle({ x: tx + i, y: ty + j, size: 0.9, color: ink, opacity: 0.45 })
  }
  if (p.pattern !== 'plain') {
    page.drawRectangle({ x: tx + pt(3.5), y: ty + pt(3.5), width: tw - pt(7), height: th - pt(7), borderColor: ink, borderWidth: 1.2 })
    page.drawRectangle({ x: tx + pt(5), y: ty + pt(5), width: tw - pt(10), height: th - pt(10), borderColor: ink, borderWidth: 0.4 })
  }
  const label = 'PROXY'
  const size = 16
  const lw = font.widthOfTextAtSize(label, size)
  page.drawText(label, { x: tx + tw / 2 + size / 2.8, y: ty + th / 2 - lw / 2, size, font, color: ink, rotate: degrees(90) })
}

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
export async function buildPdf(images: ImageBytes[], o: PdfOptions): Promise<Uint8Array> {
  const layout = computeLayout(o)
  const doc = await PDFDocument.create()
  doc.setTitle('Proxies — uso pessoal')
  doc.setCreator('proxy-print')
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const small = await doc.embedFont(StandardFonts.Helvetica)
  const cache = new Map<number, PDFImage>()
  const backImg = o.back.kind === 'image' ? await embed(doc, o.back) : null
  const back = o.back
  const preset = back.kind === 'preset' ? (BACK_PRESETS.find((p) => p.id === back.presetId) ?? BACK_PRESETS[0]) : null

  for (const plan of planPages(images.length, layout, o.back, o.flip)) {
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
      } else if (backImg) {
        page.drawImage(backImg, { x: bx, y: by, width: bw, height: bh })
      } else if (preset) {
        drawPreset(page, s, o.bleed, layout.pageH, preset, font)
      }
    }
    drawCutLines(page, layout, plan.slots.map((p) => p.slot), o.cutLines)
    if (plan.side === 'front') {
      const size = 6
      const w = small.widthOfTextAtSize(DISCLAIMER, size)
      page.drawText(DISCLAIMER, { x: (pt(layout.pageW) - w) / 2, y: pt(Math.min(3, o.margin / 2)) , size, font: small, color: rgb(0.4, 0.4, 0.4) })
    }
  }
  return doc.save()
}
