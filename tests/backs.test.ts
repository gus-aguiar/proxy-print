import { existsSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { BACK_ART, BACK_ART_MM } from '../src/lib/backs'

describe('galeria de versos', () => {
  it('tem de 8 a 12 versos com ids únicos', () => {
    expect(BACK_ART.length).toBeGreaterThanOrEqual(8)
    expect(BACK_ART.length).toBeLessThanOrEqual(12)
    expect(new Set(BACK_ART.map((b) => b.id)).size).toBe(BACK_ART.length)
  })
  for (const b of BACK_ART)
    it(`${b.id}: JPEG de 69x94 mm a ≥ 300 dpi + miniatura`, async () => {
      const file = `public/backs/${b.id}.jpg`
      const meta = await sharp(readFileSync(file)).metadata()
      expect(meta.format).toBe('jpeg')
      expect(meta.width! / (BACK_ART_MM.w / 25.4)).toBeGreaterThanOrEqual(299.5)
      expect(meta.height! / (BACK_ART_MM.h / 25.4)).toBeGreaterThanOrEqual(299.5)
      expect(meta.density).toBe(300)
      expect(existsSync(`public/backs/${b.id}.thumb.webp`)).toBe(true)
    })
})
