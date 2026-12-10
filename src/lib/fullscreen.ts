// Tela cheia via Fullscreen API (com prefixo webkit). Sem API (iPhone Safari) o
// caminho é "Adicionar à Tela de Início"; instalado/TWA já abre sem barra.
type FsDoc = Document & { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?: () => Promise<void> | void }
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

const TIP_KEY = 'proxy-print:a2hs-tip:v1'

export function fsSupported(d: FsDoc = document): boolean {
  const el = d.documentElement as FsEl
  return !!((d.fullscreenEnabled && el.requestFullscreen) || (d.webkitFullscreenEnabled && el.webkitRequestFullscreen))
}

export function isFullscreen(d: FsDoc = document): boolean {
  return !!(d.fullscreenElement || d.webkitFullscreenElement)
}

/** Já roda como app instalado (PWA/TWA): não oferece botão nem dica. */
export function isInstalled(w: Window = window, d: Document = document): boolean {
  const mm = (q: string) => { try { return w.matchMedia(q).matches } catch { return false } }
  return mm('(display-mode: fullscreen)') && !isFullscreen(d as FsDoc)
    || mm('(display-mode: standalone)')
    || (w.navigator as Navigator & { standalone?: boolean }).standalone === true
    || d.referrer.startsWith('android-app://')
}

export function isIos(n: Navigator = navigator): boolean {
  return /iPhone|iPad|iPod/.test(n.userAgent) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1)
}

export async function toggleFullscreen(d: FsDoc = document): Promise<void> {
  try {
    if (isFullscreen(d)) {
      if (d.exitFullscreen) await d.exitFullscreen()
      else await d.webkitExitFullscreen?.()
    } else {
      const el = d.documentElement as FsEl
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' })
      else await el.webkitRequestFullscreen?.()
    }
  } catch { /* negado pelo navegador: fica como está */ }
}

export function onFullscreenChange(cb: () => void, d: Document = document): () => void {
  d.addEventListener('fullscreenchange', cb)
  d.addEventListener('webkitfullscreenchange', cb)
  return () => { d.removeEventListener('fullscreenchange', cb); d.removeEventListener('webkitfullscreenchange', cb) }
}

export function tipDismissed(): boolean { try { return localStorage.getItem(TIP_KEY) === '1' } catch { return false } }
export function dismissTip(): void { try { localStorage.setItem(TIP_KEY, '1') } catch { /* sem storage */ } }
