import supporters from './supporters.json'

declare const __PIX_LINK__: string
declare const __KOFI_LINK__: string

/**
 * Ponto único de configuração do apoio voluntário.
 * Produção: os valores abaixo (decisão do Gustavo, 10/12/2026). Build pode sobrescrever: PIX_LINK=... KOFI_LINK=... npm run build.
 * Vazio = aquele botão some;
 * os dois vazios = nenhum botão "Apoiar" no app e a página /apoiar sem botões de pagamento.
 * Mural: edite supporters.json (lista de nomes, só de quem autorizou). Vazio = seção escondida.
 */
const ok = (u: string) => /^https:\/\/\S+$/.test(u)
const PROD = { pix: '', kofi: 'https://ko-fi.com/spyrotech' }
const pick = (env: string, def: string) => (ok(env) ? env : ok(def) ? def : '')
export const PIX_LINK = pick(__PIX_LINK__, PROD.pix)
export const KOFI_LINK = pick(__KOFI_LINK__, PROD.kofi)
export const SUPPORT_ON = !!(PIX_LINK || KOFI_LINK)
export const SUPPORTERS: string[] = (supporters as unknown[]).filter((s): s is string => typeof s === 'string' && s.trim() !== '').slice(0, 200)
