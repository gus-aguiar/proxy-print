import { t, uiLang } from './i18n'

/** Mensagem em português para erros de rede/Scryfall. */
export function friendlyError(e: unknown): string {
  const err = e as Error
  if (/failed to fetch|networkerror|network error|load failed/i.test(err?.message ?? ''))
    return t('Sem conexão com a Scryfall. Confira a internet e tente de novo.', 'No connection to Scryfall. Check your internet and try again.')
  return err?.message || t('Algo deu errado. Tente de novo.', 'Something went wrong. Try again.')
}

export const fmtSeconds = (ms: number) => (ms / 1000).toLocaleString(uiLang() === 'en' ? 'en-US' : 'pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
