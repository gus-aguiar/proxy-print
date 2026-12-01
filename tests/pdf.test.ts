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
    const bytes = await buildPdf(Array(10).fill(img), { ...base, back: { kind: 'image', ...img, artMm: { w: 69, h: 94 } } })
    const doc = await PDFDocument.load(bytes)
    expect(doc.getPageCount()).toBe(4)
    // versos no final: página 3 e 4 são versos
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

describe('versos prontos', () => {
  it('arte maior que a carta é recortada na sangria (clip) e centralizada', async () => {
    const bytes = await buildPdf([img], { ...base, bleed: 1, back: { kind: 'image', ...img, artMm: { w: 69, h: 94 } } })
    const doc = await PDFDocument.load(bytes, { updateMetadata: false })
    const page = doc.getPage(1)
    const raw = (page.node.Contents() as any)
    const streams = (raw.asArray ? raw.asArray() : [raw]).map((r: any) => doc.context.lookup(r))
    const { inflateSync } = await import('node:zlib')
    const text = streams.map((st: any) => { const c = st.getContents(); try { return inflateSync(c).toString('latin1') } catch { return Buffer.from(c).toString('latin1') } }).join('\n')
    // clip na caixa carta+sangria (63+2 mm de largura) e arte de 69 mm desenhada
    const w = (65 * MM).toFixed(2).replace(/0+$/, '')
    expect(text).toMatch(/re\s+W\s+n/)
    expect(text).toContain(w.slice(0, 5))
    expect(text).toContain((69 * MM).toFixed(2).slice(0, 5))
  })
})
