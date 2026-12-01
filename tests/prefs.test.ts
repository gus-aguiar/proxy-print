import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS, loadPrefs, savePrefs } from '../src/lib/prefs'

const mem = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m }
}
const broken = { getItem: () => { throw new Error('SecurityError') }, setItem: () => { throw new Error('QuotaExceeded') }, removeItem: () => { throw new Error('x') } }

describe('opções salvas desta impressora', () => {
  it('salva e lê a configuração do Gustavo (borda longa + girar arte + versos invertidos)', () => {
    const s = mem()
    const p = { ...DEFAULT_PREFS, flip: 'long' as const, rotateArt: true, reverseBacks: true, scale: 101.5, paper: 'letter' as const }
    expect(savePrefs(p, s)).toBe(true)
    expect(loadPrefs(s)).toEqual({ prefs: p, saved: true })
  })
  it('padrão não é gravado; voltar ao padrão apaga', () => {
    const s = mem()
    savePrefs({ ...DEFAULT_PREFS, rotateArt: true }, s)
    expect(savePrefs(DEFAULT_PREFS, s)).toBe(false)
    expect(s.m.size).toBe(0)
  })
  it('storage bloqueado (modo privado) ou lixo: nunca lança, volta ao padrão', () => {
    expect(loadPrefs(broken)).toEqual({ prefs: DEFAULT_PREFS, saved: false })
    expect(savePrefs({ ...DEFAULT_PREFS, rotateArt: true }, broken)).toBe(false)
    const s = mem()
    s.setItem('proxy-print:print-prefs:v1', '{nao é json')
    expect(loadPrefs(s).prefs).toEqual(DEFAULT_PREFS)
    s.setItem('proxy-print:print-prefs:v1', JSON.stringify({ flip: 'diagonal', scale: 500, paper: 'a3', rotateArt: 'sim' }))
    expect(loadPrefs(s).prefs).toEqual(DEFAULT_PREFS)
  })
})
