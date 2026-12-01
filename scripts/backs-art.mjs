// Versos originais gerados por código. Coordenadas em mm: 69x94 = carta 63x88 + 3 mm de sangria.
// Nenhuma marca ou arte de terceiros. Runas: alfabeto Futhark antigo (domínio público), desenhado em traços.
export const W = 69, H = 94, CX = 34.5, CY = 47
export const BLEED = 3

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const f = (n) => +n.toFixed(3)
const pol = (r, a, cx = CX, cy = CY) => [f(cx + r * Math.cos(a)), f(cy + r * Math.sin(a))]
const TAU = Math.PI * 2

/** Moldura dupla com ornamentos nos cantos (simetria 180°). */
function frame(c, o = {}) {
  const i = 3 + (o.inset ?? 2.4)
  const w = W - 2 * i, h = H - 2 * i
  const corner = (x, y, sx, sy) => {
    const p = (dx, dy) => `${f(x + sx * dx)} ${f(y + sy * dy)}`
    return `<path d="M${p(0, 7)} L${p(0, 0)} L${p(7, 0)}" fill="none" stroke="${c}" stroke-width="0.45"/>
      <path d="M${p(2.2, 2.2)} m-1.2 0 l1.2 -1.2 l1.2 1.2 l-1.2 1.2 z" fill="${c}"/>
      <path d="M${p(1.2, 9)} Q${p(1.2, 1.2)} ${p(9, 1.2)}" fill="none" stroke="${c}" stroke-width="0.25" opacity="0.8"/>`
  }
  return `<g>
    <rect x="${i}" y="${i}" width="${w}" height="${h}" rx="1.6" fill="none" stroke="${c}" stroke-width="0.5"/>
    <rect x="${i + 1.1}" y="${i + 1.1}" width="${w - 2.2}" height="${h - 2.2}" rx="1" fill="none" stroke="${c}" stroke-width="0.18" opacity="0.85"/>
    ${corner(i - 1.3, i - 1.3, 1, 1)}${corner(W - i + 1.3, i - 1.3, -1, 1)}${corner(i - 1.3, H - i + 1.3, 1, -1)}${corner(W - i + 1.3, H - i + 1.3, -1, -1)}
  </g>`
}

function stars(seed, n, color, area = [0, 0, W, H], maxR = 0.32) {
  const r = rng(seed)
  let s = ''
  for (let k = 0; k < n; k++) {
    const x = area[0] + r() * area[2], y = area[1] + r() * area[3], rad = 0.05 + r() ** 3 * maxR
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rad)}" fill="${color}" opacity="${f(0.35 + r() * 0.65)}"/>`
    if (rad > maxR * 0.7) s += `<path d="M${f(x - rad * 4)} ${f(y)} H${f(x + rad * 4)} M${f(x)} ${f(y - rad * 4)} V${f(y + rad * 4)}" stroke="${color}" stroke-width="0.08" opacity="0.7"/>`
  }
  return s
}

/** Estrela de 4 pontas. */
const sparkle = (x, y, r, c) => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}z" fill="${c}"/>`

const bgRadial = (id, inner, outer, cy = '50%') =>
  `<radialGradient id="${id}" cx="50%" cy="${cy}" r="75%"><stop offset="0" stop-color="${inner}"/><stop offset="1" stop-color="${outer}"/></radialGradient>`

