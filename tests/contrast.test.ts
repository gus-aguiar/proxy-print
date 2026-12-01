import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/index.css', 'utf8')
function tokens(block: string) {
  const out: Record<string, string> = {}
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)) out[m[1]] = m[2]
  return out
}
const light = tokens(css.slice(0, css.indexOf('@media')))
const dark = tokens(css.slice(css.indexOf(":root[data-theme='dark']")))
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

describe('contraste AA do tema roxo', () => {
  for (const [name, t] of [['claro', light], ['escuro', dark]] as const) {
    const pairs: [string, string, number][] = [
      ['ink', 'bg', 4.5], ['ink', 'card', 4.5], ['ink', 'field', 4.5], ['mute', 'card', 4.5], ['mute', 'bg', 4.5],
      ['accent-ink', 'accent', 4.5], ['accent', 'card', 4.5], ['err', 'card', 4.5], ['ring', 'card', 3],
    ]
    for (const [fg, bg, min] of pairs)
      it(`${name}: ${fg} sobre ${bg} ≥ ${min}`, () => expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(min))
  }
})
