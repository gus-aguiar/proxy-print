// Gera public/exemplo/<id>.jpg: cartas de EXEMPLO originais (63x88 mm a 300 dpi) para o deck de
// demonstração funcionar sem rede. Nenhuma arte, moldura ou marca de terceiros. Rode: npm run exemplo
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

export const SAMPLE_CARDS = [
  { id: 'dragao-ametista', en: { name: 'Amethyst Dragon', type: 'Creature — Dragon', text: 'Flying. When it enters, reveal the top card of your library.' }, name: 'Dragão de Ametista', type: 'Criatura — Dragão', cost: 5, a: '#5b2a9e', b: '#e07bff', glyph: 'wing', text: 'Voa. Quando entra, revela o topo do grimório.', pt: '5/5' },
  { id: 'coruja-astral', en: { name: 'Astral Owl', type: 'Creature — Bird', text: 'Flying. Look at the next card before you draw.' }, name: 'Coruja Astral', type: 'Criatura — Ave', cost: 2, a: '#1d3f7a', b: '#7fd3ff', glyph: 'moon', text: 'Voa. Olhe a próxima carta antes de comprar.', pt: '1/2' },
  { id: 'faisca-arcana', en: { name: 'Arcane Spark', type: 'Instant', text: 'Deals 3 damage to any target.' }, name: 'Faísca Arcana', type: 'Feitiço instantâneo', cost: 1, a: '#7a1d2a', b: '#ffb36b', glyph: 'bolt', text: 'Causa 3 de dano a qualquer alvo.' },
  { id: 'bosque-sussurrante', en: { name: 'Whispering Grove', type: 'Land', text: 'Adds one green mana.' }, name: 'Bosque Sussurrante', type: 'Terreno', cost: 0, a: '#1f5a3a', b: '#b6f08c', glyph: 'tree', text: 'Adiciona uma mana verde.' },
  { id: 'floresta-basica', en: { name: 'Forest', type: 'Basic Land — Forest', text: '(Adds one green mana.)' }, name: 'Floresta', type: 'Terreno Básico — Floresta', cost: 0, a: '#24603c', b: '#d6f5a8', glyph: 'tree', text: '(Adiciona uma mana verde.)' },
  { id: 'reliquia-solar', en: { name: 'Solar Relic', type: 'Artifact', text: 'Adds two colorless mana.' }, name: 'Relíquia Solar', type: 'Artefato', cost: 1, a: '#6b5320', b: '#ffe08a', glyph: 'sun', text: 'Adiciona duas manas incolores.' },
  { id: 'eco-do-vazio', en: { name: 'Echo of the Void', type: 'Enchantment', text: 'At the start of each turn, each player discards a card.' }, name: 'Eco do Vazio', type: 'Encantamento', cost: 3, a: '#2a1846', b: '#b9a2ff', glyph: 'eye', text: 'No início do turno, cada jogador descarta uma carta.' },
]

