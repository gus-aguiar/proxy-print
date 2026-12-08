import type { FlipEdge } from './layout'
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

const range = (r: [number, number]) => (r[0] === r[1] ? `página ${r[0]}` : `páginas ${r[0]} a ${r[1]}`)

/** Como virar a pilha entre as frentes e os versos, para a orientação escolhida. */
export function turnText(flip: FlipEdge): string {
  return flip === 'none' || flip === 'rot180'
    ? `Vire a pilha do jeito que fez na folha de teste (orientação "${flip === 'none' ? 'Sem espelhar' : 'Girar 180°'}").`
    : flip === 'long'
    ? 'Vire a pilha pela borda longa, como página de livro: a borda de cima continua entrando primeiro na impressora.'
    : 'Vire a pilha pela borda curta, como bloco de notas: agora a borda de baixo entra primeiro na impressora.'
}

/**
 * O que fazer com o PDF que acabou de baixar, com os números de página dele.
 * Curto de propósito: a calibração da impressora fica no assistente e no manual.
 */
export function printSteps(flip: FlipEdge, order: BackOrder, r: PageRanges, guidePages = 0): string[] {
  const size = 'Abra o PDF e mande imprimir em Retrato, escala 100% / Tamanho real (desligue "Ajustar à página").'
  const cut = 'Corte as cartas: cada uma mede 63×88 mm.'
  const manual = guidePages > 1 ? ' As páginas 1 e 2 (o manual e o verso dele, em branco) podem ficar de fora.' : guidePages ? ' A página 1 é o manual: não precisa imprimir.' : ''
  if (!r.backs) return [size, `Imprima tudo: ${range(r.fronts)}.${manual}`, cut]
  if (order === 'interleaved')
    return [
      size,
      `Ligue "Frente e verso" (duplex) na impressora, virando pela ${flip === 'short' ? 'borda curta' : 'borda longa'}.`,
      `Imprima as ${range([r.fronts[0], r.backs[1]])} de uma vez.${manual}`,
      'Olhe uma folha contra a luz: o verso tem que cair atrás da carta. ' + cut,
    ]
  return [
    size,
    `Imprima só as frentes: ${range(r.fronts)}.${manual}`,
    `${turnText(flip)} Recoloque na bandeja sem mudar a ordem das folhas.`,
    `Imprima os versos: ${range(r.backs)}.`,
    'Olhe uma folha contra a luz: o verso tem que cair atrás da carta. ' + cut,
  ]
}

/** Passo a passo de frente e verso. Mesmo texto na tela e na página do PDF (só caracteres WinAnsi). */
export function guideSteps(flip: FlipEdge, order: BackOrder, r?: PageRanges, rotateArt = false): string[] {
  const art =
    'Na folha de teste, a seta "ESTE LADO PARA CIMA" do verso deve apontar para o mesmo lado da seta da frente. Se as posições baterem mas a seta sair de ponta-cabeça (comum quando você gira a folha ao recolocar na bandeja, ex.: borda curta), ligue "Girar arte do verso 180°": ele gira só a arte, sem mover as posições.' +
    (rotateArt ? ' (Ligado agora.)' : '')
  const borda = flip === 'short' ? 'borda curta' : 'borda longa'
  const first = 'Configure: papel em Retrato, escala 100% / Tamanho real (desligue "Ajustar à página"). Confira na régua da folha de teste: 100 mm devem medir 100 mm; se não, use o ajuste fino de escala.'
  const test = 'Antes do deck, imprima a folha de teste (2 páginas) do mesmo jeito que vai imprimir as cartas. Contra a luz, o nome que aparece atrás da carta 1 é a orientação do verso a escolher.'
  const check = 'Olhe a folha contra a luz: as cruzes da frente e do verso devem coincidir. Até 1 mm de desvio é normal; a sangria disfarça.'
  if (order === 'interleaved')
    return [
      first,
      `Ative "Frente e verso" (duplex) e escolha virar pela ${borda}, igual ao que está marcado aqui.`,
      test,
      art,
      check,
      r ? `Imprima tudo de uma vez (${range([r.fronts[0], r.backs?.[1] ?? r.fronts[1]])}).` : 'Imprima tudo de uma vez.',
    ]
  const turn = turnText(flip)
  return [
    first,
    test,
    art,
    'Se a impressora imprime da última página para a primeira, a ordem da pilha inverte. Na folha de teste, atrás da folha 1 tem que estar "verso da folha 1"; se não estiver, ligue "Inverter ordem das páginas do verso" (ou das frentes).',
    'Descubra sua bandeja: risque uma seta a lápis na face de cima de uma folha em branco, apontando para dentro da impressora, e imprima a página 1 do teste. A seta ficou do lado impresso ou do outro? Agora você sabe qual face a impressora usa.',
    r ? `Imprima só as frentes (${range(r.fronts)}).` : 'Imprima só as páginas de frente.',
    `${turn} Recoloque com a face já impressa para o lado que a impressora NÃO imprime.`,
    r?.backs ? `Imprima os versos (${range(r.backs)}), na mesma ordem. Se as folhas saírem invertidas, marque "Ordem inversa".` : 'Imprima as páginas de verso, na mesma ordem.',
    check,
  ]
}
