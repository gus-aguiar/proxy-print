import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { buildPdf } from '../src/lib/pdf'
import { MM } from '../src/lib/layout'

// 1x1 PNG
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))
const img = { bytes: PNG, mime: 'image/png' as const }
const base = { paper: 'a4' as const, margin: 5, bleed: 1, gap: 0, cutLines: 'marks' as const, flip: 'long' as const, bleedColor: [0, 0, 0] as [number, number, number] }

describe('buildPdf', () => {
  it('gera frente + verso intercalados no tamanho do papel', async () => {
    const bytes = await buildPdf(Array(10).fill(img), { ...base, back: { kind: 'preset', presetId: 'oceano' } })
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(4)
    const { width, height } = doc.getPage(0).getSize()
    expect(width / MM).toBeCloseTo(210, 1)
    expect(height / MM).toBeCloseTo(297, 1)
  })
  it('sem verso, só páginas de frente; verso com imagem enviada funciona', async () => {
    expect((await PDFDocument.load(await buildPdf([img], { ...base, back: { kind: 'none' } }))).getPageCount()).toBe(1)
    expect((await PDFDocument.load(await buildPdf([img], { ...base, paper: 'letter', back: { kind: 'image', ...img } }))).getPageCount()).toBe(2)
  })
})

describe('buildPdf entradas', () => {
  it('detecta o formato pelos bytes e recusa lixo', async () => {
    await expect(buildPdf([{ bytes: PNG, mime: 'image/jpeg' }], { ...base, back: { kind: 'none' } })).resolves.toBeInstanceOf(Uint8Array)
    await expect(buildPdf([{ bytes: new Uint8Array([1, 2, 3]), mime: 'image/jpeg' }], { ...base, back: { kind: 'none' } })).rejects.toThrow(/inválida/)
  })
})
