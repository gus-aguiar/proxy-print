import { PDFDocument, degrees, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib'
import { MM, backRotates, backSlotFor, computeLayout, type FlipEdge, type Layout, type LayoutOptions } from './layout'
import type { BackOrder } from './plan'
import { guideSteps, type PageRanges } from './guideText'
export * from './guideText'

import { beginScale, endScale } from './scale'

const pt = (mm: number) => mm * MM

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = []
  let cur = ''
  for (const w of text.split(' ')) {
    const t = cur ? `${cur} ${w}` : w
    if (font.widthOfTextAtSize(t, size) > width && cur) {
      lines.push(cur)
      cur = w
    } else cur = t
  }
  if (cur) lines.push(cur)
  return lines
}

const INK = rgb(0.15, 0.12, 0.2)
const MUTE = rgb(0.45, 0.42, 0.5)
const ACCENT = rgb(0.43, 0.16, 0.85)

/** Folha esquematizada (retrato) com "F" e a seta da virada, em pontos PDF; (x,y) = canto inferior esquerdo. */
function drawSheet(page: PDFPage, x: number, y: number, w: number, h: number, label: string, font: PDFFont, faded = false) {
  page.drawRectangle({ x, y, width: w, height: h, borderColor: faded ? MUTE : INK, borderWidth: 1.2, color: rgb(1, 1, 1), opacity: 1 })
  page.drawText(label, { x: x + w / 2 - font.widthOfTextAtSize(label, 22) / 2, y: y + h / 2 - 8, size: 22, font, color: faded ? MUTE : INK })
}

/** Desenha a página do manual (A4/Letter, retrato). */
export function drawGuidePage(page: PDFPage, layout: Layout, flip: FlipEdge, order: BackOrder, rotateArt: boolean, r: PageRanges, font: PDFFont, bold: PDFFont) {
  const W = pt(layout.pageW)
  const H = pt(layout.pageH)
  const m = pt(18)
  let y = H - m
  page.drawText('Como imprimir frente e verso', { x: m, y: y - 20, size: 20, font: bold, color: INK })
  y -= 40
  page.drawText('Página opcional: leia, depois pule na hora de imprimir as cartas.', { x: m, y, size: 9, font, color: MUTE })
  y -= 26

  // ilustração: borda longa x borda curta, a escolhida em destaque
  const boxW = (W - 2 * m - pt(8)) / 2
  const boxH = pt(52)
  for (const [i, edge] of (['long', 'short'] as const).entries()) {
    const bx = m + i * (boxW + pt(8))
    const on = edge === flip
    page.drawRectangle({ x: bx, y: y - boxH, width: boxW, height: boxH, borderColor: on ? ACCENT : MUTE, borderWidth: on ? 2 : 0.6, color: on ? rgb(0.96, 0.94, 1) : rgb(1, 1, 1) })
    const title = `${edge === 'long' ? 'Borda longa' : 'Borda curta'}${on ? '  (a sua escolha)' : ''}`
    page.drawText(title, { x: bx + 8, y: y - 16, size: 10, font: bold, color: on ? ACCENT : INK })
    const sw = pt(18)
    const sh = pt(25)
    const sy = y - boxH + pt(6)
    const s1 = bx + pt(10)
    const s2 = bx + boxW - pt(10) - sw
    drawSheet(page, s1, sy, sw, sh, 'F', bold)
    drawSheet(page, s2, sy, sw, sh, 'V', bold)
    // eixo da virada
    if (edge === 'long') page.drawLine({ start: { x: s1 + sw / 2, y: sy - 4 }, end: { x: s1 + sw / 2, y: sy + sh + 4 }, thickness: 1, color: ACCENT, dashArray: [3, 2] })
    else page.drawLine({ start: { x: s1 - 4, y: sy + sh / 2 }, end: { x: s1 + sw + 4, y: sy + sh / 2 }, thickness: 1, color: ACCENT, dashArray: [3, 2] })
    // seta
    const ay = sy + sh / 2
    page.drawLine({ start: { x: s1 + sw + 6, y: ay }, end: { x: s2 - 6, y: ay }, thickness: 1.5, color: ACCENT })
    page.drawLine({ start: { x: s2 - 12, y: ay + 5 }, end: { x: s2 - 6, y: ay }, thickness: 1.5, color: ACCENT })
    page.drawLine({ start: { x: s2 - 12, y: ay - 5 }, end: { x: s2 - 6, y: ay }, thickness: 1.5, color: ACCENT })
    const cap = edge === 'long' ? 'vira de lado, como livro' : 'vira para cima, como bloco'
    page.drawText(cap, { x: bx + 8, y: y - 28, size: 8, font, color: MUTE })
  }
  y -= boxH + 22

  page.drawText('Passo a passo', { x: m, y, size: 12, font: bold, color: INK })
  y -= 18
  const steps = guideSteps(flip, order, r, rotateArt)
  for (const [i, s] of steps.entries()) {
    page.drawCircle({ x: m + 7, y: y + 3, size: 7, color: ACCENT })
    page.drawText(String(i + 1), { x: m + 7 - bold.widthOfTextAtSize(String(i + 1), 8) / 2, y: y, size: 8, font: bold, color: rgb(1, 1, 1) })
    for (const line of wrap(s, font, 10, W - 2 * m - 24)) {
      page.drawText(line, { x: m + 22, y, size: 10, font, color: INK })
      y -= 14
    }
    y -= 6
  }
  y -= 4
  const tip = 'Dica: imprima as cartas em papel de 180 g ou mais. Papel fino deixa o verso aparecer.'
  for (const line of wrap(tip, font, 9, W - 2 * m)) {
    page.drawText(line, { x: m, y, size: 9, font, color: MUTE })
    y -= 12
  }
}

