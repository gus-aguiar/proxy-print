export interface ZoomItem {
  /** imagem 'large' da Scryfall (ou o verso em alta) */
  src: string
  /** prévia (normal) mostrada enquanto a grande carrega */
  thumb: string
  label: string
  rotate?: boolean
}

export const ZW = 300
export const ZH = Math.round((ZW * 88) / 63)
export const canHover = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches

/** Posição do preview flutuante: ao lado da carta, sem sair da tela. */
export function zoomPosition(r: { left: number; right: number; top: number; height: number }, vw: number, vh: number, w = ZW, h = ZH, gap = 12) {
  const left = r.right + gap + w <= vw - 8 ? r.right + gap : r.left - gap - w >= 8 ? r.left - gap - w : Math.max(8, Math.min(vw - w - 8, r.left))
  const top = Math.max(8, Math.min(vh - h - 8, r.top + r.height / 2 - h / 2))
  return { left, top }
}

