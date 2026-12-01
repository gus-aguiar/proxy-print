import { PDFDocument } from 'pdf-lib'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { friendlyError, fmtSeconds } from '../src/lib/errors'
import { backSlotFor, clampMm, computeLayout } from '../src/lib/layout'
import { buildPdf, disclaimerSpot } from '../src/lib/pdf'
import { coverRect, footerSpace, planPages } from '../src/lib/plan'

const L = computeLayout({ paper: 'a4', margin: 5, bleed: 0, gap: 0 })
const GENERIC = { kind: 'image' as const, bytes: new Uint8Array(), mime: 'image/jpeg' as const }

describe('carta de duas faces (DFC)', () => {
  it('a face 2 vai na posição espelhada atrás da face 1; as outras ganham o verso genérico', () => {
    const items = [{ front: 0 }, { front: 1, back: 2 }, { front: 3 }]
    const [front, back] = planPages(items, L, GENERIC, 'long')
    expect(front.slots.map((s) => s.imageIndex)).toEqual([0, 1, 3])
    const dfcBack = back.slots[1]
    expect(dfcBack).toMatchObject({ imageIndex: 2, genericBack: false })
    expect(dfcBack.slot.x).toBeCloseTo(backSlotFor(front.slots[1].slot, L, 'long').x)
    expect(back.slots.filter((s) => s.genericBack)).toHaveLength(2)
  })
  it('sem verso genérico, só as DFC ganham página de verso', () => {
    const pages = planPages([{ front: 0 }, { front: 1, back: 2 }], L, { kind: 'none' }, 'long')
    expect(pages.map((p) => p.side)).toEqual(['front', 'back'])
    expect(pages[1].slots).toHaveLength(1)
    expect(pages[1].slots[0]).toMatchObject({ imageIndex: 2, genericBack: false })
    expect(planPages([{ front: 0 }], L, { kind: 'none' }, 'long')).toHaveLength(1)
  })
})

describe('verso enviado (cover, sem distorcer)', () => {
  it('coverRect mantém a proporção e cobre a caixa', () => {
    const box = { x: 0, y: 0, w: 63, h: 88 }
    const r = coverRect(box, 300, 200) // paisagem
    expect(r.w / r.h).toBeCloseTo(1.5)
    expect(r.h).toBeCloseTo(88)
    expect(r.w).toBeGreaterThanOrEqual(63)
    expect(r.x + r.w / 2).toBeCloseTo(31.5)
  })
})

describe('campos e rodapé', () => {
  it('clampMm limita, aceita vírgula e trata vazio', () => {
    expect(clampMm('margin', '-20')).toBe(3)
    expect(clampMm('margin', '')).toBe(5)
    expect(clampMm('bleed', '-1')).toBe(0)
    expect(clampMm('bleed', '9')).toBe(3)
    expect(clampMm('gap', '1,5')).toBe(1.5)
  })
  it('espaço do rodapé desconta a sangria', () => {
    expect(footerSpace(L, 0)).toBeCloseTo((297 - 264) / 2)
    const tight = computeLayout({ paper: 'letter', margin: 3, bleed: 0, gap: 0 })
    expect(footerSpace(tight, 0)).toBeCloseTo((279.4 - 264) / 2)
  })
  it('erros em português e decimal com vírgula', () => {
    expect(friendlyError(new TypeError('Failed to fetch'))).toMatch(/Sem conexão/)
    expect(friendlyError(new Error('Scryfall respondeu 500'))).toBe('Scryfall respondeu 500')
    expect(friendlyError(new TypeError('x is undefined'))).toBe('x is undefined')
    expect(fmtSeconds(1000)).toBe('1,0')
  })
})

// 1x1 PNG
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))
const img = { bytes: PNG, mime: 'image/png' as const }
async function pageText(bytes: Uint8Array, i: number) {
  const doc = await PDFDocument.load(bytes)
  const raw = doc.getPage(i).node.Contents() as any
  const streams = (raw.asArray ? raw.asArray() : [raw]).map((r: any) => doc.context.lookup(r))
  return { doc, text: streams.map((st: any) => { const c = st.getContents(); try { return inflateSync(c).toString('latin1') } catch { return Buffer.from(c).toString('latin1') } }).join('\n') }
}
const base = { paper: 'a4' as const, margin: 5, bleed: 2, gap: 0, cutLines: 'none' as const, flip: 'long' as const }

describe('PDF', () => {
  it('DFC: a página de verso desenha a face 2 e o verso genérico', async () => {
    const bytes = await buildPdf([img, img, img], { ...base, back: { kind: 'image', ...img, artMm: { w: 69, h: 94 } }, items: [{ front: 0, back: 1 }, { front: 2 }] })
    const { doc, text } = await pageText(bytes, 1)
    expect(doc.getPageCount()).toBe(2)
    // face 2 com sangria (2 desenhos) + verso genérico recortado (1 desenho com clip)
    expect(text.match(/\bDo\b/g)!.length).toBe(3)
    expect(text).toMatch(/re\s+W\s+n/)
  })
  it('sangria vem da própria arte (sem retângulo de cor) e o aviso fica longe da borda', async () => {
    const bytes = await buildPdf([img], { ...base, back: { kind: 'none' } })
    const { doc, text } = await pageText(bytes, 0)
    expect(text.match(/\bDo\b/g)!.length).toBe(2)
    expect(text).not.toMatch(/0\.08 0\.08 0\.08 rg/)
    expect(doc.getSubject()).toMatch(/não vender/)
    const tm = /([\d.]+) ([\d.]+) Td|1 0 0 1 ([\d.]+) ([\d.]+) Tm/.exec(text)
    const y = parseFloat(tm![2] ?? tm![4])
    expect(y / (72 / 25.4)).toBeGreaterThanOrEqual(4)
  })
})

describe('aviso "não vender" sempre impresso', () => {
  for (const [paper, margin, bleed] of [['a4', 5, 0], ['a4', 5, 2], ['a4', 5, 3], ['letter', 5, 0], ['letter', 3, 3], ['a4', 3, 0]] as const)
    it(`${paper} margem ${margin} sangria ${bleed}`, async () => {
      const layout = computeLayout({ paper, margin, bleed, gap: 0 })
      const spot = disclaimerSpot(layout, bleed)
      // centro do espaço livre: longe da borda e fora das cartas
      expect(spot.at).toBeGreaterThanOrEqual(2.5)
      const bytes = await buildPdf([img], { ...base, paper, margin, bleed, back: { kind: 'none' } })
      const { text } = await pageText(bytes, 0)
      expect(text).toMatch(/Tj/)
    })
})
