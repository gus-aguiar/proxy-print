/** Cache chave→valor assíncrono. IndexedDB no navegador; memória nos testes. */
export interface KV {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, value: unknown): Promise<void>
}

export function memoryKV(): KV & { map: Map<string, unknown> } {
  const map = new Map<string, unknown>()
  return {
    map,
    async get<T>(k: string) {
      return map.get(k) as T | undefined
    },
    async set(k: string, v: unknown) {
      map.set(k, v)
    },
  }
}

/** IndexedDB com fallback silencioso para memória (modo privado, bloqueio, etc.). */
export function idbKV(store: string): KV {
  const mem = memoryKV()
  let dbp: Promise<IDBDatabase | null> | null = null
  const open = () =>
    (dbp ??= new Promise((resolve) => {
      try {
        const req = indexedDB.open('proxy-print', 1)
        req.onupgradeneeded = () => {
          for (const s of ['api', 'img']) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s)
        }
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => resolve(null)
      } catch {
        resolve(null)
      }
    }))
  const tx = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> => {
    const db = await open()
    if (!db) return undefined
    return new Promise((resolve) => {
      try {
        const r = fn(db.transaction(store, mode).objectStore(store))
        r.onsuccess = () => resolve(r.result as T)
        r.onerror = () => resolve(undefined)
      } catch {
        resolve(undefined)
      }
    })
  }
  return {
    async get<T>(k: string) {
      return (await tx<T>('readonly', (s) => s.get(k))) ?? mem.get<T>(k)
    },
    async set(k: string, v: unknown) {
      await mem.set(k, v)
      await tx('readwrite', (s) => s.put(v, k))
    },
  }
}
