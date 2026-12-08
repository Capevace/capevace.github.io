// Persistence, in this browser only: edits to the app's files and its SQLite
// database live in IndexedDB ("mateffyos.laravel-ide"), small UI settings in
// localStorage ("mateffyos.laravel-ide.ui"). Nothing leaves the device.
import type { Overrides } from "./protocol";

const DB_NAME = "mateffyos.laravel-ide";
const STORE = "state";
export const UI_KEY = "mateffyos.laravel-ide.ui";

export type Ui = { file?: string; url?: string; open?: string[]; console?: boolean; mode?: "artisan" | "tinker"; autoReload?: boolean };

let opening: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  opening ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null); // storage blocked: this session only
    }
  });
  return opening;
}

async function get<T>(key: string): Promise<T | undefined> {
  const db = await open();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const req = db.transaction(STORE).objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

async function put(key: string, value: unknown) {
  const db = await open();
  if (!db) return;
  try {
    db.transaction(STORE, "readwrite").objectStore(STORE).put(value, key);
  } catch {
    /* quota or blocked: this session only */
  }
}

export async function loadSaved(): Promise<{ overrides: Overrides; db: Uint8Array | null }> {
  const [overrides, db] = await Promise.all([get<Overrides>("files"), get<Uint8Array>("db")]);
  return { overrides: overrides ?? {}, db: db ?? null };
}
export const saveOverrides = (o: Overrides) => put("files", o);
export const saveDb = (bytes: Uint8Array) => put("db", bytes);

export async function clearSaved() {
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function readUi(): Ui {
  try {
    return JSON.parse(localStorage.getItem(UI_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
export function writeUi(ui: Ui) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(ui));
  } catch {
    /* storage blocked */
  }
}