const W = 63, H = 88
// Cenas ilustradas por código dentro da janela de arte (x 5–58, y 13.5–47.5).
function rnd(seed) { let a = seed >>> 0; return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296) }
const starsIn = (seed, n, c) => { const r = rnd(seed); let o = ''; for (let k = 0; k < n; k++) o += `<circle cx="${(5 + r() * 53).toFixed(2)}" cy="${(14 + r() * 18).toFixed(2)}" r="${(0.08 + r() ** 3 * 0.35).toFixed(2)}" fill="${c}" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`; return o }
const hills = (y, c, amp, seed) => { const r = rnd(seed); let d = `M5 ${y}`; for (let x = 5; x <= 58; x += 5.3) d += ` Q${x + 2.6} ${y - amp * r()} ${x + 5.3} ${y - amp * 0.3 * r()}`; return `<path d="${d} V47.5 H5Z" fill="${c}"/>` }
const SCENE = {
  wing: (c) => `${starsIn(3, 40, '#fff')}<circle cx="49" cy="19" r="3.4" fill="#ffe6ff" opacity=".85"/>
    ${hills(43, '#2a0f4d', 6, 1)}
    <defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c58cff"/><stop offset="1" stop-color="#5b2a9e"/></linearGradient></defs>
    <path d="M24 33 Q14 36 11 31 Q8 26 13 25 Q11 28 14 30 Q18 32 24 30Z" fill="url(#dg)" stroke="#f3dcff" stroke-width=".3"/>
    <path d="M11.2 25.4 l-2.2 -1.6 l2.6 -.4Z" fill="#f3dcff"/>
    <path d="M26 29 Q22 14 34 15 Q30 18 33 21 Q36 19 40 21 Q36 23 37 26 Q33 26 31 30Z" fill="#9b4dff" stroke="#f3dcff" stroke-width=".35" opacity=".95"/>
    <path d="M26.5 28.5 L33.5 16 M28.5 29 L37 22 M30 29.5 L36.5 26" stroke="#f3dcff" stroke-width=".25" opacity=".7"/>
    <ellipse cx="29" cy="33" rx="8" ry="4.6" fill="url(#dg)" stroke="#f3dcff" stroke-width=".35"/>
    <path d="M33 31 Q38 30 39 25 Q40 21 43 20 L45 21.5 Q42 23 42 26 Q41 32 35 35Z" fill="url(#dg)" stroke="#f3dcff" stroke-width=".35"/>
    <path d="M42.5 19.2 Q46 18 49.5 20 L48.5 21.6 Q46 21.4 44.6 22.4Z" fill="#b479ff" stroke="#f3dcff" stroke-width=".35"/>
    <path d="M43.2 19.4 L41.2 15.6 L44.4 18.8 M44.6 19 L44 15.2 L45.6 18.8" fill="#f3dcff" stroke="#f3dcff" stroke-width=".3" stroke-linejoin="round"/>
    <circle cx="46.2" cy="19.8" r=".45" fill="#ffd84a"/>
    <path d="M23 35 Q22 38 23 41 h3 l-.6 -.8 Q25 38 27 36Z M30 36.5 Q31 39 30.5 41.6 h3 l-.6 -.8 Q32.8 39 33.5 36Z M34.5 34 Q36.5 37 36.4 40.6 h2.8 l-.6 -.8 Q38.6 37 37 33Z" fill="#6a33b0" stroke="#f3dcff" stroke-width=".3"/>
    <path d="M24 35.5 Q29 37.6 35 35" fill="none" stroke="#f3dcff" stroke-width=".25" opacity=".6"/>
    ${hills(47, '#160828', 3, 2)}`,
  moon: (c) => `${starsIn(5, 60, '#dff4ff')}<circle cx="46" cy="20" r="5.5" fill="#eaf7ff"/><circle cx="48.3" cy="18.6" r="4.8" fill="${c.a}" opacity=".85"/>
    ${hills(45, '#0f2547', 4, 3)}
    <defs><radialGradient id="og" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#e3d2b4"/><stop offset=".6" stop-color="#a7865c"/><stop offset="1" stop-color="#5c4128"/></radialGradient></defs>
    <path d="M5 38.6 Q20 36.4 40 37.6 Q46 38 50 36" fill="none" stroke="#2b1a0e" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M38 37.6 q4 -3 7 -2.4" fill="none" stroke="#2b1a0e" stroke-width=".8"/><ellipse cx="45.6" cy="34.8" rx="1.8" ry=".8" fill="#2f6b3a" transform="rotate(-20 45.6 34.8)"/>
    <g transform="translate(24 28)">
      <ellipse cx="0" cy="2.5" rx="7" ry="8.2" fill="url(#og)" stroke="#3a2614" stroke-width=".35"/>
      <path d="M-6.4 -.5 Q-9 5 -5 10 Q-4 4 -6.4 -.5Z M6.4 -.5 Q9 5 5 10 Q4 4 6.4 -.5Z" fill="#7a5a36" stroke="#3a2614" stroke-width=".3"/>
      <ellipse cx="0" cy="5" rx="4.2" ry="4.6" fill="#f1e4cb"/>
      ${[[-2, 3], [0, 3], [2, 3], [-1, 5], [1, 5], [-2, 7], [0, 7], [2, 7]].map(([x, y]) => `<path d="M${x - .7} ${y} q.7 .9 1.4 0" fill="none" stroke="#8a6a44" stroke-width=".3"/>`).join('')}
      <path d="M-6 -4.5 Q0 -2 6 -4.5 Q6.5 -9 4.5 -10.5 L3.4 -8.4 Q0 -9.4 -3.4 -8.4 L-4.5 -10.5 Q-6.5 -9 -6 -4.5Z" fill="url(#og)" stroke="#3a2614" stroke-width=".35"/>
      <circle cx="-2.4" cy="-5.6" r="2.3" fill="#f6ecd8"/><circle cx="2.4" cy="-5.6" r="2.3" fill="#f6ecd8"/>
      <circle cx="-2.4" cy="-5.6" r="1.4" fill="#ffc83a"/><circle cx="2.4" cy="-5.6" r="1.4" fill="#ffc83a"/>
      <circle cx="-2.4" cy="-5.6" r=".7" fill="#120b1f"/><circle cx="2.4" cy="-5.6" r=".7" fill="#120b1f"/>
      <circle cx="-2" cy="-6" r=".25" fill="#fff"/><circle cx="2.8" cy="-6" r=".25" fill="#fff"/>
      <path d="M-.6 -4.4 L0 -2.8 L.6 -4.4Z" fill="#c78a2a"/>
      <path d="M-2.6 10.2 l-.6 .8 M-2 10.4 v.9 M-1.4 10.2 l.6 .8 M1.4 10.2 l-.6 .8 M2 10.4 v.9 M2.6 10.2 l.6 .8" stroke="#3a2614" stroke-width=".35" stroke-linecap="round"/>
    </g>`,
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

// lang 'en': mesma carta com textos em inglês (arquivos <id>.en.*)
export function sampleSvg(card, lang = 'pt') {
  const c = lang === 'en' ? { ...card, ...card.en } : card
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
  <text x="13" y="83.2" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="2.3" font-weight="bold" fill="#1f1433">${lang === 'en' ? 'SAMPLE' : 'EXEMPLO'}</text>
  <text x="${W - 5}" y="83.2" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="1.9" fill="#f4eefc" opacity="0.85">${lang === 'en' ? 'made-up card · proxy-print' : 'carta fictícia · proxy-print'}</text>
</svg>`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = new URL('../public/exemplo/', import.meta.url)
  mkdirSync(out, { recursive: true })
  for (const c of SAMPLE_CARDS) for (const lang of ['pt', 'en']) {
    const sfx = lang === 'en' ? '.en' : ''
    const img = sharp(Buffer.from(sampleSvg(c, lang)), { density: 300 }).resize(744, 1039).flatten({ background: '#120b1f' })
    await img.clone().jpeg({ quality: 86, mozjpeg: true }).withMetadata({ density: 300 }).toFile(new URL(`${c.id}${sfx}.jpg`, out).pathname)
    await img.clone().resize(488).webp({ quality: 80 }).toFile(new URL(`${c.id}${sfx}.thumb.webp`, out).pathname)
    console.log(c.id, lang)
  }
  writeFileSync(new URL('../src/lib/sample.manifest.json', import.meta.url).pathname, JSON.stringify(SAMPLE_CARDS.map(({ id, name, en }) => ({ id, name, nameEn: en.name })), null, 2) + '\n')
}
