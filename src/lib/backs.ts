export interface BackPreset {
  id: string
  label: string
  /** background + accent colours, 0..1 RGB */
  bg: [number, number, number]
  ink: [number, number, number]
  pattern: 'frame' | 'diagonal' | 'dots' | 'plain'
}

/** Original designs — no official card back is reproduced. */
export const BACK_PRESETS: BackPreset[] = [
  { id: 'noite', label: 'Noite (moldura)', bg: [0.09, 0.1, 0.16], ink: [0.78, 0.66, 0.38], pattern: 'frame' },
  { id: 'oceano', label: 'Oceano (listras)', bg: [0.07, 0.24, 0.36], ink: [0.55, 0.8, 0.88], pattern: 'diagonal' },
  { id: 'vinho', label: 'Vinho (pontos)', bg: [0.32, 0.07, 0.12], ink: [0.93, 0.75, 0.6], pattern: 'dots' },
  { id: 'branco', label: 'Branco (economiza tinta)', bg: [1, 1, 1], ink: [0.6, 0.6, 0.6], pattern: 'frame' },
]

export type BackChoice =
  | { kind: 'none' }
  | { kind: 'preset'; presetId: string }
  | { kind: 'image'; bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' }
