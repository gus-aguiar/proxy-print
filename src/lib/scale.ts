import { concatTransformationMatrix, popGraphicsState, pushGraphicsState, type PDFPage } from 'pdf-lib'
import { MM, type Layout } from './layout'

const pt = (mm: number) => mm * MM

/** Ajuste fino de escala (%), a partir do centro da página: corrige impressora que encolhe/estica. */
export function beginScale(page: PDFPage, layout: Layout, scale = 100) {
  if (scale === 100) return
  const k = scale / 100
  const cx = pt(layout.pageW) / 2
  const cy = pt(layout.pageH) / 2
  page.pushOperators(pushGraphicsState(), concatTransformationMatrix(k, 0, 0, k, cx * (1 - k), cy * (1 - k)))
}
export function endScale(page: PDFPage, scale = 100) {
  if (scale !== 100) page.pushOperators(popGraphicsState())
}
