import { describe, expect, it, vi } from 'vitest'
import { fsSupported, isInstalled, isIos, toggleFullscreen } from '../src/lib/fullscreen'

const win = (standalone = false, fullscreen = false) => ({ matchMedia: (q: string) => ({ matches: (q.includes('standalone') && standalone) || (q.includes('fullscreen') && fullscreen) }), navigator: {} }) as unknown as Window
const doc = (o: Record<string, unknown> = {}) => ({ referrer: '', documentElement: {}, ...o }) as unknown as Document

describe('fullscreen', () => {
  it('detecta suporte padrão e webkit, e ausência (iPhone)', () => {
    expect(fsSupported(doc({ fullscreenEnabled: true, documentElement: { requestFullscreen() {} } }))).toBe(true)
    expect(fsSupported(doc({ webkitFullscreenEnabled: true, documentElement: { webkitRequestFullscreen() {} } }))).toBe(true)
    expect(fsSupported(doc())).toBe(false)
  })
  it('instalado: standalone, fullscreen do manifest ou TWA', () => {
    expect(isInstalled(win(true), doc())).toBe(true)
    expect(isInstalled(win(false, true), doc())).toBe(true)
    expect(isInstalled(win(false, true), doc({ fullscreenElement: {} }))).toBe(false)
    expect(isInstalled(win(), doc({ referrer: 'android-app://com.x/' }))).toBe(true)
    expect(isInstalled(win(), doc())).toBe(false)
  })
  it('iOS por UA ou iPad como MacIntel', () => {
    expect(isIos({ userAgent: 'iPhone OS 17', platform: 'iPhone', maxTouchPoints: 5 } as Navigator)).toBe(true)
    expect(isIos({ userAgent: 'Mac', platform: 'MacIntel', maxTouchPoints: 5 } as Navigator)).toBe(true)
    expect(isIos({ userAgent: 'Android', platform: 'Linux', maxTouchPoints: 5 } as Navigator)).toBe(false)
  })
  it('usa webkit como fallback e não lança se o navegador negar', async () => {
    const wk = vi.fn()
    await toggleFullscreen(doc({ documentElement: { webkitRequestFullscreen: wk } }) as never)
    expect(wk).toHaveBeenCalled()
    await expect(toggleFullscreen(doc({ documentElement: { requestFullscreen: () => Promise.reject(new Error('no')) } }) as never)).resolves.toBeUndefined()
  })
})
