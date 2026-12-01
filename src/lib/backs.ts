import manifest from './backs.manifest.json'

/** Verso pronto: arte original gerada por código (scripts/backs-art.mjs), 69x94 mm a 300 dpi. */
export interface BackArt {
  id: string
  label: string
  ink: string
}
export const BACK_ART: BackArt[] = manifest
/** Tamanho físico das artes prontas: carta 63x88 + 3 mm de sangria em cada lado. */
export const BACK_ART_MM = { w: 69, h: 94 }
export const backArtUrl = (id: string) => `/backs/${id}.jpg`
export const backThumbUrl = (id: string) => `/backs/${id}.thumb.webp`

export type BackChoice =
  | { kind: 'none' }
  | {
      kind: 'image'
      bytes: Uint8Array
      mime: 'image/png' | 'image/jpeg'
      /** Tamanho físico da arte, centrada na carta e recortada na sangria. Sem ele, a imagem é esticada para cobrir carta+sangria. */
      artMm?: { w: number; h: number }
    }
