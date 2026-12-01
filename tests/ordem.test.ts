import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { computeLayout, type FlipEdge } from '../src/lib/layout'
import { planPages } from '../src/lib/plan'
import { buildTestSheet } from '../src/lib/guide'

const layout = computeLayout({ paper: 'a4', margin: 5, bleed: 0, gap: 0 })
const back = { kind: 'image' } as never

describe('ordem das páginas (impressora que imprime da última para a primeira)', () => {
  for (const n of [1, 2, 3])
    for (const rf of [false, true])
      for (const rb of [false, true])
        for (const flip of ['long', 'short', 'none', 'rot180'] as FlipEdge[])
          for (const rotateArt of [false, true])
            it(`${n} folha(s), frentes ${rf ? 'invertidas' : 'normais'}, versos ${rb ? 'invertidos' : 'normais'}, ${flip}${rotateArt ? ' + girar arte' : ''}`, () => {
              const pages = planPages(n * layout.perPage, layout, back, flip, 'end', rotateArt, { fronts: rf, backs: rb })
              expect(pages.length).toBe(2 * n)
              const fronts = pages.slice(0, n)
              const backs = pages.slice(n)
              expect(fronts.every((p) => p.side === 'front') && backs.every((p) => p.side === 'back')).toBe(true)
              const asc = Array.from({ length: n }, (_, i) => i + 1)
              const desc = [...asc].reverse()
              expect(fronts.map((p) => p.sheet)).toEqual(rf ? desc : asc)
              expect(backs.map((p) => p.sheet)).toEqual(rb ? desc : asc)
              // cada verso continua casado com a própria folha: mesma carta, posição e giro independem da ordem
              const normal = planPages(n * layout.perPage, layout, back, flip, 'end', rotateArt)
              for (const b of backs) {
                const ref = normal.find((p) => p.side === 'back' && p.sheet === b.sheet)!
                expect(b.slots).toEqual(ref.slots)
                const f = normal.find((p) => p.side === 'front' && p.sheet === b.sheet)!
                expect(b.slots.map((s) => s.imageIndex).sort()).toEqual(f.slots.map((s) => s.imageIndex).sort())
                expect(b.slots.every((s) => s.rotate === ((flip === 'rot180') !== rotateArt))).toBe(true)
              }
            })
  it('duplex automático: pares frente/verso ficam juntos mesmo invertendo', () => {
    const pages = planPages(3 * layout.perPage, layout, back, 'long', 'interleaved', false, { fronts: true })
    expect(pages.map((p) => `${p.side[0]}${p.sheet}`)).toEqual(['f3', 'b3', 'f2', 'b2', 'f1', 'b1'])
  })
  it('sem verso, inverter frentes vale para o PDF só de frentes', () => {
    const pages = planPages(2 * layout.perPage, layout, { kind: 'none' } as never, 'long', 'end', false, { fronts: true })
    expect(pages.map((p) => p.sheet)).toEqual([2, 1])
  })
  /** Lê o cabeçalho de cada página ("FRENTE de P2", "VERSO de P1"…) e os rótulos "verso de Pn". */
  async function heads(bytes: Uint8Array) {
    const doc = await PDFDocument.load(bytes)
    return doc.getPages().map((pg) => {
      const c = pg.node.Contents()!
      const refs = 'asArray' in c ? (c as never as { asArray(): unknown[] }).asArray() : [c]
      const text = refs.map((r) => { const raw = (doc.context.lookup(r as never) as never as { getContents(): Uint8Array }).getContents(); try { return inflateSync(raw).toString('latin1') } catch { return Buffer.from(raw).toString('latin1') } }).join('')
      const strs = [...text.matchAll(/<([0-9A-Fa-f]+)>\s*Tj/g)].map((m) => Buffer.from(m[1], 'hex').toString('latin1'))
      const h = strs.find((t) => t.startsWith('Página'))!
      return { head: h.match(/(FRENTE|VERSO) da folha \d/)![0], labels: new Set(strs.filter((t) => t.startsWith('verso da folha'))) }
    })
  }
  for (const order of ['end', 'interleaved'] as const)
    for (const [rf, rb] of [[false, false], [true, false], [false, true], [true, true]])
      it(`folha de teste (${order}, frentes ${rf ? 'inv' : 'normal'}, versos ${rb ? 'inv' : 'normal'}): P1..P3 na mesma ordem do PDF e "verso de Pn" casado`, async () => {
        const h = await heads(await buildTestSheet({ paper: 'a4', margin: 5, bleed: 0, gap: 0, flip: 'long', rotateArt: true, reverseFronts: rf, reverseBacks: rb, order, sheets: 3 }))
        const exp = planPages(3 * layout.perPage, layout, back, 'long', order, true, { fronts: rf, backs: order === 'end' ? rb : false })
        expect(h.map((p) => p.head)).toEqual(exp.map((p) => `${p.side === 'front' ? 'FRENTE' : 'VERSO'} da folha ${p.sheet}`))
        for (const [i, p] of h.entries()) if (p.head.startsWith('VERSO')) expect([...p.labels]).toEqual([`verso da folha ${exp[i].sheet}`])
      })
})
