import { describe, expect, it } from 'vitest'
import { detectLang } from '../src/lib/i18n'

describe('idioma da interface', () => {
  it('lembra a escolha salva', () => expect(detectLang('en', ['pt-BR'])).toBe('en'))
  it('português do navegador → pt', () => expect(detectLang(null, ['pt-PT'])).toBe('pt'))
  it('outro idioma → en', () => expect(detectLang(null, ['de-DE', 'pt-BR'])).toBe('en'))
  it('sem navegador → pt', () => expect(detectLang(null, undefined)).toBe('pt'))
})
