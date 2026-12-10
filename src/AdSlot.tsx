import { useEffect, useRef } from 'react'
import { ADS_CLIENT, ADS_ON, ADS_PREVIEW, loadAdScript } from './lib/ads'

/** Espaço de anúncio com tamanho reservado (sem CLS). Nunca entra no PDF: só existe no DOM da página. */
export function AdSlot({ kind, consent }: { kind: 'below-hero' | 'side'; consent: boolean }) {
  const ref = useRef<HTMLModElement>(null)
  const live = ADS_ON && consent
  useEffect(() => {
    if (!live) return
    loadAdScript().then(() => {
      try { ((window as unknown as { adsbygoogle: unknown[] }).adsbygoogle ||= []).push({}) } catch { /* bloqueador */ }
    }, () => {})
  }, [live])
  if (!ADS_ON && !ADS_PREVIEW) return null
  return (
    <aside className={`ad ad-${kind}`} aria-label="Espaço publicitário">
      {live ? (
        <ins ref={ref} className="adsbygoogle" style={{ display: 'block', width: '100%', height: '100%' }} data-ad-client={ADS_CLIENT} data-ad-format={kind === 'side' ? 'vertical' : 'horizontal'} />
      ) : (
        <span>Espaço publicitário</span>
      )}
    </aside>
  )
}
