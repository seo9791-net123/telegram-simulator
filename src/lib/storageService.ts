import {
  DEFAULT_CONFIG,
  DEFAULT_MESSAGES,
  type ChatConfig,
  type ChatMessage,
} from "../types";

const DB_NAME = "telecraft_simulator_db";
const DB_VERSION = 1;
const STORE_NAME = "simulator_state";
const STATE_KEY = "default";
const LOCAL_STORAGE_KEY = "telecraft_simulator_state_v2";

export interface SimulatorStatePayload {
  config: ChatConfig;
  messages: ChatMessage[];
  updatedAt: number;
}

function openSimulatorDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(req.error ?? new Error("IndexedDB open error"));
  });
}

async function readFromIndexedDb(): Promise<SimulatorStatePayload | null> {
  try {
    const db = await openSimulatorDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => {
        const val = req.result as Partial<SimulatorStatePayload> | undefined;
        if (val && val.config && Array.isArray(val.messages)) {
          const sanitizedBg =
            typeof val.config.customBackgroundUrl === "string" &&
            val.config.customBackgroundUrl.startsWith("/public/assets/")
              ? null
              : val.config.customBackgroundUrl ?? null;
          resolve({
            config: {
              ...DEFAULT_CONFIG,
              ...val.config,
              customBackgroundUrl: sanitizedBg,
            },
            messages: val.messages,
            updatedAt:
              typeof val.updatedAt === "number" ? val.updatedAt : Date.now(),
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDb(
  payload: SimulatorStatePayload,
): Promise<boolean> {
  try {
    const db = await openSimulatorDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(payload, STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

async function deleteFromIndexedDb(): Promise<void> {
  try {
    const db = await openSimulatorDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(STATE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore cleanup errors
  }
}

export function loadLocalState(): SimulatorStatePayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SimulatorStatePayload>;
    if (!parsed || !parsed.config || !Array.isArray(parsed.messages)) {
      return null;
    }
    const sanitizedBg =
      typeof parsed.config.customBackgroundUrl === "string" &&
      parsed.config.customBackgroundUrl.startsWith("/public/assets/")
        ? null
        : parsed.config.customBackgroundUrl ?? null;
    return {
      config: {
        ...DEFAULT_CONFIG,
        ...parsed.config,
        customBackgroundUrl: sanitizedBg,
      },
      messages: parsed.messages,
      updatedAt:
        typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveLocalState(payload: SimulatorStatePayload): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota exceeded on localStorage when large images are saved in IndexedDB
  }
}

export function clearLocalState(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore errors
    }
  }
  void deleteFromIndexedDb();
}

export async function loadInitialSimulatorState(): Promise<SimulatorStatePayload> {
  const fromIdb = await readFromIndexedDb();
  if (fromIdb) return fromIdb;

  const fromLocal = loadLocalState();
  if (fromLocal) return fromLocal;

  return {
    config: DEFAULT_CONFIG,
    messages: DEFAULT_MESSAGES,
    updatedAt: Date.now(),
  };
}

export async function persistSimulatorState(
  payload: SimulatorStatePayload,
): Promise<void> {
  await writeToIndexedDb(payload);
  saveLocalState(payload);
}

export function uploadSimulatorImage(file: File): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve({ url: reader.result });
      } else {
        reject(new Error("이미지를 읽을 수 없습니다."));
      }
    };
    reader.onerror = () => reject(new Error("이미지 읽기에 실패했습니다."));
    reader.readAsDataURL(file);
  });
}
