import { describe, expect, it } from 'vitest'
import { memoryKV } from '../src/lib/cache'
import { fetchImages } from '../src/lib/images'

describe('fetchImages', () => {
  it('respeita o limite de paralelismo, deduplica, usa cache e reporta progresso', async () => {
    let active = 0, peak = 0, calls = 0
    const fetch = (async () => {
      calls++
      active++
      peak = Math.max(peak, active)
      await new Promise((r) => setTimeout(r, 2))
      active--
      return new Response(new Uint8Array([0xff, 0xd8, 1]))
    }) as unknown as typeof globalThis.fetch
    const urls = Array.from({ length: 30 }, (_, i) => `u${i % 20}`)
    const cache = memoryKV()
    const seen: number[] = []
    const out = await fetchImages(urls, { concurrency: 4, fetch, cache, onProgress: (d) => seen.push(d) })
    expect(out.size).toBe(20)
    expect(calls).toBe(20)
    expect(peak).toBeLessThanOrEqual(4)
    expect(seen.at(-1)).toBe(20)
    await fetchImages(urls, { fetch, cache })
    expect(calls).toBe(20)
  })
})