const RUNES = [
  'M0 -2V2M0 -2L1.2 -1M0 -0.6L1.2 0.4', // ᚠ
  'M-0.7 2V-2L0.7 -1V2', // ᚢ
  'M-0.6 -2V2M-0.6 -1L0.6 0L-0.6 1', // ᚦ
  'M-0.5 -2V2M-0.5 -2L0.7 -1M-0.5 -0.8L0.7 0.2', // ᚨ
  'M-0.6 2V-2L0.6 -1L-0.6 0L0.6 2', // ᚱ
  'M0.6 -2L-0.6 0L0.6 2', // ᚲ
  'M-1 -2L1 2M1 -2L-1 2', // ᚷ
  'M-0.6 2V-2L0.6 -1L-0.6 0', // ᚹ
  'M-0.7 -2V2M0.7 -2V2M-0.7 -0.6L0.7 0.6', // ᚺ
  'M-0.7 -2V2M0.7 -2V2M-0.7 -1L0.7 0M-0.7 1L0.7 0', // ᛗ
  'M0 -2V2M-1 -1L1 1', // ᚾ
  'M0 -2V2', // ᛁ
  'M-1 0L0 -1.4L1 0L0 1.4ZM-1 0L-1.3 2M1 0L1.3 2', // ᛟ (variação)
  'M-0.8 -1.4L0 0L-0.8 1.4M0.8 -1.4L0 0L0.8 1.4', // ᛃ
  'M0 -2V2M-1 -0.8L0 -2L1 -0.8', // ᛏ
  'M-0.8 -2L0 0L0.8 -2M-0.8 2L0 0L0.8 2', // ᛞ (variação)
  'M-0.7 -2V2M-0.7 -2L0.7 -0.8L-0.7 0L0.7 0.8L-0.7 2', // ᛒ
  'M-1 -1L0 0L1 -1M0 0V2', // ᛉ (invertida)
  'M-1 -2L1 0L-1 2', // ᛊ (variação)
  'M-0.6 -2V2M-0.6 -0.8L0.8 0.6', // ᛚ
]

