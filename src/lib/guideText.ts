import type { FlipEdge } from './layout'
import { t } from './i18n'
import type { BackOrder, PlannedPage } from './plan'

export interface PageRanges {
  fronts: [number, number]
  backs: [number, number] | null
}

/** Faixas de páginas (1-based) das frentes e dos versos no PDF, com `offset` páginas antes (ex.: o manual). */
export function pageRanges(pages: Pick<PlannedPage, 'side'>[], offset = 0): PageRanges {
  const idx = (side: 'front' | 'back') => pages.map((p, i) => (p.side === side ? i + 1 + offset : 0)).filter(Boolean)
  const f = idx('front')
  const b = idx('back')
  return { fronts: [f[0] ?? 0, f[f.length - 1] ?? 0], backs: b.length ? [b[0], b[b.length - 1]] : null }
}

const range = (r: [number, number]) => (r[0] === r[1] ? t(`página ${r[0]}`, `page ${r[0]}`) : t(`páginas ${r[0]} a ${r[1]}`, `pages ${r[0]} to ${r[1]}`))

/** Como virar a pilha entre as frentes e os versos, para a orientação escolhida. */
export function turnText(flip: FlipEdge): string {
  return flip === 'none' || flip === 'rot180'
    ? t(`Vire a pilha do jeito que fez na folha de teste (orientação "${flip === 'none' ? 'Sem espelhar' : 'Girar 180°'}").`, `Turn the stack the same way you did with the test sheet (orientation "${flip === 'none' ? 'No mirroring' : 'Rotate 180°'}").`)
    : flip === 'long'
    ? t('Vire a pilha pela borda longa, como página de livro: a borda de cima continua entrando primeiro na impressora.', 'Flip the stack on the long edge, like a book page: the top edge still goes into the printer first.')
    : t('Vire a pilha pela borda curta, como bloco de notas: agora a borda de baixo entra primeiro na impressora.', 'Flip the stack on the short edge, like a notepad: now the bottom edge goes into the printer first.')
}

/**
 * O que fazer com o PDF que acabou de baixar, com os números de página dele.
 * Curto de propósito: a calibração da impressora fica no assistente e no manual.
 */
export function printSteps(flip: FlipEdge, order: BackOrder, r: PageRanges, guidePages = 0): string[] {
  const size = t('Abra o PDF e mande imprimir em Retrato, escala 100% / Tamanho real (desligue "Ajustar à página").', 'Open the PDF and print in Portrait at 100% / Actual size (turn off "Fit to page").')
  const cut = t('Corte as cartas: cada uma mede 63×88 mm.', 'Cut the cards: each one is 63×88 mm.')
  const manual = guidePages > 1 ? t(' As páginas 1 e 2 (o manual e o verso dele, em branco) podem ficar de fora.', ' Pages 1 and 2 (the guide and its blank back) can be skipped.') : guidePages ? t(' A página 1 é o manual: não precisa imprimir.', ' Page 1 is the guide: no need to print it.') : ''
  if (!r.backs) return [size, t(`Imprima tudo: ${range(r.fronts)}.${manual}`, `Print everything: ${range(r.fronts)}.${manual}`), cut]
  if (order === 'interleaved')
    return [
      size,
      t(`Ligue "Frente e verso" (duplex) na impressora, virando pela ${flip === 'short' ? 'borda curta' : 'borda longa'}.`, `Turn on duplex printing, ${flip === 'short' ? 'flip on short edge' : 'flip on long edge'}.`),
      t(`Imprima as ${range([r.fronts[0], r.backs[1]])} de uma vez.${manual}`, `Print ${range([r.fronts[0], r.backs[1]])} in one go.${manual}`),
      'Olhe uma folha contra a luz: o verso tem que cair atrás da carta. ' + cut,
    ]
  return [
    size,
    t(`Imprima só as frentes: ${range(r.fronts)}.${manual}`, `Print only the fronts: ${range(r.fronts)}.${manual}`),
    `${turnText(flip)} ${t('Recoloque na bandeja sem mudar a ordem das folhas.', 'Put it back in the tray without changing the sheet order.')}`,
    t(`Imprima os versos: ${range(r.backs)}.`, `Print the backs: ${range(r.backs)}.`),
    'Olhe uma folha contra a luz: o verso tem que cair atrás da carta. ' + cut,
  ]
}

