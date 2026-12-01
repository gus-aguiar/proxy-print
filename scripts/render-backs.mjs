// Gera public/backs/<id>.jpg (69x94 mm a 300 dpi) e <id>.thumb.webp. Rode: npm run backs
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { BACKS, PX_H, PX_W, svgFor } from './backs-art.mjs'

const out = new URL('../public/backs/', import.meta.url)
mkdirSync(out, { recursive: true })
const manifest = []
for (const b of BACKS) {
  const svg = Buffer.from(svgFor(b))
  const img = sharp(svg, { density: 72 }).resize(PX_W, PX_H).flatten({ background: '#000' })
  await img.clone().jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true }).withMetadata({ density: 300 }).toFile(new URL(`${b.id}.jpg`, out).pathname)
  await img.clone().resize(240).webp({ quality: 82 }).toFile(new URL(`${b.id}.thumb.webp`, out).pathname)
  manifest.push({ id: b.id, label: b.label, ink: b.ink })
  console.log(`${b.id}.jpg ${PX_W}x${PX_H}`)
}
writeFileSync(new URL('../src/lib/backs.manifest.json', import.meta.url).pathname, JSON.stringify(manifest, null, 2) + '\n')
