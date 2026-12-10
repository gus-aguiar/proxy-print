import type { ResolvedCard } from './scryfall'
import manifest from './sample.manifest.json'
import { uiLang } from './i18n'

/** Deck de demonstração 100% local: cartas fictícias geradas por `npm run exemplo`, servidas pelo próprio site. */
export const SAMPLE_SET = 'exemplo'
const QTY = [2, 2, 4, 3, 5, 1, 2]

export function sampleDeck(lang: string): { text: string; cards: ResolvedCard[] } {
  const en = uiLang() === 'en'
  const sfx = en ? '.en' : ''
  const cards: ResolvedCard[] = manifest.map((m0, i) => {
    const m = { id: m0.id, name: en ? m0.nameEn : m0.name }
    const qty = QTY[i] ?? 1
    return {
      entry: { qty, name: m.name },
      fallback: false,
      printing: {
        id: `exemplo-${m.id}`, oracleId: `exemplo-${m.id}`, name: m0.nameEn, printedName: m.name, lang,
        set: SAMPLE_SET, setName: en ? 'Sample' : 'Exemplo', collector: String(i + 1), released: '2026-12-10',
        faces: [{ name: m.name, normal: `/exemplo/${m.id}${sfx}.thumb.webp`, large: `/exemplo/${m.id}${sfx}.jpg` }],
      },
    }
  })
  return { text: cards.map((c) => `${c.entry.qty} ${c.entry.name}`).join('\n'), cards }
}
