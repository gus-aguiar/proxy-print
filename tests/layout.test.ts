import { describe, expect, it } from 'vitest'
import { CARD_H, CARD_W, PAPERS, backSlotFor, computeLayout, type PaperId } from '../src/lib/layout'
import { planPages } from '../src/lib/pdf'

const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-9)

describe('computeLayout', () => {
  it('3x3 em A4 e Carta com margem 5 mm', () => {
    for (const paper of ['a4', 'letter'] as PaperId[]) {
      const l = computeLayout({ paper, margin: 5, bleed: 0, gap: 0 })
      expect([l.cols, l.rows]).toEqual([3, 3])
      // centralizado
      const s0 = l.slots[0]
      const sN = l.slots[8]
      close(s0.x, PAPERS[paper].w - (sN.x + CARD_W))
      close(s0.y, PAPERS[paper].h - (sN.y + CARD_H))
    }
  })
  it('sangria e espaço nunca saem da margem', () => {
    const l = computeLayout({ paper: 'a4', margin: 5, bleed: 1, gap: 2 })
    for (const s of l.slots) {
      expect(s.x - 1).toBeGreaterThanOrEqual(5 - 1e-9)
      expect(s.x + s.w + 1).toBeLessThanOrEqual(210 - 5 + 1e-9)
      expect(s.y - 1).toBeGreaterThanOrEqual(5 - 1e-9)
      expect(s.y + s.h + 1).toBeLessThanOrEqual(297 - 5 + 1e-9)
    }
  })
  it('erro claro quando nada cabe', () => {
    expect(() => computeLayout({ paper: 'a4', margin: 90, bleed: 0, gap: 0 })).toThrow(/nenhuma carta/)
  })
})

/** Simula o duplex: o que fica atrás de (x,y) do verso no papel. */
const flipPoint = (x: number, y: number, W: number, H: number, edge: 'long' | 'short') =>
  edge === 'long' ? [W - x, y] : [x, H - y]

describe('alinhamento do verso', () => {
  for (const paper of ['a4', 'letter'] as PaperId[])
    for (const edge of ['long', 'short'] as const)
      for (const [margin, bleed, gap] of [
        [5, 0, 0],
        [8, 1, 2],
        [3, 2, 0],
      ])
        it(`${paper} / ${edge} / m${margin} b${bleed} g${gap}: cada verso cai exatamente atrás da frente`, () => {
          const l = computeLayout({ paper, margin, bleed, gap })
          for (const f of l.slots) {
            const b = backSlotFor(f, l, edge)
            // os 4 cantos do verso, depois de virar o papel, coincidem com os da frente
            const corners = [
              [b.x, b.y],
              [b.x + b.w, b.y + b.h],
            ].map(([x, y]) => flipPoint(x, y, l.pageW, l.pageH, edge))
            const xs = corners.map((c) => c[0]).sort((a, z) => a - z)
            const ys = corners.map((c) => c[1]).sort((a, z) => a - z)
            close(xs[0], f.x)
            close(xs[1], f.x + f.w)
            close(ys[0], f.y)
            close(ys[1], f.y + f.h)
            // e o verso também é uma posição válida da grade
            expect(l.slots.some((s) => Math.abs(s.x - b.x) < 1e-9 && Math.abs(s.y - b.y) < 1e-9)).toBe(true)
          }
        })

  it('verso espelha colunas na virada pela borda longa', () => {
    const l = computeLayout({ paper: 'a4', margin: 5, bleed: 0, gap: 0 })
    expect(backSlotFor(l.slots[0], l, 'long').col).toBe(2)
    expect(backSlotFor(l.slots[0], l, 'short').row).toBe(2)
  })

  it('cada página de frente ganha um verso com o mesmo número de cartas', () => {
    const l = computeLayout({ paper: 'a4', margin: 5, bleed: 0, gap: 0 })
    const plan = planPages(20, l, { kind: 'image', bytes: new Uint8Array(), mime: 'image/jpeg' }, 'long')
    // padrão: todas as frentes e depois todos os versos, na mesma ordem
    expect(plan.map((p) => `${p.side}:${p.sheet}:${p.slots.length}`)).toEqual([
      'front:1:9', 'front:2:9', 'front:3:2', 'back:1:9', 'back:2:9', 'back:3:2',
    ])
    // última folha com 2 cartas: versos nas colunas espelhadas (2 e 1)
    expect(plan[5].slots.map((s) => s.slot.col)).toEqual([2, 1])
    const inter = planPages(20, l, { kind: 'image', bytes: new Uint8Array(), mime: 'image/jpeg' }, 'long', 'interleaved')
    expect(inter.map((p) => `${p.side}:${p.sheet}`)).toEqual(['front:1', 'back:1', 'front:2', 'back:2', 'front:3', 'back:3'])
    expect(planPages(20, l, { kind: 'none' }, 'long').every((p) => p.side === 'front')).toBe(true)
  })
})
