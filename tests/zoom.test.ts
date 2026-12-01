import { describe, expect, it } from 'vitest'
import { zoomPosition } from '../src/lib/zoom'

const W = 300
const H = Math.round((300 * 88) / 63)
const inside = (p: { left: number; top: number }, vw: number, vh: number) => {
  expect(p.left).toBeGreaterThanOrEqual(8)
  expect(p.top).toBeGreaterThanOrEqual(8)
  expect(p.left + W).toBeLessThanOrEqual(vw - 8)
  expect(p.top + H).toBeLessThanOrEqual(vh - 8)
}

describe('preview ampliado no hover', () => {
  it('vai para a direita da carta quando cabe', () => {
    const p = zoomPosition({ left: 100, right: 160, top: 300, height: 84 }, 1440, 900)
    expect(p.left).toBe(172)
    inside(p, 1440, 900)
  })
  it('vai para a esquerda quando a carta está na borda direita', () => {
    const p = zoomPosition({ left: 1300, right: 1360, top: 300, height: 84 }, 1440, 900)
    expect(p.left).toBe(1300 - 12 - W)
    inside(p, 1440, 900)
  })
  it('nunca sai da tela: carta no topo, no rodapé ou janela estreita', () => {
    for (const [r, vw, vh] of [
      [{ left: 100, right: 160, top: 0, height: 84 }, 1440, 900],
      [{ left: 100, right: 160, top: 880, height: 84 }, 1440, 900],
      [{ left: 200, right: 260, top: 300, height: 84 }, 500, 700],
    ] as const) inside(zoomPosition(r, vw, vh), vw, vh)
  })
})
