// The last Winamp skin loaded from disk, kept in IndexedDB
// (database "mateffyos.winamp", store "skin", key "current") so it survives a
// reload. Only ever read and written in this browser.
const DB = "mateffyos.winamp";
const STORE = "skin";
const KEY = "current";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  try {
    const db = await open();
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).finally(() => db.close());
  } catch {
    return null; // private mode / storage blocked: skins just aren't remembered
  }
}

export const loadSkin = async () => {
  const v = await run<Blob | undefined>("readonly", (s) => s.get(KEY));
  return v instanceof Blob ? v : null;
};
export const saveSkin = (file: Blob) => run("readwrite", (s) => s.put(file, KEY));
export const clearSkin = () => run("readwrite", (s) => s.delete(KEY));
