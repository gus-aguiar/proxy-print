import supporters from './supporters.json'

declare const __PIX_LINK__: string
declare const __KOFI_LINK__: string

/**
 * Ponto único de configuração do apoio voluntário.
 * Links vêm do build: PIX_LINK=... KOFI_LINK=... npm run build. Vazio = aquele botão some;
 * os dois vazios = nenhum botão "Apoiar" no app e a página /apoiar sem botões de pagamento.
 * Mural: edite supporters.json (lista de nomes, só de quem autorizou). Vazio = seção escondida.
 */
const ok = (u: string) => /^https:\/\/\S+$/.test(u)
export const PIX_LINK = ok(__PIX_LINK__) ? __PIX_LINK__ : ''
export const KOFI_LINK = ok(__KOFI_LINK__) ? __KOFI_LINK__ : ''
export const SUPPORT_ON = !!(PIX_LINK || KOFI_LINK)
export const SUPPORTERS: string[] = (supporters as unknown[]).filter((s): s is string => typeof s === 'string' && s.trim() !== '').slice(0, 200)
