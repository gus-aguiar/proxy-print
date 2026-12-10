/** Interface em PT/EN sem biblioteca: cada texto é um par t('pt', 'en'). Só textos de UI (o PDF não muda). */
export type UiLang = 'pt' | 'en'
const KEY = 'proxy-print:ui-lang:v1'

export function detectLang(stored: string | null, nav: readonly string[] | undefined): UiLang {
  if (stored === 'pt' || stored === 'en') return stored
  const first = nav?.[0]?.toLowerCase() ?? 'pt'
  return first.startsWith('pt') ? 'pt' : 'en'
}

function initial(): UiLang {
  // ?lang=en / ?lang=pt (URL do hreflang) vale e fica lembrado
  const q = new URLSearchParams(location.search).get('lang')
  if (q === 'en' || q === 'pt') {
    try {
      localStorage.setItem(KEY, q)
    } catch {
      /* sem storage */
    }
    return q
  }
  let stored: string | null = null
  try {
    stored = localStorage.getItem(KEY)
  } catch {
    /* sem storage */
  }
  return detectLang(stored, typeof navigator === 'undefined' ? undefined : navigator.languages?.length ? navigator.languages : [navigator.language])
}

let current: UiLang = typeof window === 'undefined' ? 'pt' : initial()
export const uiLang = () => current

/** Troca o idioma, lembra a escolha e atualiza <html lang>. Quem chama re-renderiza a árvore. */
export function setUiLang(l: UiLang) {
  current = l
  try {
    localStorage.setItem(KEY, l)
  } catch {
    /* só não lembra */
  }
  applyDocLang()
}
export function applyDocLang() {
  if (typeof document !== 'undefined') document.documentElement.lang = current === 'en' ? 'en' : 'pt-BR'
}

export const t = (pt: string, en: string) => (current === 'en' ? en : pt)