function cross(page: PDFPage, cx: number, cy: number, len: number, color = INK) {
  page.drawLine({ start: { x: cx - len, y: cy }, end: { x: cx + len, y: cy }, thickness: 0.5, color })
  page.drawLine({ start: { x: cx, y: cy - len }, end: { x: cx, y: cy + len }, thickness: 0.5, color })
}

/** Seta "ESTE LADO PARA CIMA" acima de (cx, y); girada 180° em torno do centro da carta quando a arte gira. */
function upArrow(page: PDFPage, cx: number, y: number, rotated: boolean, font: PDFFont) {
  const k = rotated ? -1 : 1
  const cy = y - pt(14) // centro da carta
  const at = (dx: number, dy: number) => ({ x: cx + k * dx, y: cy + k * (y - cy + dy) })
  page.drawLine({ start: at(0, 0), end: at(0, pt(18)), thickness: 1.5, color: ACCENT })
  page.drawLine({ start: at(-pt(4), pt(13)), end: at(0, pt(18)), thickness: 1.5, color: ACCENT })
  page.drawLine({ start: at(pt(4), pt(13)), end: at(0, pt(18)), thickness: 1.5, color: ACCENT })
  const t = 'ESTE LADO PARA CIMA'
  const w = font.widthOfTextAtSize(t, 6)
  const p = at(-w / 2, pt(20))
  page.drawText(t, { x: p.x, y: p.y, size: 6, font, color: ACCENT, rotate: degrees(rotated ? 180 : 0) })
}

/** Texto centrado na carta, deslocado `dy` do centro; girado 180° junto com a arte. */
function cardText(page: PDFPage, cx: number, cy: number, dy: number, t: string, size: number, rotated: boolean, font: PDFFont) {
  const w = font.widthOfTextAtSize(t, size)
  if (!rotated) page.drawText(t, { x: cx - w / 2, y: cy + dy, size, font, color: ACCENT })
  else page.drawText(t, { x: cx + w / 2, y: cy - dy, size, font, color: ACCENT, rotate: degrees(180) })
}

/** Régua de calibração em mm (100 mm, marca a cada 1 mm, número a cada 10 mm). (x,y) = início, em pontos. */
function ruler(page: PDFPage, x: number, y: number, len: number, font: PDFFont) {
  const P = (a: number, b: number) => ({ x: x + a, y: y + b })
  page.drawLine({ start: P(0, 0), end: P(pt(len), 0), thickness: 0.5, color: INK })
  for (let k = 0; k <= len; k++) {
    const t = k % 10 === 0 ? pt(4) : k % 5 === 0 ? pt(2.5) : pt(1.5)
    page.drawLine({ start: P(pt(k), 0), end: P(pt(k), t), thickness: 0.3, color: INK })
    if (k % 10 === 0) page.drawText(String(k), { ...P(pt(k) - 2, pt(5)), size: 6, font, color: INK })
  }
}

/** Opção de verso e posição (na página de verso, sem transformação) onde o nome dela é impresso. */
function orientLabelSlot(layout: Layout, flip: FlipEdge) {
  return backSlotFor(layout.slots[0], layout, flip)
}

/**
 * Folha de teste. Página 1 (frente): cartas numeradas com seta para cima, cruzes e régua de 100 mm.
 * Página 2 (verso, impressa sem espelhar): cruzes no lugar escolhido e, em cada canto, o nome de uma
 * orientação — a que aparecer atrás da carta 1 é a certa para esta impressora.
 */
