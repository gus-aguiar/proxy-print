import { t } from './i18n'
import { backRotates, type FlipEdge } from './layout'

/**
 * Assistente de calibração. A folha de teste do assistente é impressa NEUTRA
 * (sem espelhar, sem girar, sem inverter), então as respostas medem a impressora direto:
 * - nome atrás da carta 1 → posição (cada nome está no canto onde aquela opção poria o verso da carta 1)
 * - seta do verso ao contrário → a arte precisa girar
 * - P1 sem "verso de P1" atrás → a ordem dos versos está invertida
 */
export const WIZARD_SHEET = { flip: 'none' as FlipEdge, rotateArt: false, reverseFronts: false, reverseBacks: false, order: 'end' as const }

export interface WizardAnswers {
  name: FlipEdge
  arrowSameSide: boolean
  pagesMatch: boolean
}

export interface WizardResult {
  flip: FlipEdge
  rotateArt: boolean
  reverseBacks: boolean
}

export function wizardResult(a: WizardAnswers): WizardResult {
  // rotação final da arte = a que a impressora causou; o "girar 180°" de posição já gira a arte
  const needRotation = !a.arrowSameSide
  return { flip: a.name, rotateArt: needRotation !== backRotates(a.name), reverseBacks: !a.pagesMatch }
}

/** Frases curtas, sem jargão, para mostrar o que o assistente configurou. */
export function wizardSummary(r: WizardResult): string[] {
  const where = {
    none: t('Versos no mesmo lugar da frente (Sem espelhar).', 'Backs in the same place as the fronts (No flip).'),
    long: t('Versos trocados de lado, da direita para a esquerda (Espelhar pela borda longa).', 'Backs swapped left to right (Flip on long edge).'),
    short: t('Versos trocados de cima para baixo (Espelhar pela borda curta).', 'Backs swapped top to bottom (Flip on short edge).'),
    rot180: t('Página do verso de cabeça para baixo (Girar 180°).', 'Back page upside down (Rotate 180°).'),
  }[r.flip]
  return [
    where,
    r.rotateArt ? t('Arte do verso girada (ficava de cabeça para baixo).', 'Back art rotated (it was upside down).') : t('Arte do verso em pé.', 'Back art upright.'),
    r.reverseBacks ? t('Versos em ordem invertida (sua impressora começa pela última página).', 'Backs in reverse order (your printer starts from the last page).') : t('Versos na ordem normal.', 'Backs in normal order.'),
  ]
}
