import { describe, expect, it } from 'vitest'
import { parseDeckList } from '../src/lib/parse'

describe('parseDeckList', () => {
  it('lê texto simples, Moxfield e Arena', () => {
    const txt = `Deck
4 Lightning Bolt
1x Sol Ring (CMM) 400
2 Fire // Ice
Counterspell
// comentário
Sideboard
SB: 3 Pyroblast
1 Delver of Secrets (ISD) 51 *F*`
    expect(parseDeckList(txt)).toEqual([
      { qty: 4, name: 'Lightning Bolt' },
      { qty: 1, name: 'Sol Ring', set: 'cmm', collector: '400' },
      { qty: 2, name: 'Fire // Ice' },
      { qty: 1, name: 'Counterspell' },
      { qty: 3, name: 'Pyroblast' },
      { qty: 1, name: 'Delver of Secrets', set: 'isd', collector: '51' },
    ])
  })
  it('soma linhas repetidas e limita quantidade', () => {
    expect(parseDeckList('2 Island\n3 island\n500 Forest', 99)).toEqual([
      { qty: 5, name: 'Island' },
      { qty: 99, name: 'Forest' },
    ])
  })
  it('ignora linhas vazias e cabeçalhos', () => {
    expect(parseDeckList('\n\nCommander\n\nMaybeboard:\n')).toEqual([])
  })
})