export async function buildTestSheet(o: LayoutOptions & { flip: FlipEdge; scale?: number; rotateArt?: boolean; reverseFronts?: boolean; reverseBacks?: boolean; order?: BackOrder; sheets?: number }): Promise<Uint8Array> {
  const layout = computeLayout(o)
  const doc = await PDFDocument.create()
  doc.setTitle('Folha de teste frente e verso')
  doc.setCreator('proxy-print')
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const H = pt(layout.pageH)
  const W = pt(layout.pageW)
  const scale = o.scale ?? 100
  const orients: FlipEdge[] = ['long', 'short', 'none', 'rot180']
  const names: Record<FlipEdge, string> = { long: 'ESPELHAR BORDA LONGA', short: 'ESPELHAR BORDA CURTA', none: 'SEM ESPELHAR', rot180: 'GIRAR 180°' }
  // 2+ folhas (P1, P2…) na mesma ordem que o PDF do deck usaria, para conferir o casamento frente/verso
  const n = Math.max(2, o.sheets ?? 2)
  const nums = Array.from({ length: n }, (_, i) => i + 1)
  const rev = <T,>(a: T[], on?: boolean) => (on ? [...a].reverse() : a)
  const seq: { side: 'front' | 'back'; sheet: number }[] =
    o.order === 'interleaved'
      ? rev(nums.map((k) => [{ side: 'front' as const, sheet: k }, { side: 'back' as const, sheet: k }]), o.reverseFronts).flat()
      : [...rev(nums.map((k) => ({ side: 'front' as const, sheet: k })), o.reverseFronts), ...rev(nums.map((k) => ({ side: 'back' as const, sheet: k })), o.reverseBacks)]
  const artRot = backRotates(o.flip) !== !!o.rotateArt
  for (const [pi, { side, sheet }] of seq.entries()) {
    const page = doc.addPage([W, H])
    beginScale(page, layout, scale)
    for (const s0 of layout.slots) {
      const s = side === 'front' ? s0 : backSlotFor(s0, layout, o.flip)
      const x = pt(s.x)
      const y = H - pt(s.y + s.h)
      const cx = x + pt(s.w) / 2
      const cy = y + pt(s.h) / 2
      page.drawRectangle({ x, y, width: pt(s.w), height: pt(s.h), borderColor: MUTE, borderWidth: 0.4 })
      if (side === 'front') {
        cross(page, cx, cy, pt(8))
        page.drawText(String(s0.index + 1), { x: x + 6, y: y + pt(s.h) - 22, size: 20, font: bold, color: INK })
        const pl = `P${sheet}`
        page.drawText(pl, { x: x + pt(s.w) - 6 - bold.widthOfTextAtSize(pl, 26), y: y + 8, size: 26, font: bold, color: INK })
        // seta para cima
        page.drawLine({ start: { x: cx, y: cy + pt(14) }, end: { x: cx, y: cy + pt(30) }, thickness: 1.5, color: INK })
        page.drawLine({ start: { x: cx - pt(4), y: cy + pt(25) }, end: { x: cx, y: cy + pt(30) }, thickness: 1.5, color: INK })
        page.drawLine({ start: { x: cx + pt(4), y: cy + pt(25) }, end: { x: cx, y: cy + pt(30) }, thickness: 1.5, color: INK })
      } else {
        // régua de desvio: cruz com marcas a cada 1 mm (±4 mm)
        cross(page, cx, cy, pt(5), ACCENT)
        // seta "este lado para cima", girada junto com a arte: depois de virar, deve apontar para cima
        upArrow(page, cx, cy + pt(14), artRot, font)
        cardText(page, cx, cy, -pt(16), `verso de P${sheet}`, 14, artRot, bold)
        for (let k = -4; k <= 4; k++) {
          if (!k) continue
          const t = k % 2 ? pt(0.8) : pt(1.5)
          page.drawLine({ start: { x: cx + pt(k), y: cy - t }, end: { x: cx + pt(k), y: cy + t }, thickness: 0.3, color: ACCENT })
          page.drawLine({ start: { x: cx - t, y: cy + pt(k) }, end: { x: cx + t, y: cy + pt(k) }, thickness: 0.3, color: ACCENT })
        }
      }
    }
    if (side === 'back') {
      // nome de cada orientação no canto onde ela poria o verso da carta 1
      for (const f of orients) {
        const s = orientLabelSlot(layout, f)
        const x = pt(s.x)
        const y = H - pt(s.y + s.h)
        const rot = f === 'rot180'
        const lines = [names[f], f === o.flip ? '(a escolhida agora)' : '']
        lines.forEach((t, i) => {
          if (!t) return
          const size = i ? 7 : 9
          const w = bold.widthOfTextAtSize(t, size)
          const ty = y + pt(s.h) - pt(5) - i * 9
          if (!rot) page.drawText(t, { x: x + pt(s.w) / 2 - w / 2, y: ty, size, font: bold, color: ACCENT })
          else page.drawText(t, { x: x + pt(s.w) / 2 + w / 2, y: y + pt(5) + i * 9, size, font: bold, color: ACCENT, rotate: degrees(180) })
        })
      }
    } else {
      // régua de calibração: 100 mm na horizontal e na vertical, entre as cartas e a borda
      // no espaço livre abaixo da grade
      const free = layout.pageH - Math.max(...layout.slots.map((q) => q.y + q.h))
      ruler(page, W / 2 - pt(50), pt(Math.max(1, free / 2 - 4)), 100, font)
    }
    const head =
      side === 'front'
        ? `TESTE - página ${pi + 1} do PDF: FRENTE de P${sheet}. Escala ${String(scale).replace('.', ',')}%. A régua deve medir 100 mm.`
        : `TESTE - página ${pi + 1} do PDF: VERSO de P${sheet}. Atrás de P${sheet} deve estar "verso de P${sheet}"; o nome atrás da carta 1 é a posição certa.`
    page.drawText(head, { x: W / 2 - font.widthOfTextAtSize(head, 7) / 2, y: H - pt(2.5) - 6, size: 7, font, color: MUTE })
    endScale(page, scale)
  }
  return doc.save()
}
