import { useEffect, useState } from 'react'
import { t } from './lib/i18n'
import { dismissTip, fsSupported, isFullscreen, isInstalled, isIos, onFullscreenChange, tipDismissed, toggleFullscreen } from './lib/fullscreen'

/** Botão ⛶ do cabeçalho. Some quando a API não existe ou o app já está instalado. */
export function FullscreenButton() {
  const [on, setOn] = useState(() => isFullscreen())
  useEffect(() => onFullscreenChange(() => setOn(isFullscreen())), [])
  if (!fsSupported() || (isInstalled() && !on)) return null
  const label = on ? t('Sair da tela cheia', 'Exit full screen') : t('Entrar em tela cheia', 'Enter full screen')
  return (
    <button type="button" className="fs-btn" aria-label={label} title={label} aria-pressed={on} onClick={() => void toggleFullscreen()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{on
        ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg>
    </button>
  )
}

/** iPhone/iPad sem Fullscreen API: dica de "Adicionar à Tela de Início", dispensável e lembrada. */
export function HomeScreenTip() {
  const [show, setShow] = useState(() => isIos() && !fsSupported() && !isInstalled() && !tipDismissed())
  if (!show) return null
  return (
    <aside className="a2hs-tip" aria-label={t('Dica de tela cheia', 'Full screen tip')}>
      <p>{t('Para usar em tela cheia: toque em Compartilhar e depois em “Adicionar à Tela de Início”.', 'For full screen: tap Share, then “Add to Home Screen”.')}</p>
      <button type="button" aria-label={t('Dispensar dica', 'Dismiss tip')} onClick={() => { dismissTip(); setShow(false) }}>×</button>
    </aside>
  )
}
