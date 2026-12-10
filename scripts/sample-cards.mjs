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
// Cenas ilustradas por código dentro da janela de arte (x 5–58, y 13.5–47.5).
function rnd(seed) { let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296) }
const starsIn = (seed, n, c) => { const r = rnd(seed); let o = ''; for (let k = 0; k < n; k++) o += `<circle cx="${(5 + r() * 53).toFixed(2)}" cy="${(14 + r() * 18).toFixed(2)}" r="${(0.08 + r() ** 3 * 0.35).toFixed(2)}" fill="${c}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`; return o }
const hills = (y, c, amp, seed) => { const r = rnd(seed); let d = `M5 ${y}`; for (let x = 5; x <= 58; x += 5.3) d += ` Q${x + 2.6} ${y - amp * r()} ${x + 5.3} ${y - amp * 0.3 * r()}`; return `<path d="${d} V47.5 H5Z" fill="${c}"/>` }
const SCENE = {
  wing: (c) => `${starsIn(3, 40, '#fff')}<circle cx="46" cy="20" r="4" fill="#ffe6ff" opacity=".8"/>
    ${hills(42, '#2a0f4d', 7, 1)}${hills(46, '#160828', 4, 2)}
    <g transform="translate(31 30)"><path d="M0 0 Q-8 -10 -20 -6 Q-13 -4 -12 0 Q-7 -2 -5 3 Q-3 0 0 0Z" fill="#c07bff" stroke="#f3dcff" stroke-width=".4"/>
    <path d="M0 0 Q8 -12 21 -8 Q14 -5 13 0 Q8 -2 6 3 Q3 0 0 0Z" fill="#9b4dff" stroke="#f3dcff" stroke-width=".4"/>
    <path d="M-3 2 Q0 -3 3 2 Q4 7 0 11 Q-4 7 -3 2Z" fill="#5b2a9e" stroke="#f3dcff" stroke-width=".4"/>
    <path d="M0 -3 l-1.4 -3 l1.4 1 l1.4 -1Z" fill="#f3dcff"/><path d="M0 11 Q3 14 7 13" fill="none" stroke="#5b2a9e" stroke-width="1"/></g>`,
  moon: (c) => `${starsIn(5, 60, '#dff4ff')}<circle cx="44" cy="21" r="6" fill="#eaf7ff"/><circle cx="46.5" cy="19.5" r="5.2" fill="${c.a}" opacity=".85"/>
    ${hills(44, '#0f2547', 5, 3)}<path d="M14 47.5 V30 M14 34 L9 38 M14 32 L19 35" stroke="#08162c" stroke-width="1.4" fill="none"/>
    <g transform="translate(16 27)"><ellipse rx="3.4" ry="4.2" fill="#c9d9ee" stroke="#08162c" stroke-width=".3"/><circle cx="-1.3" cy="-1.2" r="1.1" fill="#ffd84a"/><circle cx="1.3" cy="-1.2" r="1.1" fill="#ffd84a"/><circle cx="-1.3" cy="-1.2" r=".45" fill="#08162c"/><circle cx="1.3" cy="-1.2" r=".45" fill="#08162c"/><path d="M-.5 0 L0 .9 L.5 0Z" fill="#c78a2a"/><path d="M-3 -3.6 L-2 -5 L-1 -3.8 M3 -3.6 L2 -5 L1 -3.8" stroke="#08162c" stroke-width=".35" fill="#c9d9ee"/></g>`,
  bolt: (c) => `<rect x="5" y="13.5" width="53" height="34" fill="#3a0c14" opacity=".55"/>
    ${[0, 1, 2].map((i) => `<ellipse cx="${18 + i * 13}" cy="${17 + (i % 2) * 2}" rx="11" ry="4" fill="#5a1a24" opacity=".9"/>`).join('')}
    <path d="M33 16 L27 28 L31 28 L26 40 L37 25 L33 25 L37 16Z" fill="#fff3c4" stroke="#ffb36b" stroke-width=".8"/>
    <path d="M30 29 L22 33 M31 34 L40 38 M29 22 L21 24" stroke="#ffd9a0" stroke-width=".35"/>
    <ellipse cx="31.5" cy="44" rx="14" ry="2.6" fill="#ff8a3d" opacity=".6"/>${hills(46, '#1f0508', 3, 4)}`,
  tree: (c) => `<rect x="5" y="13.5" width="53" height="34" fill="#d9f7b0" opacity=".25"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M${8 + i * 11} 44 l5 -${12 + (i % 2) * 6} l5 ${12 + (i % 2) * 6}Z" fill="#1d4a2e" opacity=".8"/>`).join('')}
    <path d="M31.5 15 L41 30 L37 30 L44 39 L19 39 L26 30 L22 30Z" fill="#3f9a4f" stroke="#c9f5a0" stroke-width=".4"/>
    <rect x="30" y="39" width="3" height="5" fill="#5a3a1a"/>${hills(46, '#143322', 2.5, 5)}
    ${starsIn(9, 18, '#f7ffb0').replace(/cy="(\d+\.\d+)"/g, (m, y) => `cy="${(+y + 10).toFixed(2)}"`)}`,
  sun: (c) => `<rect x="5" y="13.5" width="53" height="34" fill="#fff0b0" opacity=".2"/>
    ${Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return `<path d="M${(31.5 + Math.cos(a) * 7).toFixed(2)} ${(28 + Math.sin(a) * 7).toFixed(2)} L${(31.5 + Math.cos(a) * (k % 2 ? 11 : 14)).toFixed(2)} ${(28 + Math.sin(a) * (k % 2 ? 11 : 14)).toFixed(2)}" stroke="#ffe08a" stroke-width="${k % 2 ? .5 : .9}"/>` }).join('')}
    <circle cx="31.5" cy="28" r="6.4" fill="#ffd84a" stroke="#fff6cf" stroke-width=".6"/><circle cx="31.5" cy="28" r="3.6" fill="none" stroke="#8a6a1a" stroke-width=".4"/><path d="M31.5 24.4 L33 28 L31.5 31.6 L30 28Z" fill="#8a6a1a"/>
    <path d="M22 47.5 L24 41 H39 L41 47.5Z" fill="#3a2c10"/><rect x="23" y="40" width="17" height="1.6" fill="#c9a43a"/>`,
  eye: (c) => `${starsIn(11, 50, '#e6dcff')}<circle cx="31.5" cy="30" r="13" fill="none" stroke="#7d5cd6" stroke-width=".3" stroke-dasharray=".8 .8"/><circle cx="31.5" cy="30" r="10" fill="#120b1f" opacity=".7"/>
    <path d="M19 30 Q31.5 19 44 30 Q31.5 41 19 30Z" fill="#efe8ff" stroke="#b9a2ff" stroke-width=".6"/>
    <circle cx="31.5" cy="30" r="4.6" fill="#6a4bd8"/><circle cx="31.5" cy="30" r="2" fill="#120b1f"/><circle cx="33" cy="28.6" r=".8" fill="#fff"/>
    ${Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return `<path d="M${(31.5 + Math.cos(a) * 15).toFixed(2)} ${(30 + Math.sin(a) * 15).toFixed(2)} l.8 .8 l-.8 .8 l-.8 -.8Z" fill="#b9a2ff"/>` }).join('')}`,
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
  <clipPath id="w"><rect x="5" y="13.5" width="${W - 10}" height="34" rx="1"/></clipPath>
  <g clip-path="url(#w)">${SCENE[c.glyph](c)}</g>
  <rect x="5" y="13.5" width="${W - 10}" height="34" rx="1" fill="none" stroke="#120b1f" stroke-width="0.4"/>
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
