import { describe, expect, it } from 'vitest'
import { backSlotFor, computeLayout, type FlipEdge, type Slot } from '../src/lib/layout'
import { planPages } from '../src/lib/plan'
import { WIZARD_SHEET, wizardResult } from '../src/lib/wizard'

/**
 * Impressora simulada: como ela "move" o verso em relação à frente depois que a pessoa recoloca a pilha.
 * pos: onde um ponto da página de verso vai parar atrás da frente; art: se a arte aparece de ponta-cabeça;
 * reversed: se a pilha volta na ordem inversa.
 */
type Printer = { pos: FlipEdge; art: boolean; reversed: boolean }
const printers: Printer[] = []
for (const pos of ['none', 'long', 'short', 'rot180'] as FlipEdge[]) for (const art of [false, true]) for (const reversed of [false, true]) printers.push({ pos, art, reversed })

const layout = computeLayout({ paper: 'a4', margin: 5, bleed: 0, gap: 0 })
const same = (a: Slot, b: Slot) => Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9
/** Posição da página de verso que fica atrás de `s` da frente (as 4 transformações são involuções). */
const behind = (s: Slot, p: Printer) => backSlotFor(s, layout, p.pos)
/** A arte de 'rot180' (posição) da impressora também vira a imagem. */
const physicalTurn = (p: Printer) => p.art !== (p.pos === 'rot180')

/** O que a pessoa vê na folha de teste neutra. */
function answersFor(p: Printer) {
  const card1 = layout.slots[0]
  // na página de verso, o nome da opção f está em backSlotFor(card1, f)
  const name = (['none', 'long', 'short', 'rot180'] as FlipEdge[]).find((f) => same(backSlotFor(card1, layout, f), behind(card1, p)))!
  return { name, arrowSameSide: !physicalTurn(p), pagesMatch: !p.reversed }
}

describe('assistente de calibração', () => {
  it('a folha do assistente é neutra', () => {
    expect(WIZARD_SHEET).toMatchObject({ flip: 'none', rotateArt: false, reverseBacks: false })
  })
  for (const p of printers)
    it(`impressora ${p.pos}${p.art ? ' + arte de ponta-cabeça' : ''}${p.reversed ? ' + ordem invertida' : ''}: depois das respostas, cada verso cai atrás da sua frente, em pé, na folha certa`, () => {
      const r = wizardResult(answersFor(p))
      const sheets = 3
      const pages = planPages(sheets * layout.perPage, layout, { kind: 'image' } as never, r.flip, 'end', r.rotateArt, { backs: r.reverseBacks })
      const fronts = pages.filter((x) => x.side === 'front')
      const backs = pages.filter((x) => x.side === 'back')
      // a impressora devolve a pilha de versos na ordem invertida se for o caso
      const fed = p.reversed ? [...backs].reverse() : backs
      fronts.forEach((f, i) => {
        const b = fed[i]
        expect(b.sheet).toBe(f.sheet)
        for (const fs of f.slots) {
          const bs = b.slots.find((s) => same(s.slot, behind(fs.slot, p)))!
          expect(bs.imageIndex).toBe(fs.imageIndex)
          // arte final em pé: o que o PDF gira, somado ao que a impressora gira, dá volta inteira
          expect(!!bs.rotate !== physicalTurn(p)).toBe(false)
        }
      })
    })
  it('caso do Gustavo: espelhar pela borda longa + arte de ponta-cabeça', () => {
    expect(wizardResult({ name: 'long', arrowSameSide: false, pagesMatch: true })).toEqual({ flip: 'long', rotateArt: true, reverseBacks: false })
  })
})
