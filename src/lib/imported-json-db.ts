const DB_NAME = 'jsongaze'
const DB_VERSION = 1
const STORE_NAME = 'imported'
const RECORD_KEY = 'slot'

export type ImportedJsonRecord = {
  displayName: string
  document: unknown
  updatedAt: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB'))
    request.onsuccess = () => resolve(request.result)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
  })
}

export async function getImported(): Promise<ImportedJsonRecord | null> {
  const db = await openDb()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const request = tx.objectStore(STORE_NAME).get(RECORD_KEY)
      request.onerror = () => reject(request.error ?? new Error('Read failed'))
      request.onsuccess = () => {
        const value = request.result
        if (!value || typeof value !== 'object') {
          resolve(null)
          return
        }
        const row = value as ImportedJsonRecord
        if (typeof row.displayName !== 'string' || row.document === undefined) {
          resolve(null)
          return
        }
        resolve(row)
      }
    })
  } finally {
    db.close()
  }
}

export async function setImported(record: ImportedJsonRecord): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.onerror = () => reject(tx.error ?? new Error('Write failed'))
      tx.oncomplete = () => resolve()
      tx.objectStore(STORE_NAME).put(record, RECORD_KEY)
    })
  } finally {
    db.close()
  }
}
