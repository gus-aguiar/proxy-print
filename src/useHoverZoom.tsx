import { useEffect, useRef, useState } from 'react'
import { ZH, ZW, canHover, zoomPosition, type ZoomItem } from './lib/zoom'

/** Hover com atraso (desktop): devolve handlers e o preview flutuante. */
export function useHoverZoom(delay = 250) {
  const [shown, setShown] = useState<{ item: ZoomItem; left: number; top: number } | null>(null)
  const timer = useRef<number>(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const enter = (item: ZoomItem, el: HTMLElement) => {
    if (!canHover()) return
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setShown({ item, ...zoomPosition(el.getBoundingClientRect(), innerWidth, innerHeight) }), delay)
  }
  const leave = () => {
    clearTimeout(timer.current)
    setShown(null)
  }
  const node = shown && (
    // pointer-events: none — o preview nunca rouba o mouse, então não treme
    <div className="hover-zoom" style={{ left: shown.left, top: shown.top, width: ZW, height: ZH }} aria-hidden="true">
      <img src={shown.item.src} alt="" style={{ backgroundImage: `url(${shown.item.thumb})`, transform: shown.item.rotate ? 'rotate(180deg)' : undefined }} />
    </div>
  )
  return { enter, leave, node }
}

