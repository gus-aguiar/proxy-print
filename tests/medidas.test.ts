import { inflateSync } from 'node:zlib'
import { PDFDocument, PDFName, PDFRawStream, PDFArray } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { buildPdf } from '../src/lib/pdf'
import { buildTestSheet } from '../src/lib/guide'
import type { FlipEdge } from '../src/lib/layout'

const MM = 72 / 25.4
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))
const img = { bytes: PNG, mime: 'image/png' as const }
const base = { paper: 'a4' as const, margin: 5, bleed: 0, gap: 0, cutLines: 'none' as const, flip: 'long' as FlipEdge }

type M = [number, number, number, number, number, number]
const mul = (m: M, n: M): M => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]]
const ap = (m: M, x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]

/** Interpreta o content stream: cada imagem desenhada (caixa em mm, origem embaixo-esquerda) e cada segmento de linha. */
async function draw(bytes: Uint8Array, pageNo: number) {
  const doc = await PDFDocument.load(bytes)
  const page = doc.getPage(pageNo)
  const c = page.node.Contents()!
  const refs = c instanceof PDFArray ? c.asArray() : [c]
  const text = refs
    .map((r) => {
      const st = (doc.context.lookup(r as never) ?? r) as PDFRawStream
      const raw = st.getContents()
      try { return inflateSync(raw).toString('latin1') } catch { return Buffer.from(raw).toString('latin1') }
    })
    .join('\n')
  const imgs: { x: number; y: number; w: number; h: number; rotated: boolean }[] = []
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = []
  let ctm: M = [1, 0, 0, 1, 0, 0]
  const stack: M[] = []
  const nums: number[] = []
  let last: number[] = []
  for (const tok of text.split(/\s+/)) {
    if (/^-?[\d.]+$/.test(tok)) { nums.push(+tok); continue }
    if (tok === 'q') stack.push(ctm)
    else if (tok === 'Q') ctm = stack.pop()!
    else if (tok === 'cm') ctm = mul(nums.slice(-6) as M, ctm)
    else if (tok === 'Do') {
      const [x0, y0] = ap(ctm, 0, 0)
      const [x1, y1] = ap(ctm, 1, 1)
      imgs.push({ x: Math.min(x0, x1) / MM, y: Math.min(y0, y1) / MM, w: Math.abs(x1 - x0) / MM, h: Math.abs(y1 - y0) / MM, rotated: ctm[0] < 0 && ctm[3] < 0 })
    } else if (tok === 'm') last = ap(ctm, nums[nums.length - 2], nums[nums.length - 1])
    else if (tok === 'l') {
      const p = ap(ctm, nums[nums.length - 2], nums[nums.length - 1])
      lines.push({ x1: last[0] / MM, y1: last[1] / MM, x2: p[0] / MM, y2: p[1] / MM })
      last = p
    }
    nums.length = 0
  }
  const { width, height } = page.getSize()
  const crop = page.node.lookup(PDFName.of('CropBox'))
  return { imgs, lines, pageMm: [width / MM, height / MM], crop }
}
const near = (a: number, b: number, tol = 0.01) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('medidas reais do PDF', () => {
  it('página = papel exato (A4 210×297, Carta 215,9×279,4), sem CropBox diferente', async () => {
    for (const [paper, w, h] of [['a4', 210, 297], ['letter', 215.9, 279.4]] as const) {
      const d = await draw(await buildPdf([img], { ...base, paper, back: { kind: 'none' } }), 0)
      near(d.pageMm[0], w)
      near(d.pageMm[1], h)
      expect(d.crop).toBeUndefined()
    }
  })
  it('cada carta sai com 63,00 × 88,00 mm; a sangria fica fora do corte', async () => {
    for (const bleed of [0, 1, 2]) {
      const d = await draw(await buildPdf(Array(9).fill(img), { ...base, bleed: bleed === 2 ? 2 : bleed, back: { kind: 'none' } }), 0)
      const trims = d.imgs.filter((i) => Math.abs(i.w - 63) < 0.01)
      expect(trims.length).toBeGreaterThan(0)
      for (const t of trims) near(t.h, 88)
      if (bleed) for (const b of d.imgs.filter((i) => i.w > 63.01)) { near(b.w, 63 + 2 * bleed); near(b.h, 88 + 2 * bleed) }
    }
  })
  it('ajuste fino de escala: 102% → 64,26 × 89,76 mm, a partir do centro da página', async () => {
    const d = await draw(await buildPdf([img], { ...base, scale: 102, back: { kind: 'none' } }), 0)
    near(d.imgs[0].w, 63 * 1.02)
    near(d.imgs[0].h, 88 * 1.02)
    const d0 = await draw(await buildPdf([img], { ...base, back: { kind: 'none' } }), 0)
    // canto da carta se afasta do centro (105, 148,5) na mesma proporção
    near(d.imgs[0].x - 105, (d0.imgs[0].x - 105) * 1.02)
    near(d.imgs[0].y - 148.5, (d0.imgs[0].y - 148.5) * 1.02)
  })
  const corner = (o: FlipEdge) => ({ long: 'tr', short: 'bl', none: 'tl', rot180: 'br' })[o]
  for (const flip of ['long', 'short', 'none', 'rot180'] as const)
    for (const rotateArt of [false, true]) {
      const rotated = (flip === 'rot180') !== rotateArt
      it(`verso "${flip}"${rotateArt ? ' + girar arte' : ''}: carta 1 no canto ${corner(flip)}, arte ${rotated ? 'girada 180°' : 'em pé'}, 63×88 mm`, async () => {
        const d = await draw(await buildPdf([img], { ...base, flip, rotateArt, back: { kind: 'image', ...img, artMm: { w: 63, h: 88 } } }), 1)
        const b = d.imgs[0]
        near(b.w, 63)
        near(b.h, 88)
        // girar a arte não move a posição
        expect(`${b.y < 148.5 ? 'b' : 't'}${b.x > 105 ? 'r' : 'l'}`).toBe(corner(flip))
        expect(b.rotated).toBe(rotated)
        // a frente nunca gira
        const f = (await draw(await buildPdf([img], { ...base, flip, rotateArt, back: { kind: 'none' } }), 0)).imgs[0]
        expect(f.rotated).toBe(false)
      })
      it(`folha de teste "${flip}"${rotateArt ? ' + girar arte' : ''}: seta do verso aponta para ${rotated ? 'baixo' : 'cima'} em todas as cartas`, async () => {
        const d = await draw(await buildTestSheet({ paper: 'a4', margin: 5, bleed: 0, gap: 0, flip, rotateArt }), 2)
        const shafts = d.lines.filter((l) => Math.abs(l.x1 - l.x2) < 1e-6 && Math.abs(Math.abs(l.y2 - l.y1) - 18) < 0.01)
        expect(shafts.length).toBe(9)
        for (const l of shafts) expect(l.y2 > l.y1).toBe(!rotated)
      })
    }
  it('folha de teste: régua de 100,0 mm (101 marcas, 1 mm entre elas) e escala aplicada nela', async () => {
    for (const scale of [100, 102.5]) {
      const d = await draw(await buildTestSheet({ paper: 'a4', margin: 5, bleed: 0, gap: 0, flip: 'long', scale }), 0)
      const k = scale / 100
      const base = d.lines.find((l) => Math.abs(l.y1 - l.y2) < 1e-6 && Math.abs(Math.abs(l.x2 - l.x1) - 100 * k) < 0.01)
      expect(base).toBeDefined()
      const ticks = d.lines.filter((l) => Math.abs(l.x1 - l.x2) < 1e-6 && Math.abs(Math.min(l.y1, l.y2) - base!.y1) < 1e-6).map((l) => l.x1).sort((a, z) => a - z)
      expect(ticks.length).toBe(101)
      for (let i = 1; i < ticks.length; i++) near(ticks[i] - ticks[i - 1], k)
    }
  })
  it('folha de teste: 2 folhas (P1, P2) = 4 páginas; com sheets: 3 = 6', async () => {
    expect((await PDFDocument.load(await buildTestSheet({ paper: 'letter', margin: 5, bleed: 1, gap: 0, flip: 'rot180' }))).getPageCount()).toBe(4)
    expect((await PDFDocument.load(await buildTestSheet({ paper: 'a4', margin: 5, bleed: 0, gap: 0, flip: 'long', sheets: 3 }))).getPageCount()).toBe(6)
  })
})
