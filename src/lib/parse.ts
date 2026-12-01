export interface DeckEntry {
  qty: number
  name: string
  set?: string
  collector?: string
}

const SECTION = /^(deck|main(board)?|side(board)?|commander|companion|maybe(board)?|considering|tokens?)\s*:?\s*$/i
// "4 Lightning Bolt", "4x Lightning Bolt (STA) 42 *F*", "1 Sol Ring [CMM] 400"
const LINE = /^(?:(\d+)\s*x?\s+)?(.+?)(?:\s+[([]([A-Za-z0-9]{2,6})[)\]](?:\s+([A-Za-z0-9-★]+))?)?(?:\s+\*[A-Za-z]+\*)*\s*$/

/** Parses a plain-text / Moxfield / Arena deck list. Merges duplicate lines. */
export function parseDeckList(text: string, maxQty = 99): DeckEntry[] {
  const out: DeckEntry[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('//') || line.startsWith('#') || SECTION.test(line)) continue
    const clean = line.replace(/^SB:\s*/i, '')
    const m = LINE.exec(clean)
    if (!m) continue
    const qty = Math.min(maxQty, Math.max(1, m[1] ? parseInt(m[1], 10) : 1))
    // Split cards: Moxfield exports "Fire // Ice"; Scryfall accepts the front name.
    const name = m[2].trim()
    if (!name) continue
    const set = m[3]?.toLowerCase()
    const collector = m[4]
    const prev = out.find(
      (e) => e.name.toLowerCase() === name.toLowerCase() && e.set === set && e.collector === collector,
    )
    if (prev) prev.qty = Math.min(maxQty, prev.qty + qty)
    else out.push({ qty, name, ...(set ? { set } : {}), ...(collector ? { collector } : {}) })
  }
  return out
}
