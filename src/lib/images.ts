import type { KV } from './cache'
import type { ImageBytes } from './plan'

/** Baixa imagens com limite de paralelismo, cache (IndexedDB) e progresso. */
export async function fetchImages(
  urls: string[],
  opts: { concurrency?: number; cache?: KV; fetch?: typeof fetch; onProgress?: (done: number, total: number) => void } = {},
): Promise<Map<string, ImageBytes>> {
  const unique = [...new Set(urls)]
  const out = new Map<string, ImageBytes>()
  const f = opts.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a))
  let next = 0
  let done = 0
  const one = async (url: string): Promise<ImageBytes> => {
    const hit = await opts.cache?.get<ImageBytes>(url)
    if (hit) return hit
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await f(url)
        if (!res.ok) throw new Error(`Imagem falhou (${res.status})`)
        const bytes = new Uint8Array(await res.arrayBuffer())
        const img: ImageBytes = { bytes, mime: bytes[0] === 0x89 ? 'image/png' : 'image/jpeg' }
        await opts.cache?.set(url, img)
        return img
      } catch (e) {
        if (attempt >= 2) throw e
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(opts.concurrency ?? 8, unique.length) }, async () => {
      while (next < unique.length) {
        const url = unique[next++]
        out.set(url, await one(url))
        opts.onProgress?.(++done, unique.length)
      }
    }),
  )
  return out
}
