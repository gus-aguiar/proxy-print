/** Mensagem em português para erros de rede/Scryfall. */
export function friendlyError(e: unknown): string {
  const err = e as Error
  if (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(err?.message ?? ''))
    return 'Sem conexão com a Scryfall. Confira a internet e tente de novo.'
  return err?.message || 'Algo deu errado. Tente de novo.'
}

export const fmtSeconds = (ms: number) => (ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
