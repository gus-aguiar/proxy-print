import { t } from './i18n'
/** Versos enviados pela pessoa, guardados no navegador (IndexedDB) para reusar. */
export interface MyBack {
  id: string
  name: string
  bytes: Uint8Array
  mime: 'image/png' | 'image/jpeg'
  createdAt: number
}

export interface BackStore {
  all(): Promise<MyBack[]>
  put(b: MyBack): Promise<void>
  del(id: string): Promise<void>
}

export const MAX_BACKS = 24
export const MAX_BYTES = 15 * 1024 * 1024

export function memoryBackStore(): BackStore & { map: Map<string, MyBack> } {
  const map = new Map<string, MyBack>()
  return {
    map,
    async all() {
      return [...map.values()]
    },
    async put(b) {
      map.set(b.id, b)
    },
    async del(id) {
      map.delete(id)
    },
  }
}

/** IndexedDB próprio (não mexe no cache da Scryfall). Sem IndexedDB (modo privado), cai na memória: funciona até fechar a aba. */
export function idbBackStore(): BackStore & { persistent: () => Promise<boolean> } {
  const mem = memoryBackStore()
  let dbp: Promise<IDBDatabase | null> | null = null
  const open = () =>
    (dbp ??= new Promise((resolve) => {
      try {
        const req = indexedDB.open('proxy-print-backs', 1)
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains('backs')) req.result.createObjectStore('backs', { keyPath: 'id' })
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
        req.onblocked = () => resolve(null)
      } catch {
        resolve(null)
      }
    }))
  const run = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T | undefined> => {
    const db = await open()
    if (!db) return undefined
    return new Promise((resolve, reject) => {
      try {
        const t = db.transaction('backs', mode)
        const r = fn(t.objectStore('backs'))
        t.oncomplete = () => resolve(r ? (r.result as T) : undefined)
        t.onerror = () => reject(t.error ?? new Error('Falha ao salvar o verso no navegador.'))
        t.onabort = () => reject(t.error ?? new Error('Sem espaço para salvar o verso no navegador.'))
      } catch (e) {
        reject(e)
      }
    })
  }
  return {
    persistent: async () => (await open()) !== null,
    async all() {
      if (!(await open())) return mem.all()
      return (await run<MyBack[]>('readonly', (s) => s.getAll())) ?? []
    },
    async put(b) {
      if (!(await open())) return mem.put(b)
      await run('readwrite', (s) => s.put(b))
    },
    async del(id) {
      if (!(await open())) return mem.del(id)
      await run('readwrite', (s) => s.delete(id))
    },
  }
}

const newId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`)

/** Lista do mais novo para o mais antigo. Nunca lança: sem armazenamento, volta vazia. */
export async function listBacks(store: BackStore): Promise<MyBack[]> {
  try {
    return (await store.all()).sort((a, b) => b.createdAt - a.createdAt)
  } catch {
    return []
  }
}

/** Valida e guarda. Erros em linguagem simples para mostrar na tela. */
export async function addBack(store: BackStore, img: { bytes: Uint8Array; mime: string; name: string }, now = Date.now()): Promise<MyBack> {
  if (img.mime !== 'image/png' && img.mime !== 'image/jpeg') throw new Error(t('Use uma imagem PNG ou JPEG.', 'Use a PNG or JPEG image.'))
  if (img.bytes.byteLength > MAX_BYTES) throw new Error(t('Imagem grande demais (máximo 15 MB).', 'Image too large (15 MB max).'))
  const list = await listBacks(store)
  if (list.length >= MAX_BACKS) throw new Error(t(`Você já tem ${MAX_BACKS} versos guardados. Apague um para guardar outro.`, `You already have ${MAX_BACKS} saved backs. Delete one to save another.`))
  const name = img.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Meu verso'
  const b: MyBack = { id: newId(), name, bytes: img.bytes, mime: img.mime, createdAt: now }
  await store.put(b)
  return b
}

export async function removeBack(store: BackStore, id: string): Promise<void> {
  await store.del(id)
}
