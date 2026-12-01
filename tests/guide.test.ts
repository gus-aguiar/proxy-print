import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { buildPdf } from '../src/lib/pdf'
import { buildTestSheet, guideSteps, pageRanges } from '../src/lib/guide'

const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))
const img = { bytes: PNG, mime: 'image/png' as const }
const base = { paper: 'a4' as const, margin: 5, bleed: 0, gap: 0, cutLines: 'marks' as const, flip: 'long' as const }
const back = { kind: 'image' as const, ...img }

describe('manual de frente e verso', () => {
  it('faixas de páginas descontam o manual', () => {
    const pages = [{ side: 'front' as const }, { side: 'front' as const }, { side: 'back' as const }, { side: 'back' as const }]
    expect(pageRanges(pages, 1)).toEqual({ fronts: [2, 3], backs: [4, 5] })
    expect(pageRanges([{ side: 'front' }])).toEqual({ fronts: [1, 1], backs: null })
  })
  it('passos mudam com a borda e com a ordem', () => {
    expect(guideSteps('long', 'end').join(' ')).toMatch(/borda de cima continua/)
    expect(guideSteps('short', 'end').join(' ')).toMatch(/borda de baixo entra primeiro/)
    expect(guideSteps('short', 'interleaved').join(' ')).toMatch(/duplex.*borda curta/)
    expect(guideSteps('long', 'end', { fronts: [2, 3], backs: [4, 5] }).join(' ')).toMatch(/frentes \(páginas 2 a 3\).*versos \(páginas 4 a 5\)/)
  })
  it('página opcional no PDF: +1 página; no duplex automático +2 para manter a paridade', async () => {
    const n = async (o: object) => (await PDFDocument.load(await buildPdf(Array(10).fill(img), { ...base, back, ...o }))).getPageCount()
    expect(await n({})).toBe(4)
    expect(await n({ guidePage: true })).toBe(5)
    expect(await n({ guidePage: true, backOrder: 'interleaved' })).toBe(6)
    // verso desligado: só frentes, sem manual
    expect(await n({ guidePage: true, back: { kind: 'none' } })).toBe(2)
  })
  it('folha de teste tem frente e verso no tamanho do papel', async () => {
    for (const flip of ['long', 'short'] as const) {
      const doc = await PDFDocument.load(await buildTestSheet({ paper: 'letter', margin: 5, bleed: 1, gap: 0, flip }))
      expect(doc.getPageCount()).toBe(2)
      expect(Math.round(doc.getPage(1).getSize().width)).toBe(612)
    }
  })
})
