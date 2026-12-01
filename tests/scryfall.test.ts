import { describe, expect, it, vi } from 'vitest'
import { ScryfallClient, resolveDeck } from '../src/lib/scryfall'

const card = (name: string, lang: string, printed?: string) => ({
  name, lang, set: 'tst', collector_number: '1', printed_name: printed,
  image_uris: { large: `https://img/${lang}/${name}.jpg`, png: '' },
})
const json = (v: unknown, status = 200) => new Response(JSON.stringify(v), { status })

function memStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }
}

function fakeApi() {
  let t = 0
  const calls: { url: string; at: number }[] = []
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, at: t })
    if (url.endsWith('/cards/collection')) {
      const ids = JSON.parse(String(init!.body)).identifiers as { name: string }[]
      return json({ data: ids.filter((i) => i.name !== 'Nope').map((i) => card(i.name, 'en')), not_found: [] })
    }
    if (url.includes('/cards/search')) {
      const q = decodeURIComponent(url.split('q=')[1].split('&')[0])
      if (q.includes('Lightning Bolt') && q.includes('lang:pt')) return json({ data: [card('Lightning Bolt', 'pt', 'Raio')] })
      return json({ object: 'error' }, 404)
    }
    return json({}, 404)
  })
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls, sleep: async (ms: number) => void (t += ms), now: () => t }
}

describe('resolveDeck', () => {
  it('usa a impressão no idioma e cai para inglês quando não existe', async () => {
    const api = fakeApi()
    const sf = new ScryfallClient({ ...api, storage: memStorage() })
    const r = await resolveDeck([{ qty: 4, name: 'Lightning Bolt' }, { qty: 1, name: 'Sol Ring' }, { qty: 1, name: 'Nope' }], 'pt', sf)
    expect(r.notFound).toEqual(['Nope'])
    expect(r.cards.map((c) => [c.printedName, c.lang, c.fallback])).toEqual([
      ['Raio', 'pt', false],
      ['Sol Ring', 'en', true],
    ])
  })

  it('respeita o intervalo mínimo entre requisições (< 10/s)', async () => {
    const api = fakeApi()
    const sf = new ScryfallClient({ ...api, storage: null })
    await resolveDeck([{ qty: 1, name: 'A' }, { qty: 1, name: 'B' }, { qty: 1, name: 'C' }], 'pt', sf)
    expect(api.calls.length).toBeGreaterThan(2)
    for (let i = 1; i < api.calls.length; i++) expect(api.calls[i].at - api.calls[i - 1].at).toBeGreaterThanOrEqual(100)
  })

  it('cacheia respostas (inclusive 404) e expira em 24 h', async () => {
    const api = fakeApi()
    const storage = memStorage()
    const sf = new ScryfallClient({ ...api, storage })
    await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'pt', sf)
    const n = api.calls.length
    await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'pt', new ScryfallClient({ ...api, storage }))
    expect(api.calls.length).toBe(n)
    api.sleep(25 * 3600 * 1000)
    await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'pt', new ScryfallClient({ ...api, storage }))
    expect(api.calls.length).toBe(2 * n)
  })
})