/** Passo a passo de frente e verso. Mesmo texto na tela e na página do PDF (só caracteres WinAnsi). */
export function guideSteps(flip: FlipEdge, order: BackOrder, r?: PageRanges, rotateArt = false): string[] {
  const art =
    t('Na folha de teste, a seta "ESTE LADO PARA CIMA" do verso deve apontar para o mesmo lado da seta da frente. Se as posições baterem mas a seta sair de ponta-cabeça (comum quando você gira a folha ao recolocar na bandeja, ex.: borda curta), ligue "Girar arte do verso 180°": ele gira só a arte, sem mover as posições.', 'On the test sheet, the "ESTE LADO PARA CIMA" (this side up) arrow on the back must point the same way as the arrow on the front. If the positions match but the arrow is upside down (common when you rotate the sheet putting it back in the tray, e.g. short edge), turn on "Rotate back art 180°": it rotates only the art, without moving positions.') +
    (rotateArt ? t(' (Ligado agora.)', ' (On now.)') : '')
  const borda = flip === 'short' ? t('borda curta', 'short edge') : t('borda longa', 'long edge')
  const first = t('Configure: papel em Retrato, escala 100% / Tamanho real (desligue "Ajustar à página"). Confira na régua da folha de teste: 100 mm devem medir 100 mm; se não, use o ajuste fino de escala.', 'Set up: Portrait paper, 100% / Actual size (turn off "Fit to page"). Check the ruler on the test sheet: 100 mm must measure 100 mm; if not, use the fine scale adjustment.')
  const test = t('Antes do deck, imprima a folha de teste (2 páginas) do mesmo jeito que vai imprimir as cartas. Contra a luz, o nome que aparece atrás da carta 1 é a orientação do verso a escolher.', 'Before the deck, print the test sheet (2 pages) the same way you will print the cards. Against the light, the name behind card 1 is the back orientation to choose.')
  const check = t('Olhe a folha contra a luz: as cruzes da frente e do verso devem coincidir. Até 1 mm de desvio é normal; a sangria disfarça.', 'Hold the sheet against the light: the front and back crosses must line up. Up to 1 mm off is normal; the bleed hides it.')
  if (order === 'interleaved')
    return [
      first,
      t(`Ative "Frente e verso" (duplex) e escolha virar pela ${borda}, igual ao que está marcado aqui.`, `Turn on duplex and choose flip on ${borda}, as selected here.`),
      test,
      art,
      check,
      r ? t(`Imprima tudo de uma vez (${range([r.fronts[0], r.backs?.[1] ?? r.fronts[1]])}).`, `Print everything in one go (${range([r.fronts[0], r.backs?.[1] ?? r.fronts[1]])}).`) : t('Imprima tudo de uma vez.', 'Print everything in one go.'),
    ]
  const turn = turnText(flip)
  return [
    first,
    test,
    art,
    t('Se a impressora imprime da última página para a primeira, a ordem da pilha inverte. Na folha de teste, atrás da folha 1 tem que estar "verso da folha 1"; se não estiver, ligue "Inverter ordem das páginas do verso" (ou das frentes).', 'If the printer prints from the last page to the first, the stack order flips. On the test sheet, behind sheet 1 there must be "back of sheet 1"; if not, turn on "Reverse back page order" (or the fronts).'),
    t('Descubra sua bandeja: risque uma seta a lápis na face de cima de uma folha em branco, apontando para dentro da impressora, e imprima a página 1 do teste. A seta ficou do lado impresso ou do outro? Agora você sabe qual face a impressora usa.', 'Learn your tray: pencil an arrow on the top face of a blank sheet, pointing into the printer, and print page 1 of the test. Did the arrow end up on the printed side or the other? Now you know which face the printer uses.'),
    r ? t(`Imprima só as frentes (${range(r.fronts)}).`, `Print only the fronts (${range(r.fronts)}).`) : t('Imprima só as páginas de frente.', 'Print only the front pages.'),
    `${turn} ${t('Recoloque com a face já impressa para o lado que a impressora NÃO imprime.', 'Put it back with the printed face toward the side the printer does NOT print on.')}`,
    r?.backs ? t(`Imprima os versos (${range(r.backs)}), na mesma ordem. Se as folhas saírem invertidas, marque "Ordem inversa".`, `Print the backs (${range(r.backs)}) in the same order. If the sheets come out reversed, tick "Reverse order".`) : t('Imprima as páginas de verso, na mesma ordem.', 'Print the back pages, in the same order.'),
    check,
  ]
}
