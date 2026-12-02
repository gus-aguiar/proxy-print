import { describe, expect, it } from 'vitest'
import { memoryKV } from '../src/lib/cache'
import { FAST_INTERVAL_MS, SLOW_INTERVAL_MS, ScryfallClient, listPrintings, orQueries, resolveDeck } from '../src/lib/scryfall'

const card = (name: string, lang: string, extra: Record<string, unknown> = {}) => ({
  id: `${name}-${lang}-${extra.set ?? 'tst'}`, oracle_id: `o-${name}`, name, lang, set: 'tst', set_name: 'Test', collector_number: '1', released_at: '2020-01-01',
  printed_name: lang === 'pt' ? `${name} (pt)` : undefined,
  image_uris: { normal: `https://img/n/${lang}/${name}.jpg`, large: `https://img/l/${lang}/${name}.jpg` }, ...extra,
})
const json = (v: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(v), { status, headers })
// nomes sem tradução em pt
const NO_PT = new Set(['Sol Ring'])

function fakeApi(opts: { rateLimitOnce?: boolean } = {}) {
  let t = 0
  let limited = opts.rateLimitOnce
  const calls: { url: string; at: number }[] = []
  const fetch = async (url: string, init?: RequestInit) => {
    calls.push({ url, at: t })
    if (limited) {
      limited = false
      return json({ object: 'error' }, 429, { 'retry-after': '7' })
    }
    if (url.endsWith('/cards/collection')) {
      const ids = JSON.parse(String(init!.body)).identifiers as { name?: string; set?: string; collector_number?: string }[]
      expect(ids.length).toBeLessThanOrEqual(75)
      return json({ data: ids.filter((i) => i.name !== 'Nope').map((i) => (i.name ? card(i.name, 'en') : card('Printed', 'en', { set: i.set, collector_number: i.collector_number }))), not_found: [] })
    }
    if (url.includes('/cards/search')) {
      const q = decodeURIComponent(url.split('q=')[1].split('&')[0])
      const lang = /lang:(\w+)/.exec(q)?.[1] ?? 'en'
      // nenhuma carta deste catálogo falso é token
      if (q.includes('t:token')) return json({ object: 'error' }, 404)
      if (q.includes('oracleid:')) return json({ data: [card('X', lang, { id: `x-${lang}-1` }), card('X', lang, { id: `x-${lang}-2` })] })
      const names = [...q.matchAll(/!"([^"]+)"/g)].map((m) => m[1]).filter((n) => !NO_PT.has(n))
      if (!names.length) return json({ object: 'error' }, 404)
      return json({ data: names.map((n) => card(n, lang)) })
    }
    return json({}, 404)
  }
  return { fetch: fetch as unknown as typeof globalThis.fetch, calls, sleep: async (ms: number) => void (t += ms), now: () => t }
}

const deck = (n: number) => Array.from({ length: n }, (_, i) => ({ qty: 1, name: `Card ${i}` }))

describe('resolveDeck em lote', () => {
  it('usa a impressão no idioma e cai para inglês quando não existe', async () => {
    const api = fakeApi()
    const r = await resolveDeck([{ qty: 4, name: 'Lightning Bolt' }, { qty: 1, name: 'Sol Ring' }, { qty: 1, name: 'Nope' }], 'pt', new ScryfallClient(api))
    expect(r.notFound).toEqual(['Nope'])
    expect(r.cards.map((c) => [c.printing.printedName, c.printing.lang, c.fallback])).toEqual([
      ['Lightning Bolt (pt)', 'pt', false],
      ['Sol Ring', 'en', true],
    ])
    expect(r.cards[0].printing.faces[0]).toEqual({ name: 'Lightning Bolt (pt)', normal: 'https://img/n/pt/Lightning Bolt.jpg', large: 'https://img/l/pt/Lightning Bolt.jpg' })
  })

  it('100 cartas em poucas requisições (75 por /collection + buscas OR)', async () => {
    const api = fakeApi()
    const r = await resolveDeck(deck(100), 'pt', new ScryfallClient(api))
    expect(r.cards).toHaveLength(100)
    expect(api.calls.filter((c) => c.url.endsWith('/collection'))).toHaveLength(2)
    expect(r.requests).toBeLessThanOrEqual(10)
    // e em inglês só o /collection
    const en = fakeApi()
    expect((await resolveDeck(deck(100), 'en', new ScryfallClient(en))).requests).toBe(2)
  })

  it('carta com set+número vai pelo identificador exato', async () => {
    const api = fakeApi()
    const r = await resolveDeck([{ qty: 1, name: 'Printed', set: 'abc', collector: '7' }], 'en', new ScryfallClient(api))
    expect(r.cards[0].printing.set).toBe('abc')
  })

  it('consultas OR respeitam o tamanho máximo de URL', () => {
    const qs = orQueries(deck(200).map((d) => d.name), 'lang:pt', 1000)
    expect(qs.length).toBeGreaterThan(1)
    for (const q of qs) expect(encodeURIComponent(q).length).toBeLessThanOrEqual(1000)
    expect(qs.join(' ').match(/!"/g)).toHaveLength(200)
  })
})

describe('limites da Scryfall', () => {
  it('busca/collection a ~2 req/s; demais a < 10 req/s', async () => {
    const api = fakeApi()
    const sf = new ScryfallClient(api)
    await resolveDeck(deck(160), 'pt', sf)
    const slow = api.calls
    for (let i = 1; i < slow.length; i++) expect(slow[i].at - slow[i - 1].at).toBeGreaterThanOrEqual(SLOW_INTERVAL_MS)
    expect(FAST_INTERVAL_MS).toBeGreaterThanOrEqual(100)
  })

  it('respeita o Retry-After do 429', async () => {
    const api = fakeApi({ rateLimitOnce: true })
    const r = await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'en', new ScryfallClient(api))
    expect(r.cards).toHaveLength(1)
    expect(api.calls[1].at - api.calls[0].at).toBeGreaterThanOrEqual(7000)
  })

  it('cacheia (inclusive 404) e expira em 24 h', async () => {
    const api = fakeApi()
    const cache = memoryKV()
    await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'pt', new ScryfallClient({ ...api, cache }))
    const n = api.calls.length
    await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'pt', new ScryfallClient({ ...api, cache }))
    expect(api.calls.length).toBe(n)
    await api.sleep(25 * 3600 * 1000)
    await resolveDeck([{ qty: 1, name: 'Lightning Bolt' }], 'pt', new ScryfallClient({ ...api, cache }))
    expect(api.calls.length).toBe(2 * n)
  })
})

describe('listPrintings', () => {
  it('lista primeiro o idioma pedido e depois inglês', async () => {
    const api = fakeApi()
    const p = await listPrintings('o-X', 'pt', new ScryfallClient(api))
    expect(p.map((x) => x.lang)).toEqual(['pt', 'pt', 'en', 'en'])
  })
})
