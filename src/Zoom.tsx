import { useEffect, useRef } from 'react'
import type { ZoomItem } from './lib/zoom'


/** Lightbox acessível: X, Esc e toque fora fecham; setas e swipe navegam. */
export function Lightbox({ items, index, onIndex, onClose }: { items: ZoomItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    ref.current?.showModal()
    return () => opener?.focus?.()
  }, [])
  const it = items[index]
  const go = (d: number) => onIndex((index + d + items.length) % items.length)
  if (!it) return null
  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={`Carta ampliada: ${it.label}`}
      onClose={onClose}
      onClick={(e) => {
        // um swipe não conta como toque fora
        if (swiped.current) { swiped.current = false; return }
        if (e.target === ref.current) ref.current?.close()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
      }}
      onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
      onPointerUp={(e) => {
        const s = start.current
        start.current = null
        if (!s) return
        const dx = e.clientX - s.x
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) { swiped.current = true; go(dx < 0 ? 1 : -1) }
      }}
    >
      <button className="icon lb-close" onClick={() => ref.current?.close()} aria-label="Fechar">✕</button>
      <figure>
        <img key={it.src} src={it.src} alt={it.label} style={{ backgroundImage: `url(${it.thumb})`, transform: it.rotate ? 'rotate(180deg)' : undefined }} draggable={false} />
        <figcaption>{it.label} · {index + 1} de {items.length}</figcaption>
      </figure>
      {items.length > 1 && (
        <>
          <button className="nav lb-prev" onClick={() => go(-1)} aria-label="Carta anterior">‹</button>
          <button className="nav lb-next" onClick={() => go(1)} aria-label="Próxima carta">›</button>
        </>
      )}
    </dialog>
  )
}