export const BACKS = [
  {
    id: 'mandala-violeta', label: 'Mandala Violeta', ink: 'tinta média',
    svg() {
      const gold = '#e9c77b'
      let rings = ''
      const petals = (n, r1, r2, w, op) => {
        let s = ''
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU
          const [x1, y1] = pol(r1, a), [x2, y2] = pol(r2, a)
          const [c1x, c1y] = pol((r1 + r2) / 2, a - w), [c2x, c2y] = pol((r1 + r2) / 2, a + w)
          s += `<path d="M${x1} ${y1} Q${c1x} ${c1y} ${x2} ${y2} Q${c2x} ${c2y} ${x1} ${y1}Z" fill="none" stroke="${gold}" stroke-width="0.22" opacity="${op}"/>`
        }
        return s
      }
      rings += petals(8, 2, 7, 0.45, 1) + petals(16, 6, 12, 0.22, 0.95) + petals(24, 11, 17, 0.14, 0.85) + petals(32, 16.5, 22, 0.1, 0.7)
      for (const r of [7, 12.2, 17.4, 22.6]) rings += `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${gold}" stroke-width="0.16" opacity="0.7"/>`
      for (let k = 0; k < 48; k++) { const [x, y] = pol(24, (k / 48) * TAU); rings += `<circle cx="${x}" cy="${y}" r="0.28" fill="${gold}" opacity="0.8"/>` }
      return `<defs>${bgRadial('g', '#5b2a9e', '#170a2e')}
        <radialGradient id="glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#c79bff" stop-opacity="0.55"/><stop offset="1" stop-color="#c79bff" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>
        ${stars(11, 90, '#d9c4ff')}
        <circle cx="${CX}" cy="${CY}" r="26" fill="url(#glow)"/>
        ${rings}
        <circle cx="${CX}" cy="${CY}" r="1.4" fill="${gold}"/>
        ${frame(gold)}`
    },
  },
  {
    id: 'runas-arcanas', label: 'Runas Arcanas', ink: 'tinta média',
    svg() {
      const c = '#b9f3ff', c2 = '#8be0ff'
      let s = ''
      RUNES.forEach((d, k) => {
        const a = (k / RUNES.length) * TAU - Math.PI / 2
        const [x, y] = pol(19.5, a)
        s += `<path transform="translate(${x} ${y}) rotate(${f((a * 180) / Math.PI + 90)}) scale(0.85)" d="${d}" fill="none" stroke="${c}" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/>`
      })
      for (const r of [16.6, 22.4]) s += `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${c2}" stroke-width="0.3"/>`
      s += `<circle cx="${CX}" cy="${CY}" r="23.4" fill="none" stroke="${c2}" stroke-width="0.12" stroke-dasharray="0.6 0.8"/>`
      // heptagrama central
      const n = 7, pts = Array.from({ length: n }, (_, k) => pol(14, (k / n) * TAU - Math.PI / 2))
      s += `<path d="${pts.map((_, k) => (k ? 'L' : 'M') + pts[(k * 3) % n].join(' ')).join('')}Z" fill="none" stroke="${c}" stroke-width="0.3"/>`
      s += `<circle cx="${CX}" cy="${CY}" r="5.2" fill="#1b0d38" stroke="${c}" stroke-width="0.35"/>`
      s += `<path transform="translate(${CX} ${CY}) scale(1.3)" d="${RUNES[12]}" fill="none" stroke="${c}" stroke-width="0.32" stroke-linejoin="round"/>`
      return `<defs>${bgRadial('g', '#3d1d7a', '#0d0620')}
        <radialGradient id="glow"><stop offset="0" stop-color="#5ee0ff" stop-opacity="0.35"/><stop offset="1" stop-color="#5ee0ff" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>${stars(22, 60, '#bfe9ff')}
        <circle cx="${CX}" cy="${CY}" r="27" fill="url(#glow)"/>${s}${frame(c2)}`
    },
  },
  {
    id: 'ceu-estrelado', label: 'Céu Estrelado', ink: 'tinta alta',
    svg() {
      const r = rng(7)
      const cons = []
      for (let k = 0; k < 7; k++) cons.push([f(14 + r() * 41), f(16 + r() * 62)])
      cons.sort((a, b) => a[1] - b[1])
      const lines = cons.map((p, k) => (k ? 'L' : 'M') + p.join(' ')).join('')
      return `<defs>
        <linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#0b0726"/><stop offset="0.55" stop-color="#2a1263"/><stop offset="1" stop-color="#5a1f7a"/></linearGradient>
        <radialGradient id="n1" cx="30%" cy="35%" r="45%"><stop offset="0" stop-color="#d06bff" stop-opacity="0.55"/><stop offset="1" stop-color="#d06bff" stop-opacity="0"/></radialGradient>
        <radialGradient id="n2" cx="72%" cy="68%" r="40%"><stop offset="0" stop-color="#4fb6ff" stop-opacity="0.45"/><stop offset="1" stop-color="#4fb6ff" stop-opacity="0"/></radialGradient>
        <filter id="blur"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>
        <rect width="${W}" height="${H}" fill="url(#n1)"/><rect width="${W}" height="${H}" fill="url(#n2)"/>
        <ellipse cx="${CX}" cy="${CY}" rx="40" ry="7" transform="rotate(-58 ${CX} ${CY})" fill="#f3d9ff" opacity="0.18" filter="url(#blur)"/>
        ${stars(3, 420, '#ffffff', [0, 0, W, H], 0.22)}
        <path d="${lines}" fill="none" stroke="#f6e7ff" stroke-width="0.14" opacity="0.8"/>
        ${cons.map(([x, y]) => sparkle(x, y, 0.9, '#fff5d6')).join('')}
        <circle cx="52" cy="20" r="4.2" fill="#f7ecd0"/><circle cx="53.6" cy="18.9" r="3.7" fill="#1a0c45"/>
        ${frame('#f0dcab')}`
    },
  },
  {
    id: 'geometria-sagrada', label: 'Geometria Sagrada', ink: 'tinta média',
    svg() {
      const c = '#f2d48a'
      let s = ''
      const R = 5.4
      const seen = new Set()
      for (let q = -4; q <= 4; q++) for (let p = -4; p <= 4; p++) {
        const x = CX + R * (p + q / 2), y = CY + R * q * Math.sqrt(3) / 2
        if (Math.hypot(x - CX, y - CY) > R * 2.01 + 0.01) continue
        const k = `${f(x)},${f(y)}`; if (seen.has(k)) continue; seen.add(k)
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${R}" fill="none" stroke="${c}" stroke-width="0.26"/>`
      }
      s += `<circle cx="${CX}" cy="${CY}" r="${R * 3}" fill="none" stroke="${c}" stroke-width="0.45"/>`
      s += `<circle cx="${CX}" cy="${CY}" r="${R * 3 + 1}" fill="none" stroke="${c}" stroke-width="0.15"/>`
      const hex = (r, rot) => Array.from({ length: 6 }, (_, k) => pol(r, (k / 6) * TAU + rot).join(' '))
      s += `<path d="M${hex(R * 3, -Math.PI / 2).join('L')}Z M${hex(R * 3, Math.PI / 2 ).join('L')}Z" fill="none" stroke="${c}" stroke-width="0.12" opacity="0.6"/>`
      // triângulos do metatron
      const t1 = [0, 2, 4].map((k) => pol(R * 3, (k / 6) * TAU - Math.PI / 2).join(' ')), t2 = [1, 3, 5].map((k) => pol(R * 3, (k / 6) * TAU - Math.PI / 2).join(' '))
      s += `<path d="M${t1.join('L')}Z M${t2.join('L')}Z" fill="none" stroke="${c}" stroke-width="0.2" opacity="0.75"/>`
      return `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b0f57"/><stop offset="0.5" stop-color="#4a1d8c"/><stop offset="1" stop-color="#1a0838"/></linearGradient>
        ${bgRadial('v', '#ffffff10', '#00000055')}</defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#v)"/>
        ${stars(5, 50, '#f2e4ff')}${s}
        ${sparkle(CX, 12, 1.6, c)}${sparkle(CX, H - 12, 1.6, c)}${frame(c)}`
    },
  },
  {
    id: 'portal-lunar', label: 'Portal Lunar', ink: 'tinta média',
    svg() {
      const c = '#efe3ff', gold = '#e8c97f'
      let moons = ''
      const phases = 7
      for (let k = 0; k < phases; k++) {
        const a = Math.PI + (k / (phases - 1)) * Math.PI
        const [x, y] = pol(21, a, CX, CY + 4)
        const t = k / (phases - 1)
        const off = f((t - 0.5) * 5.2)
        moons += `<g><circle cx="${x}" cy="${y}" r="2.3" fill="${c}"/><circle cx="${f(x + off)}" cy="${y}" r="2.3" fill="#271052" opacity="${k === 3 ? 0 : 1}"/><circle cx="${x}" cy="${y}" r="2.3" fill="none" stroke="${gold}" stroke-width="0.15"/></g>`
      }
      return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140733"/><stop offset="1" stop-color="#3f1677"/></linearGradient>
        <radialGradient id="p" cx="50%" cy="58%" r="38%"><stop offset="0" stop-color="#b07aff" stop-opacity="0.9"/><stop offset="0.6" stop-color="#6d32c9" stop-opacity="0.45"/><stop offset="1" stop-color="#6d32c9" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>${stars(9, 120, '#e7dcff')}
        <path d="M${CX - 14} 78 V${CY + 4} A14 14 0 0 1 ${CX + 14} ${CY + 4} V78 Z" fill="url(#p)" stroke="${gold}" stroke-width="0.45"/>
        <path d="M${CX - 11.5} 78 V${CY + 4} A11.5 11.5 0 0 1 ${CX + 11.5} ${CY + 4} V78" fill="none" stroke="${gold}" stroke-width="0.18"/>
        <path d="M${CX - 18} 78 H${CX + 18}" stroke="${gold}" stroke-width="0.4"/>
        <path d="M${CX - 15} 80.5 H${CX + 15}" stroke="${gold}" stroke-width="0.2"/>
        ${moons}
        <circle cx="${CX}" cy="${CY + 10}" r="3.2" fill="${c}"/><circle cx="${CX + 1.4}" cy="${CY + 9.2}" r="2.8" fill="#7f45d6"/>
        ${sparkle(CX, CY - 4, 1.2, '#fff')}${frame(gold)}`
    },
  },
  {
    id: 'vitral-deco', label: 'Vitral Deco', ink: 'tinta alta',
    svg() {
      const gold = '#f0cf7e'
      let rays = ''
      const n = 28
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * TAU, a1 = ((k + 1) / n) * TAU
        const [x0, y0] = pol(60, a0), [x1, y1] = pol(60, a1)
        rays += `<path d="M${CX} ${CY} L${x0} ${y0} L${x1} ${y1}Z" fill="${k % 2 ? '#3a137a' : '#5520a6'}"/>`
      }
      let arcs = ''
      for (const r of [9, 13, 17]) arcs += `<circle cx="${CX}" cy="${CY}" r="${r}" fill="none" stroke="${gold}" stroke-width="${r === 17 ? 0.5 : 0.25}"/>`
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; const [x1, y1] = pol(9, a), [x2, y2] = pol(17, a); arcs += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${gold}" stroke-width="0.25"/>` }
      const step = (y, s) => `<path d="M${CX - 20} ${y} h6 v${s} h6 v${s} h16 v${-s} h6 v${-s} h6" fill="none" stroke="${gold}" stroke-width="0.35"/>`
      return `<rect width="${W}" height="${H}" fill="#24094f"/>${rays}
        <circle cx="${CX}" cy="${CY}" r="17" fill="#1a0640"/>
        <circle cx="${CX}" cy="${CY}" r="9" fill="#7a3fe0"/>
        <circle cx="${CX}" cy="${CY}" r="5" fill="${gold}"/>
        ${arcs}${step(13, 2.4)}${step(H - 13, -2.4)}${frame(gold)}`
    },
  },
  {
    id: 'cristal-ametista', label: 'Cristal Ametista', ink: 'tinta alta',
    svg() {
      const r = rng(17)
      const shard = (cx, cy, h, w, rot, light) => {
        const pts = [[0, -h], [w, -h * 0.55], [w * 0.8, h * 0.6], [0, h * 0.75], [-w * 0.8, h * 0.6], [-w, -h * 0.55]]
        const tr = `translate(${f(cx)} ${f(cy)}) rotate(${f(rot)})`
        const d = 'M' + pts.map((p) => p.map(f).join(' ')).join('L') + 'Z'
        return `<g transform="${tr}"><path d="${d}" fill="url(#cr)" stroke="#f1e2ff" stroke-width="0.18"/>
          <path d="M0 ${f(-h)} L${f(w * 0.25)} ${f(h * 0.7)} M${f(w)} ${f(-h * 0.55)} L${f(w * 0.25)} ${f(h * 0.7)} M${f(-w)} ${f(-h * 0.55)} L${f(w * 0.25)} ${f(h * 0.7)}" stroke="#f6edff" stroke-width="0.12" opacity="${light}"/>
          <path d="M0 ${f(-h)} L${f(w)} ${f(-h * 0.55)} L${f(w * 0.25)} ${f(h * 0.7)}Z" fill="#ffffff" opacity="0.18"/></g>`
      }
      let s = ''
      const list = [[CX, CY + 2, 18, 6.5, 0], [CX - 9, CY + 8, 12, 4.5, -24], [CX + 9.5, CY + 8, 13, 4.6, 22], [CX - 15, CY + 14, 7, 2.8, -42], [CX + 15.5, CY + 14, 7.5, 3, 40]]
      for (const [x, y, h, w, rot] of list.slice().reverse()) s += shard(x, y, h, w, rot, 0.4 + r() * 0.4)
      return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e0b3d"/><stop offset="1" stop-color="#4b1a78"/></linearGradient>
        <linearGradient id="cr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6c8ff"/><stop offset="0.45" stop-color="#9a57e8"/><stop offset="1" stop-color="#3b137a"/></linearGradient>
        <radialGradient id="glow" cx="50%" cy="55%" r="40%"><stop offset="0" stop-color="#c58bff" stop-opacity="0.6"/><stop offset="1" stop-color="#c58bff" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>
        ${stars(31, 70, '#f0e3ff')}${s}
        <ellipse cx="${CX}" cy="${CY + 20}" rx="20" ry="2.2" fill="#12052a" opacity="0.6"/>
        ${sparkle(CX - 6, CY - 12, 1.3, '#fff')}${sparkle(CX + 8, CY - 4, 0.8, '#fff')}${frame('#e3cbff')}`
    },
  },
  {
    id: 'labirinto-astral', label: 'Labirinto Astral', ink: 'tinta média',
    svg() {
      const c = '#d8b8ff'
      const r = rng(42)
      let s = ''
      for (let ring = 1; ring <= 9; ring++) {
        const R = ring * 2.6
        let a = r() * TAU
        const gaps = 1 + (ring % 3)
        for (let g = 0; g < gaps; g++) {
          const span = TAU / gaps - 0.45 - r() * 0.3
          const [x1, y1] = pol(R, a), [x2, y2] = pol(R, a + span)
          s += `<path d="M${x1} ${y1} A${R} ${R} 0 ${span > Math.PI ? 1 : 0} 1 ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="0.55" stroke-linecap="round"/>`
          if (ring < 9) { const [bx, by] = pol(R, a + span * 0.5), [ex, ey] = pol(R + 2.6, a + span * 0.5); s += `<path d="M${bx} ${by} L${ex} ${ey}" stroke="${c}" stroke-width="0.55" stroke-linecap="round"/>` }
          a += TAU / gaps
        }
      }
      return `<defs>${bgRadial('g', '#4a1d8f', '#120527')}
        <radialGradient id="core"><stop offset="0" stop-color="#fff2c8"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>${stars(77, 110, '#eadcff')}
        ${s}<circle cx="${CX}" cy="${CY}" r="3" fill="url(#core)"/>${sparkle(CX, CY, 1.1, '#fff8e0')}${frame(c)}`
    },
  },
  {
    id: 'ondas-etereas', label: 'Ondas Etéreas', ink: 'tinta alta',
    svg() {
      let s = ''
      for (let k = 0; k < 34; k++) {
        const y0 = 4 + k * 2.6, amp = 3 + 2.5 * Math.sin(k * 0.37), ph = k * 0.33
        let d = ''
        for (let x = -2; x <= W + 2; x += 1.5) d += (x === -2 ? 'M' : 'L') + f(x) + ' ' + f(y0 + amp * Math.sin(x / 9 + ph) + 1.6 * Math.sin(x / 4.3 - ph))
        const t = k / 33
        s += `<path d="${d}" fill="none" stroke="url(#ln)" stroke-width="${f(0.18 + 0.22 * Math.sin(t * Math.PI))}" opacity="${f(0.45 + 0.5 * Math.sin(t * Math.PI))}"/>`
      }
      return `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#170a3a"/><stop offset="0.5" stop-color="#3e1683"/><stop offset="1" stop-color="#6b1f73"/></linearGradient>
        <linearGradient id="ln" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fe3ff"/><stop offset="0.5" stop-color="#d9b3ff"/><stop offset="1" stop-color="#ff9ed8"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>${s}
        <circle cx="${CX}" cy="${CY}" r="7.5" fill="#1a0a3d" stroke="#f0e0ff" stroke-width="0.4"/>
        ${sparkle(CX, CY, 4.6, '#f5ebff')}<circle cx="${CX}" cy="${CY}" r="9" fill="none" stroke="#f0e0ff" stroke-width="0.14"/>
        ${frame('#f0e0ff')}`
    },
  },
  {
    id: 'sigilo-estelar', label: 'Sigilo Estelar', ink: 'tinta média',
    svg() {
      const c = '#ffd98a', v = '#c9a6ff'
      const tri = (rot) => 'M' + [0, 1, 2].map((k) => pol(17, (k / 3) * TAU + rot).join(' ')).join('L') + 'Z'
      let ticks = ''
      for (let k = 0; k < 72; k++) { const a = (k / 72) * TAU; const [x1, y1] = pol(21, a), [x2, y2] = pol(k % 6 ? 21.8 : 23, a); ticks += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="${k % 6 ? 0.12 : 0.3}"/>` }
      let orbs = ''
      for (let k = 0; k < 6; k++) { const [x, y] = pol(17, (k / 6) * TAU - Math.PI / 2); orbs += `<circle cx="${x}" cy="${y}" r="1.5" fill="#2a0f5a" stroke="${c}" stroke-width="0.3"/><circle cx="${x}" cy="${y}" r="0.5" fill="${c}"/>` }
      return `<defs>${bgRadial('g', '#3b1574', '#0f0422', '45%')}
        <radialGradient id="eye"><stop offset="0" stop-color="#ffe9b0"/><stop offset="0.5" stop-color="#b57bff"/><stop offset="1" stop-color="#2a0f5a"/></radialGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#g)"/>${stars(13, 140, '#efe4ff')}
        <circle cx="${CX}" cy="${CY}" r="21" fill="none" stroke="${c}" stroke-width="0.35"/>${ticks}
        <circle cx="${CX}" cy="${CY}" r="17" fill="none" stroke="${v}" stroke-width="0.2"/>
        <path d="${tri(-Math.PI / 2)} ${tri(Math.PI / 2)}" fill="none" stroke="${c}" stroke-width="0.35"/>
        <circle cx="${CX}" cy="${CY}" r="8.5" fill="none" stroke="${v}" stroke-width="0.25"/>
        <path d="M${CX - 6.5} ${CY} Q${CX} ${CY - 5} ${CX + 6.5} ${CY} Q${CX} ${CY + 5} ${CX - 6.5} ${CY}Z" fill="#1a0838" stroke="${c}" stroke-width="0.35"/>
        <circle cx="${CX}" cy="${CY}" r="2.4" fill="url(#eye)"/><circle cx="${CX}" cy="${CY}" r="0.8" fill="#12052a"/>
        ${orbs}${frame(c)}`
    },
  },
  {
    id: 'ametista-traco', label: 'Ametista Traço (pouca tinta)', ink: 'economiza tinta',
    svg() {
      const c = '#6d28d9'
      let s = ''
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU
        const [x, y] = pol(8, a)
        s += `<circle cx="${x}" cy="${y}" r="8" fill="none" stroke="${c}" stroke-width="0.22"/>`
      }
      s += `<circle cx="${CX}" cy="${CY}" r="16" fill="none" stroke="${c}" stroke-width="0.4"/><circle cx="${CX}" cy="${CY}" r="17.2" fill="none" stroke="${c}" stroke-width="0.15"/>`
      return `<rect width="${W}" height="${H}" fill="#ffffff"/>${s}${sparkle(CX, 14, 1.4, c)}${sparkle(CX, H - 14, 1.4, c)}${frame(c)}`
    },
  },
]

export const DPI = 300
export const PX_W = Math.round((W / 25.4) * DPI)
export const PX_H = Math.round((H / 25.4) * DPI)

export function svgFor(back) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PX_W}" height="${PX_H}" viewBox="0 0 ${W} ${H}">${back.svg()}</svg>`
}
