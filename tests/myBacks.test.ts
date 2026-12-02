import { describe, expect, it } from 'vitest'
import { MAX_BACKS, MAX_BYTES, addBack, listBacks, memoryBackStore, removeBack } from '../src/lib/myBacks'

const png = (n = 8) => ({ bytes: new Uint8Array(n), mime: 'image/png', name: 'meu-verso.png' })

describe('meus versos guardados', () => {
  it('guarda, lista do mais novo para o mais antigo e apaga', async () => {
    const s = memoryBackStore()
    const a = await addBack(s, png(), 1)
    const b = await addBack(s, { ...png(), name: 'dragão.jpg', mime: 'image/jpeg' }, 2)
    expect(a.name).toBe('meu-verso')
    expect((await listBacks(s)).map((x) => x.id)).toEqual([b.id, a.id])
    await removeBack(s, a.id)
    expect((await listBacks(s)).map((x) => x.name)).toEqual(['dragão'])
  })
  it('bytes guardados são os mesmos que vão para o PDF', async () => {
    const s = memoryBackStore()
    const bytes = Uint8Array.from([0x89, 0x50, 1, 2, 3])
    const a = await addBack(s, { bytes, mime: 'image/png', name: 'x.png' })
    expect([...(await listBacks(s))[0].bytes]).toEqual([...bytes])
    expect(a.mime).toBe('image/png')
  })
  it('recusa formato errado, imagem grande e passar do limite, com mensagem simples', async () => {
    const s = memoryBackStore()
    await expect(addBack(s, { ...png(), mime: 'image/gif' })).rejects.toThrow(/PNG ou JPEG/)
    await expect(addBack(s, png(MAX_BYTES + 1))).rejects.toThrow(/15 MB/)
    for (let i = 0; i < MAX_BACKS; i++) await addBack(s, png(), i)
    await expect(addBack(s, png())).rejects.toThrow(/Apague um/)
  })
  it('armazenamento quebrado não derruba a lista', async () => {
    const broken = { all: async () => { throw new Error('x') }, put: async () => {}, del: async () => {} }
    expect(await listBacks(broken)).toEqual([])
  })
})
