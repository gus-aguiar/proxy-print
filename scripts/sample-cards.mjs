// Gera public/exemplo/<id>.jpg: cartas de EXEMPLO originais (63x88 mm a 300 dpi) para o deck de
// demonstração funcionar sem rede. Nenhuma arte, moldura ou marca de terceiros. Rode: npm run exemplo
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

export const SAMPLE_CARDS = [
  { id: 'dragao-ametista', name: 'Dragão de Ametista', type: 'Criatura — Dragão', cost: 5, a: '#5b2a9e', b: '#e07bff', glyph: 'wing', text: 'Voa. Quando entra, revela o topo do grimório.', pt: '5/5' },
  { id: 'coruja-astral', name: 'Coruja Astral', type: 'Criatura — Ave', cost: 2, a: '#1d3f7a', b: '#7fd3ff', glyph: 'moon', text: 'Voa. Olhe a próxima carta antes de comprar.', pt: '1/2' },
  { id: 'faisca-arcana', name: 'Faísca Arcana', type: 'Feitiço instantâneo', cost: 1, a: '#7a1d2a', b: '#ffb36b', glyph: 'bolt', text: 'Causa 3 de dano a qualquer alvo.' },
  { id: 'bosque-sussurrante', name: 'Bosque Sussurrante', type: 'Terreno', cost: 0, a: '#1f5a3a', b: '#b6f08c', glyph: 'tree', text: 'Adiciona uma mana verde.' },
  { id: 'reliquia-solar', name: 'Relíquia Solar', type: 'Artefato', cost: 1, a: '#6b5320', b: '#ffe08a', glyph: 'sun', text: 'Adiciona duas manas incolores.' },
  { id: 'eco-do-vazio', name: 'Eco do Vazio', type: 'Encantamento', cost: 3, a: '#2a1846', b: '#b9a2ff', glyph: 'eye', text: 'No início do turno, cada jogador descarta uma carta.' },
]

const W = 63, H = 88
const GLYPH = {
  wing: 'M20 30 Q30 10 44 22 Q38 24 40 30 Q34 28 32 34 Q28 28 20 30Z',
  moon: 'M38 14 A12 12 0 1 0 38 38 A9 9 0 1 1 38 14Z',
  bolt: 'M34 10 L24 28 L31 28 L27 42 L40 22 L33 22 L37 10Z',
  tree: 'M31.5 10 L42 28 L36 28 L42 36 L21 36 L27 28 L21 28Z M30 36 H33 V42 H30Z',
  sun: 'M31.5 18 A8 8 0 1 0 31.6 18Z M31.5 9 V13 M31.5 39 V43 M18 26 H22 M41 26 H45 M22 16 L25 19 M41 16 L38 19 M22 36 L25 33 M41 36 L38 33',
  eye: 'M17 26 Q31.5 12 46 26 Q31.5 40 17 26Z M31.5 21 A5 5 0 1 0 31.6 21Z',
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function wrap(text, max = 30) {
  const out = []
  let line = ''
  for (const w of text.split(' ')) {
    if ((line + ' ' + w).trim().length > max) { out.push(line); line = w } else line = (line + ' ' + w).trim()
  }
  return [...out, line]
}

export function sampleSvg(c) {
  const lines = wrap(c.text)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="#120b1f"/></linearGradient>
    <radialGradient id="art" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="${c.b}" stop-opacity="0.9"/><stop offset="1" stop-color="${c.a}"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" rx="3" fill="#120b1f"/>
  <rect x="2.5" y="2.5" width="${W - 5}" height="${H - 5}" rx="2" fill="url(#bg)" stroke="${c.b}" stroke-width="0.4"/>
  <rect x="5" y="5" width="${W - 10}" height="7" rx="1.2" fill="#f4eefc" opacity="0.92"/>
  <text x="7" y="10" font-family="DejaVu Serif, serif" font-size="3.4" font-weight="bold" fill="#1f1433">${esc(c.name)}</text>
  ${c.cost ? `<circle cx="${W - 8.5}" cy="8.5" r="2.6" fill="${c.a}" stroke="${c.b}" stroke-width="0.3"/><text x="${W - 8.5}" y="9.8" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="3.4" font-weight="bold" fill="#fff">${c.cost}</text>` : ''}
  <rect x="5" y="13.5" width="${W - 10}" height="34" rx="1" fill="url(#art)" stroke="#120b1f" stroke-width="0.4"/>
  <path d="${GLYPH[c.glyph]}" fill="#ffffff" fill-opacity="0.85" stroke="#ffffff" stroke-width="0.8" stroke-linejoin="round" transform="translate(0 4.5)"/>
  <rect x="5" y="49" width="${W - 10}" height="5.4" rx="1" fill="#f4eefc" opacity="0.92"/>
  <text x="7" y="52.8" font-family="DejaVu Sans, sans-serif" font-size="2.6" fill="#1f1433">${esc(c.type)}</text>
  <rect x="5" y="56" width="${W - 10}" height="22" rx="1" fill="#faf7ff" opacity="0.95"/>
  ${lines.map((l, i) => `<text x="7.5" y="${61.5 + i * 3.8}" font-family="DejaVu Serif, serif" font-size="2.7" fill="#1f1433">${esc(l)}</text>`).join('')}
  ${c.pt ? `<rect x="${W - 15}" y="75" width="10" height="5" rx="1.2" fill="#f4eefc" stroke="${c.a}" stroke-width="0.4"/><text x="${W - 10}" y="78.8" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="3" font-weight="bold" fill="#1f1433">${c.pt}</text>` : ''}
  <rect x="5" y="80.6" width="16" height="3.6" rx="1.8" fill="#ffd84a"/>
  <text x="13" y="83.2" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="2.3" font-weight="bold" fill="#1f1433">EXEMPLO</text>
  <text x="${W - 5}" y="83.2" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="1.9" fill="#f4eefc" opacity="0.85">carta fictícia · proxy-print</text>
</svg>`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = new URL('../public/exemplo/', import.meta.url)
  mkdirSync(out, { recursive: true })
  for (const c of SAMPLE_CARDS) {
    const img = sharp(Buffer.from(sampleSvg(c)), { density: 300 }).resize(744, 1039).flatten({ background: '#120b1f' })
    await img.clone().jpeg({ quality: 86, mozjpeg: true }).withMetadata({ density: 300 }).toFile(new URL(`${c.id}.jpg`, out).pathname)
    await img.clone().resize(488).webp({ quality: 80 }).toFile(new URL(`${c.id}.thumb.webp`, out).pathname)
    console.log(c.id)
  }
  writeFileSync(new URL('../src/lib/sample.manifest.json', import.meta.url).pathname, JSON.stringify(SAMPLE_CARDS.map(({ id, name }) => ({ id, name })), null, 2) + '\n')
}
