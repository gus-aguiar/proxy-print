import { describe, expect, it } from 'vitest'
import { ScryfallClient, resolveDeck, resolveExtras } from '../src/lib/scryfall'

const img = (n: string) => ({ normal: `https://img/n/${n}.jpg`, large: `https://img/l/${n}.jpg` })
const base = (id: string, name: string, extra: Record<string, unknown> = {}) => ({ id, oracle_id: `o-${id}`, name, lang: 'en', set: 'tst', set_name: 'Test', collector_number: '1', released_at: '2024-01-01', layout: 'normal', image_uris: img(name), ...extra })

// cartas como a Scryfall real devolve (consultado em 02/12/2026)
const DB: Record<string, ReturnType<typeof base>> = {
  tithe: base('tithe', 'Smothering Tithe', { all_parts: [{ id: 'tithe', component: 'combo_piece', name: 'Smothering Tithe' }, { id: 'treasure', component: 'token', name: 'Treasure' }] }),
  bruna: base('bruna', 'Bruna, the Fading Light', { layout: 'meld', all_parts: [{ id: 'chk', component: 'combo_piece', name: 'Eldritch Moon Checklist Card' }, { id: 'brisela', component: 'meld_result', name: 'Brisela, Voice of Nightmares' }, { id: 'bruna', component: 'meld_part', name: 'Bruna, the Fading Light' }, { id: 'gisela', component: 'meld_part', name: 'Gisela, the Broken Blade' }] }),
  gisela: base('gisela', 'Gisela, the Broken Blade', { layout: 'meld', all_parts: [{ id: 'brisela', component: 'meld_result', name: 'Brisela, Voice of Nightmares' }] }),
  maker: base('maker', 'Tireless Provisioner', { all_parts: [{ id: 'treasure', component: 'token', name: 'Treasure' }, { id: 'food', component: 'token', name: 'Food' }, { id: 'dino', component: 'token', name: 'Dinosaur // Treasure' }] }),
  // como na Scryfall real: o token Treasure aponta para outros tokens que fazem Treasure
  treasure: base('treasure', 'Treasure', { layout: 'token', oracle_id: 'o-treasure', all_parts: [{ id: 'smaug', component: 'token', name: 'Smaug' }, { id: 'goblin', component: 'token', name: 'Goblin Shaman' }] }),
  food: base('food', 'Food', { layout: 'token' }),
  // dois Spirit diferentes e o mesmo Treasure em outra impressão (id diferente, mesmo oracle)
  spirits: base('spirits', 'Spirit Maker', { all_parts: [{ id: 'sp1', component: 'token', name: 'Spirit' }, { id: 'sp4', component: 'token', name: 'Spirit' }, { id: 'treasure2', component: 'token', name: 'Treasure' }, { id: 'treasure', component: 'token', name: 'Treasure' }] }),
  sp1: base('sp1', 'Spirit', { layout: 'token', oracle_id: 'o-spirit-1-1' }),
  sp4: base('sp4', 'Spirit', { layout: 'token', oracle_id: 'o-spirit-4-4' }),
  treasure2: base('treasure2', 'Treasure', { layout: 'token', oracle_id: 'o-treasure' }),
  brisela: base('brisela', 'Brisela, Voice of Nightmares', { layout: 'meld' }),
  dino: { ...base('dino', 'Dinosaur // Treasure', { layout: 'double_faced_token' }), image_uris: undefined, card_faces: [{ name: 'Dinosaur', image_uris: img('Dinosaur') }, { name: 'Treasure', image_uris: img('Treasure-back') }] } as never,
}
const byName = (n: string) => Object.values(DB).find((c) => c.name.toLowerCase() === n.toLowerCase())

function fakeApi() {
  const calls: string[] = []
  const fetch = async (url: string, init?: RequestInit) => {
    calls.push(url)
    const res = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status })
    if (url.endsWith('/cards/collection')) {
      const ids = JSON.parse(String(init!.body)).identifiers as { name?: string; id?: string }[]
      const data = ids.map((i) => (i.id ? DB[i.id] : i.name === 'Treasure' ? DB.dino : byName(i.name!))).filter(Boolean)
      return res({ data, not_found: [] })
    }
    if (url.includes('/cards/search')) {
      const q = decodeURIComponent(url.split('q=')[1].split('&')[0])
      const names = [...q.matchAll(/!"([^"]+)"/g)].map((m) => m[1])
      const tokenSearch = q.includes('t:token') && q.includes('-layout:double_faced_token')
      const data = names.map((n) => byName(n)).filter((c) => c && (!tokenSearch || c.layout === 'token'))
      return data.length ? res({ data }) : res({ object: 'error' }, 404)
    }
    return res({}, 404)
  }
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls, sleep: async () => {}, now: () => 0 }
}

