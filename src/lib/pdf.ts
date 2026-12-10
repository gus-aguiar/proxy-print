import { PDFDocument, concatTransformationMatrix, degrees, rgb, StandardFonts, clip, endPath, popGraphicsState, pushGraphicsState, rectangle, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib'
import { beginScale, endScale } from './scale'
import { drawGuidePage, pageRanges } from './guide'
import { MM, computeLayout, type Layout, type Slot } from './layout'

import { DISCLAIMER, PLAYTEST, coverRect, footerSpace, sideSpace, planPages, type CutLines, type ImageBytes, type PdfOptions } from './plan'
export * from './plan'

const pt = (mm: number) => mm * MM

/** Onde imprimir o aviso: no maior espaço livre (rodapé ou lateral), centralizado nele. */
export function disclaimerSpot(layout: Layout, bleed: number): { where: 'bottom' | 'side'; at: number; size: number } {
  const bottom = footerSpace(layout, bleed)
  const side = sideSpace(layout, bleed)
  const room = Math.max(bottom, side)
  // fonte de 6 pt (~2,1 mm); com pouco espaço cai para 5 pt
  const size = room >= 6 ? 6 : 5
  return bottom >= 6 || bottom >= side ? { where: 'bottom', at: bottom / 2, size } : { where: 'side', at: side / 2, size }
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


async function embed(doc: PDFDocument, img: ImageBytes): Promise<PDFImage> {
  const b = img.bytes
  if (b[0] === 0x89 && b[1] === 0x50) return doc.embedPng(b)
  if (b[0] === 0xff && b[1] === 0xd8) return doc.embedJpg(b)
  throw new Error('Imagem inválida (use PNG ou JPEG).')
}


/**
 * Builds the PDF. `images` are already-downloaded card faces in print order.
 */
export async function buildPdf(images: ImageBytes[], o: PdfOptions, onPage?: (done: number, total: number) => void): Promise<Uint8Array> {
  const layout = computeLayout(o)
  const doc = await PDFDocument.create()
  doc.setTitle('Proxies — uso pessoal')
  doc.setCreator('proxy-print')
  const small = await doc.embedFont(StandardFonts.Helvetica)
  const bold = o.playtest ? await doc.embedFont(StandardFonts.HelveticaBold) : null
  const cache = new Map<number, PDFImage>()
  const backImg = o.back.kind === 'image' ? await embed(doc, o.back) : null
  const art = o.back.kind === 'image' ? o.back.artMm : undefined

  const plans = planPages(o.items ?? images.length, layout, o.back, o.flip, o.backOrder, o.rotateArt, { fronts: o.reverseFronts, backs: o.reverseBacks })
  doc.setSubject(DISCLAIMER)
  const spot = disclaimerSpot(layout, o.bleed)
  let pageNo = 0
  const hasBacks = plans.some((p) => p.side === 'back')
  // manual só faz sentido com verso
  if (o.guidePage && hasBacks) {
    // manual na 1ª folha; no duplex automático ganha uma página em branco para não desalinhar frente/verso
    const order = o.backOrder ?? 'end'
    const extra = hasBacks && order === 'interleaved' ? 2 : 1
    drawGuidePage(doc.addPage([pt(layout.pageW), pt(layout.pageH)]), layout, o.flip, order, !!o.rotateArt, pageRanges(plans, extra), small, await doc.embedFont(StandardFonts.HelveticaBold))
    if (extra === 2) doc.addPage([pt(layout.pageW), pt(layout.pageH)])
  }
  for (const plan of plans) {
    const page = doc.addPage([pt(layout.pageW), pt(layout.pageH)])
    beginScale(page, layout, o.scale)
    for (const { slot: s, imageIndex, genericBack, rotate } of plan.slots) {
      if (rotate) {
        // gira a célula inteira 180° em torno do centro da carta
        const cx = pt(s.x + s.w / 2)
        const cy = pt(layout.pageH - s.y - s.h / 2)
        page.pushOperators(pushGraphicsState(), concatTransformationMatrix(-1, 0, 0, -1, 2 * cx, 2 * cy))
      }
      const bx = pt(s.x - o.bleed)
      const by = pt(layout.pageH - s.y - s.h - o.bleed)
      const bw = pt(s.w + 2 * o.bleed)
      const bh = pt(s.h + 2 * o.bleed)
      const box = { x: pt(s.x), y: pt(layout.pageH - s.y - s.h), width: pt(s.w), height: pt(s.h) }
      if (!genericBack) {
        let img = cache.get(imageIndex)
        if (!img) cache.set(imageIndex, (img = await embed(doc, images[imageIndex])))
        // sangria = a própria arte ampliada por trás: a borda da carta continua até o corte
        // (sem faixa preta em carta de borda branca/prata) e preenche os cantos arredondados.
        if (o.bleed > 0) page.drawImage(img, { x: bx, y: by, width: bw, height: bh })
        page.drawImage(img, box)
        if (bold) {
          // selo discreto: vertical na borda esquerda (gira 90°), pílula clara semitransparente
          const w = pt(PLAYTEST.w), h = pt(PLAYTEST.h)
          const x = box.x + pt(PLAYTEST.left) + h, y = box.y + (box.height - w) / 2
          page.drawRectangle({ x, y, width: w, height: h, rotate: degrees(90), color: rgb(1, 1, 1), opacity: 0.8, borderColor: rgb(0.25, 0.15, 0.45), borderWidth: 0.3, borderOpacity: 0.6 })
          const size = 4.2, tw = bold.widthOfTextAtSize(PLAYTEST.label, size)
          page.drawText(PLAYTEST.label, { x: x - (h - size * 0.72) / 2, y: y + (w - tw) / 2, size, font: bold, rotate: degrees(90), color: rgb(0.25, 0.15, 0.45) })
        }
      } else if (backImg) {
        // arte pronta (69x94 mm) centralizada; upload em "cover" (sem distorcer). Recorte na sangria.
        const r = art
          ? { x: box.x + (box.width - pt(art.w)) / 2, y: box.y + (box.height - pt(art.h)) / 2, w: pt(art.w), h: pt(art.h) }
          : coverRect({ x: bx, y: by, w: bw, h: bh }, backImg.width, backImg.height)
        page.pushOperators(pushGraphicsState(), rectangle(bx, by, bw, bh), clip(), endPath())
        page.drawImage(backImg, { x: r.x, y: r.y, width: r.w, height: r.h })
        page.pushOperators(popGraphicsState())
      }
      if (rotate) page.pushOperators(popGraphicsState())
    }
    drawCutLines(page, layout, plan.slots.map((p) => p.slot), o.cutLines)
    // aviso sempre impresso: no rodapé ou, se não couber, na lateral (girado), no centro do maior espaço livre
    if (plan.side === 'front') {
      const size = spot.size
      const w = small.widthOfTextAtSize(DISCLAIMER, size)
      if (spot.where === 'bottom')
        page.drawText(DISCLAIMER, { x: (pt(layout.pageW) - w) / 2, y: pt(spot.at) - size / 3, size, font: small, color: rgb(0.4, 0.4, 0.4) })
      else
        page.drawText(DISCLAIMER, { x: pt(spot.at) + size / 3, y: (pt(layout.pageH) - w) / 2, size, font: small, color: rgb(0.4, 0.4, 0.4), rotate: degrees(90) })
    }
    endScale(page, o.scale)
    onPage?.(++pageNo, plans.length)
  }
  if (o.deckList?.length) drawListPage(doc.addPage([pt(layout.pageW), pt(layout.pageH)]), layout, o.deckList, small, await doc.embedFont(StandardFonts.HelveticaBold))
  return doc.save({ useObjectStreams: true })
}

/** Página final: quantidade e nome de cada carta impressa, e o total, para conferir depois do corte. */
function drawListPage(page: PDFPage, layout: Layout, list: { qty: number; name: string; alt?: string }[], font: PDFFont, bold: PDFFont) {
  const W = pt(layout.pageW), H = pt(layout.pageH), m = pt(15)
  const ink = rgb(0.12, 0.08, 0.2), mute = rgb(0.4, 0.4, 0.45)
  const total = list.reduce((n, e) => n + e.qty, 0)
  page.drawText(LIST_TITLE, { x: m, y: H - m - 14, size: 14, font: bold, color: ink })
  page.drawText(`${total} ${total === 1 ? 'carta' : 'cartas'} · ${list.length} ${list.length === 1 ? 'nome' : 'nomes'} / ${total} ${total === 1 ? 'card' : 'cards'} · ${list.length} ${list.length === 1 ? 'name' : 'names'}`, { x: m, y: H - m - 30, size: 9, font, color: mute })
  const size = 9, lh = 13, top = H - m - 52, rows = Math.max(1, Math.floor((top - m) / lh))
  const cols = Math.min(3, Math.ceil(list.length / rows)), colW = (W - 2 * m) / Math.max(1, cols)
  list.slice(0, rows * 3).forEach((e, i) => {
    const c = Math.floor(i / rows), r = i % rows, x = m + c * colW, y = top - r * lh
    page.drawRectangle({ x, y: y - 1.5, width: 7, height: 7, borderColor: mute, borderWidth: 0.5 })
    page.drawText(String(e.qty), { x: x + 12, y, size, font: bold, color: ink })
    // Helvetica só tem latim: nome impresso em outro alfabeto cai para o nome em inglês
    const ok = (t: string) => { try { font.widthOfTextAtSize(t, size); return true } catch { return false } }
    const full = ok(e.name) ? e.name : e.alt && ok(e.alt) ? e.alt : e.name.replace(/[^\x20-\x7e]/g, '?')
    let name = full
    while (name.length > 3 && font.widthOfTextAtSize(name, size) > colW - 36) name = name.slice(0, -2)
    page.drawText(name === full ? name : name + '…', { x: x + 28, y, size, font, color: ink })
  })
  if (list.length > rows * 3) page.drawText(`+${list.length - rows * 3}`, { x: m, y: m, size, font, color: mute })
}
const LIST_TITLE = 'Lista do deck / Deck list'
