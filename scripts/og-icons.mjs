// Gera og.png (1200x630), ícones PWA e o favicon a partir do logo do app e das cartas de exemplo.
// Nada de terceiros: só desenhos próprios. Rode: npm run og
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const pub = (p) => new URL(`../public/${p}`, import.meta.url).pathname
const LOGO = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${bg ? `<rect width="40" height="40" fill="${bg}"/>` : ''}<rect x="7" y="4" width="22" height="30" rx="3" transform="rotate(-10 18 19)" fill="#c4b0f5"/><rect x="12" y="6" width="22" height="30" rx="3" fill="#6d28d9"/><path d="M23 13l1.6 4.4L29 19l-4.4 1.6L23 25l-1.6-4.4L17 19l4.4-1.6z" fill="#fff"/></svg>`
// maskable: logo dentro da zona segura (80%)
const MASK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#1a0b33"/><g transform="translate(6 6) scale(.7)"><rect x="7" y="4" width="22" height="30" rx="3" transform="rotate(-10 18 19)" fill="#c4b0f5"/><rect x="12" y="6" width="22" height="30" rx="3" fill="#b794ff"/><path d="M23 13l1.6 4.4L29 19l-4.4 1.6L23 25l-1.6-4.4L17 19l4.4-1.6z" fill="#1a0b33"/></g></svg>`

writeFileSync(pub('favicon.svg'), LOGO() + '\n')
const svg = (s) => sharp(Buffer.from(s), { density: 1200 })
await svg(LOGO('#f6f2fd')).resize(180).png().toFile(pub('icons/apple-touch-icon.png'))
for (const n of [192, 512]) {
  await svg(LOGO()).resize(n).png().toFile(pub(`icons/icon-${n}.png`))
  await svg(MASK).resize(n).png().toFile(pub(`icons/maskable-${n}.png`))
}

// og:image — texto à esquerda, folha impressa com cartas de exemplo à direita
const ids = ['dragao-ametista', 'coruja-astral', 'faisca-arcana', 'bosque-sussurrante', 'reliquia-solar', 'eco-do-vazio', 'faisca-arcana', 'dragao-ametista', 'bosque-sussurrante']
const cw = 112, ch = 156, sx = 760, sy = 92
const cards = ids.map((id, i) => `<image href="data:image/jpeg;base64,${readFileSync(pub(`exemplo/${id}.jpg`)).toString('base64')}" x="${sx + 26 + (i % 3) * cw}" y="${sy + 30 + Math.floor(i / 3) * ch}" width="${cw}" height="${ch}"/>`).join('')
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><radialGradient id="g" cx="20%" cy="0%" r="110%"><stop offset="0" stop-color="#3a1a6e"/><stop offset="1" stop-color="#120b1f"/></radialGradient>
<filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#000" flood-opacity=".5"/></filter></defs>
<rect width="1200" height="630" fill="url(#g)"/>
<g transform="translate(72 70) scale(1.6)">${LOGO().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>
<text x="148" y="113" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="34" fill="#f1ebff">Proxy Print</text>
<text font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="54" fill="#ffffff" letter-spacing="-1"><tspan x="72" y="230">Proxies de Magic</tspan><tspan x="72" y="296">prontas para cortar</tspan></text>
<text font-family="DejaVu Sans, sans-serif" font-size="26" fill="#cbbbe8"><tspan x="72" y="368">PDF A4/Carta no seu idioma,</tspan><tspan x="72" y="404">arte por carta e verso alinhado.</tspan></text>
<rect x="72" y="460" width="330" height="58" rx="14" fill="#b794ff"/><text x="237" y="497" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="24" fill="#1a0b33">Grátis, no navegador</text>
<text x="72" y="572" font-family="DejaVu Sans, sans-serif" font-size="17" fill="#9a8ab8">Não oficial · uso pessoal, não vender · cartas da imagem são fictícias</text>
<g transform="rotate(5 ${sx + 190} 330)"><rect x="${sx + 30}" y="${sy}" width="380" height="520" rx="6" fill="#5b2a9e"/></g>
<g transform="rotate(-3 ${sx + 190} 330)" filter="url(#s)"><rect x="${sx}" y="${sy - 10}" width="388" height="540" rx="6" fill="#fff"/>${cards}</g>
</svg>`
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(pub('og.png'))
console.log('og.png, icons/*, favicon.svg')
