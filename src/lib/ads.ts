declare const __ADS_ON__: boolean
declare const __ADS_PREVIEW__: boolean
declare const __ADS_CLIENT__: string

export const ADS_ON = __ADS_ON__ && /^ca-pub-\d{10,}$/.test(__ADS_CLIENT__)
export const ADS_PREVIEW = __ADS_PREVIEW__
/** algum espaço aparece na página (anúncio real ou placeholder) */
export const ADS_SLOTS = ADS_ON || ADS_PREVIEW

let loading: Promise<void> | null = null
/** Carrega o script da rede uma vez. Só chame com ADS_ON e consentimento aceito. */
export function loadAdScript(): Promise<void> {
  if (!ADS_ON) return Promise.resolve()
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.async = true
    s.crossOrigin = 'anonymous'
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${__ADS_CLIENT__}`
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('anúncio não carregou'))
    document.head.appendChild(s)
  })
  return loading
}
export const ADS_CLIENT = __ADS_CLIENT__
