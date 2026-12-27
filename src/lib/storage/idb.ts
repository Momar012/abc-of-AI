/*
 * A tiny IndexedDB helper (no library). IndexedDB is the browser's large built-in store: free, offline, and on a
 * Chromebook it allows hundreds of MB or more, against localStorage's ~5 MB. One database, three stores:
 *   images  — picture bytes (Blob), keyed "bank:<item id>" or "block:<canvas image block id>"
 *   models  — trained models, keyed by model id (feature lists as Float32Array)
 *   kv      — the small JSON parts: "project", "workspaces", "canvasBackup"
 */

const DB_NAME = 'abita'
const DB_VERSION = 1
export const STORES = ['images', 'models', 'kv'] as const
export type StoreName = (typeof STORES)[number]

/** Testing only: localStorage "abcai_idb_debug" = "off" (pretend IndexedDB is missing) or "fail-write". */
const debugFlag = () => {
  try {
    return localStorage.getItem('abcai_idb_debug')
  } catch {
    return null
  }
}

let dbPromise: Promise<IDBDatabase> | null = null

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined' || debugFlag() === 'off') {
      reject(new Error('IndexedDB is not available'))
      return
    }
    const open = indexedDB.open(DB_NAME, DB_VERSION)
    open.onupgradeneeded = () => {
      for (const s of STORES) if (!open.result.objectStoreNames.contains(s)) open.result.createObjectStore(s)
    }
    open.onsuccess = () => {
      const db = open.result
      // Another tab upgrading the database later: let it, and reopen next time.
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      resolve(db)
    }
    open.onerror = () => reject(open.error)
    open.onblocked = () => reject(new Error('IndexedDB is blocked by another tab'))
  })
  dbPromise.catch(() => {
    dbPromise = null
  })
  return dbPromise
}

export async function idbAvailable(): Promise<boolean> {
  try {
    await openDb()
    return true
  } catch {
    return false
  }
}

export async function idbGet<T>(store: StoreName, key: string): Promise<T | undefined> {
  const db = await openDb()
  return req<T | undefined>(db.transaction(store, 'readonly').objectStore(store).get(key))
}

export async function idbGetMany<T>(store: StoreName, keys: string[]): Promise<Map<string, T>> {
  const out = new Map<string, T>()
  if (!keys.length) return out
  const db = await openDb()
  const os = db.transaction(store, 'readonly').objectStore(store)
  const values = await Promise.all(keys.map((k) => req<T | undefined>(os.get(k))))
  keys.forEach((k, i) => {
    if (values[i] !== undefined) out.set(k, values[i] as T)
  })
  return out
}

export async function idbKeys(store: StoreName): Promise<string[]> {
  const db = await openDb()
  return (await req(db.transaction(store, 'readonly').objectStore(store).getAllKeys())).map(String)
}

export interface WriteOps {
  put?: Partial<Record<StoreName, Array<[string, unknown]>>>
  del?: Partial<Record<StoreName, string[]>>
}

/** Every put and delete in ONE transaction: all of it is saved, or (on an error such as a full disk) none of it. */
export async function idbWrite(ops: WriteOps): Promise<void> {
  if (debugFlag() === 'fail-write') throw new DOMException('Test: forced write failure', 'QuotaExceededError')
  const names = STORES.filter((s) => ops.put?.[s]?.length || ops.del?.[s]?.length)
  if (!names.length) return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(names, 'readwrite')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error ?? new DOMException('Transaction aborted', 'AbortError'))
    for (const s of names) {
      const os = tx.objectStore(s)
      for (const k of ops.del?.[s] ?? []) os.delete(k)
      for (const [k, v] of ops.put?.[s] ?? []) os.put(v, k)
    }
  })
}

/**
 * Ask the browser not to clear our data when the disk runs low. Chrome, Edge and Safari decide silently;
 * Firefox shows a permission popup instead, which would puzzle a kid, so it isn't asked there (Firefox keeps
 * the data anyway unless the disk is nearly full).
 */
export function requestPersistentStorage() {
  try {
    if (/firefox|fxios/i.test(navigator.userAgent)) return
    void navigator.storage?.persist?.()
  } catch {
    /* not supported: fine */
  }
}

/** Bytes used by this site (all its storage), or null if the browser can't say. */
export async function storageUsed(): Promise<number | null> {
  try {
    const e = await navigator.storage?.estimate?.()
    return e?.usage ?? null
  } catch {
    return null
  }
}
