// Mede o fluxo NOVO com rede real. Rode: BENCH=1 npx vitest run bench/new.bench.test.ts
import { readFileSync } from 'node:fs'
import { it } from 'vitest'
import { memoryKV } from '../src/lib/cache'
import { fetchImages } from '../src/lib/images'
import { parseDeckList } from '../src/lib/parse'
import { buildPdf } from '../src/lib/pdf'
import { ScryfallClient, resolveDeck } from '../src/lib/scryfall'

const UA = { 'User-Agent': 'proxy-print-bench/0.1' }
const f = ((u: string, i?: RequestInit) => fetch(u, { ...i, headers: { ...(i?.headers as object), ...UA } })) as typeof fetch
it.runIf(process.env.BENCH)('novo: deck de 100+ cartas em pt (frio e com cache)', async () => {
  const entries = parseDeckList(readFileSync('bench/deck100.txt', 'utf8'))
  const apiCache = memoryKV(), imgCache = memoryKV()
  const back = { kind: 'image' as const, bytes: new Uint8Array(readFileSync('public/backs/sigilo-estelar.jpg')), mime: 'image/jpeg' as const, artMm: { w: 69, h: 94 } }
  for (const run of ['frio', 'cache']) {
    const t0 = performance.now()
    const r = await resolveDeck(entries, 'pt', new ScryfallClient({ fetch: f, cache: apiCache }))
    const t1 = performance.now()
    const faces = r.cards.flatMap((c) => Array.from({ length: c.entry.qty }, () => c.printing.faces).flat())
    const prev = await fetchImages(faces.map((x) => x.normal), { concurrency: 8, fetch: f })
    const t1b = performance.now()
    const imgs = await fetchImages(faces.map((x) => x.large), { concurrency: 8, fetch: f, cache: imgCache })
    const t2 = performance.now()
    const pdf = await buildPdf(faces.map((x) => imgs.get(x.large)!), { paper: 'a4', margin: 5, bleed: 0, gap: 0, cutLines: 'marks', flip: 'long', back, bleedColor: [0, 0, 0] })
    const t3 = performance.now()
    console.log(JSON.stringify({ run, cartas: faces.length, requisicoesApi: r.requests, emIngles: r.cards.filter((c) => c.fallback).length, naoAchadas: r.notFound, buscaMs: Math.round(t1 - t0), previaNormalMs: Math.round(t1b - t1), previaImgs: prev.size, imagensLargeMs: Math.round(t2 - t1b), pdfMs: Math.round(t3 - t2), ateBaixarMs: Math.round(t3 - t1b + (t1 - t0)), pdfMB: +(pdf.length / 1e6).toFixed(1) }))
  }
}, 600_000)