describe('tokens e extras', () => {
  it('"3 Treasure" na lista vira o token de uma face (não o Dinosaur // Treasure que o /collection devolve)', async () => {
    const api = fakeApi()
    const r = await resolveDeck([{ qty: 3, name: 'Treasure' }], 'en', new ScryfallClient(api))
    expect(r.notFound).toEqual([])
    expect(r.cards[0].printing.name).toBe('Treasure')
    expect(r.cards[0].printing.faces).toHaveLength(1)
    expect(r.cards[0].entry.qty).toBe(3)
  })
  it('extras: tokens que o deck cria + resultado de meld, 1 de cada, sem repetir e sem checklist', async () => {
    const api = fakeApi()
    const sf = new ScryfallClient(api)
    const r = await resolveDeck([{ qty: 1, name: 'Smothering Tithe' }, { qty: 1, name: 'Bruna, the Fading Light' }, { qty: 1, name: 'Gisela, the Broken Blade' }, { qty: 1, name: 'Tireless Provisioner' }], 'en', sf)
    const before = api.calls.filter((u) => u.endsWith('/collection')).length
    const x = await resolveExtras(r.cards, sf)
    expect(x.map((c) => [c.printing.name, c.extra, c.entry.qty])).toEqual([
      ['Dinosaur // Treasure', 'token', 1],
      ['Food', 'token', 1],
      ['Treasure', 'token', 1],
      ['Brisela, Voice of Nightmares', 'meld', 1],
    ])
    // uma única requisição em lote para todos os extras
    expect(api.calls.filter((u) => u.endsWith('/collection')).length - before).toBe(1)
  })
  it('token de duas faces mantém as 2 faces (a 2ª vai para o verso, como carta de duas faces)', async () => {
    const sf = new ScryfallClient(fakeApi())
    const r = await resolveDeck([{ qty: 1, name: 'Tireless Provisioner' }], 'en', sf)
    const dino = (await resolveExtras(r.cards, sf)).find((c) => c.printing.name === 'Dinosaur // Treasure')!
    expect(dino.printing.faces.map((f) => f.name)).toEqual(['Dinosaur', 'Treasure'])
  })
  it('token na lista não puxa os tokens "parentes" dele (Treasure → Smaug, Goblin Shaman)', async () => {
    const sf = new ScryfallClient(fakeApi())
    const r = await resolveDeck([{ qty: 2, name: 'Treasure' }], 'en', sf)
    expect(r.cards[0].extras).toEqual([])
    expect(await resolveExtras(r.cards, sf)).toEqual([])
  })
  it('tokens diferentes de mesmo nome entram os dois; a mesma ficha em outra impressão entra uma vez', async () => {
    const sf = new ScryfallClient(fakeApi())
    const r = await resolveDeck([{ qty: 1, name: 'Spirit Maker' }], 'en', sf)
    const x = await resolveExtras(r.cards, sf)
    expect(x.map((c) => [c.printing.name, c.printing.oracleId])).toEqual([
      ['Spirit', 'o-spirit-1-1'],
      ['Spirit', 'o-spirit-4-4'],
      ['Treasure', 'o-treasure'],
    ])
  })
  it('nome que não existe não gera busca extra de token', async () => {
    const api = fakeApi()
    const r = await resolveDeck([{ qty: 1, name: 'Lightnig Bolt' }], 'en', new ScryfallClient(api))
    expect(r.notFound).toEqual(['Lightnig Bolt'])
    expect(api.calls.filter((u) => u.includes('/cards/search'))).toEqual([])
  })
  it('não adiciona extra que já está na lista', async () => {
    const sf = new ScryfallClient(fakeApi())
    const r = await resolveDeck([{ qty: 1, name: 'Smothering Tithe' }, { qty: 2, name: 'Treasure' }], 'en', sf)
    expect(await resolveExtras(r.cards, sf)).toEqual([])
  })
})
