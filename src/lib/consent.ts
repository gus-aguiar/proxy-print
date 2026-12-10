/** Consentimento de anúncios/cookies (LGPD). Sem escolha = nada de anúncio. */
export type Consent = 'accept' | 'reject' | null
const KEY = 'proxy-print:consent:v1'
export function loadConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'accept' || v === 'reject' ? v : null
  } catch {
    return null
  }
}
export function saveConsent(v: 'accept' | 'reject') {
  try {
    localStorage.setItem(KEY, v)
  } catch {
    /* sem storage: vale só nesta visita */
  }
}
