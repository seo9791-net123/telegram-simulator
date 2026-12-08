import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, isFirebaseConfigured, storage } from "./firebase";
import {
  DEFAULT_CONFIG,
  DEFAULT_MESSAGES,
  type ChatConfig,
  type ChatMessage,
} from "../types";

const LOCAL_STORAGE_KEY = "telecraft_simulator_state_v1";
const FIRESTORE_COLLECTION = "simulators";
const FIRESTORE_DOC_ID = "default";

export interface SimulatorStatePayload {
  config: ChatConfig;
  messages: ChatMessage[];
  updatedAt: number;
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
    return {
      config: { ...DEFAULT_CONFIG, ...parsed.config },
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
  } catch (err) {
    console.warn("LocalStorage 저장 중 용량 초과 또는 오류가 발생했습니다.", err);
  }
}

export function clearLocalState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export async function loadInitialSimulatorState(): Promise<SimulatorStatePayload> {
  const local = loadLocalState();

  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(
        doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID),
      );
      if (snap.exists()) {
        const data = snap.data() as Partial<SimulatorStatePayload>;
        if (data.config && Array.isArray(data.messages)) {
          const remote: SimulatorStatePayload = {
            config: { ...DEFAULT_CONFIG, ...data.config },
            messages: data.messages,
            updatedAt:
              typeof data.updatedAt === "number" ? data.updatedAt : Date.now(),
          };
          saveLocalState(remote);
          return remote;
        }
      }
    } catch (err) {
      console.warn(
        "Firestore 초기 데이터를 불러오지 못해 로컬 저장소 폴백을 사용합니다.",
        err,
      );
    }
  }

  if (local) return local;

  return {
    config: DEFAULT_CONFIG,
    messages: DEFAULT_MESSAGES,
    updatedAt: Date.now(),
  };
}

export function subscribeSimulatorState(
  onUpdate: (payload: SimulatorStatePayload) => void,
): Unsubscribe | null {
  if (!isFirebaseConfigured || !db) return null;

  try {
    return onSnapshot(
      doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as Partial<SimulatorStatePayload>;
        if (!data.config || !Array.isArray(data.messages)) return;
        const payload: SimulatorStatePayload = {
          config: { ...DEFAULT_CONFIG, ...data.config },
          messages: data.messages,
          updatedAt:
            typeof data.updatedAt === "number" ? data.updatedAt : Date.now(),
        };
        saveLocalState(payload);
        onUpdate(payload);
      },
      (err) => {
        console.warn("Firestore 실시간 동기화 오류:", err);
      },
    );
  } catch {
    return null;
  }
}

/**
 * Strips oversized inline base64 data URLs before persisting to Firestore
 * (Firestore documents have a 1MB limit; images should go through Firebase Storage).
 */
function sanitizeForFirestore(
  payload: SimulatorStatePayload,
): SimulatorStatePayload {
  const isOversizedDataUrl = (url?: string | null) =>
    Boolean(url && url.startsWith("data:") && url.length > 180_000);

  return {
    updatedAt: payload.updatedAt,
    config: {
      ...payload.config,
      avatarUrl: isOversizedDataUrl(payload.config.avatarUrl)
        ? DEFAULT_CONFIG.avatarUrl
        : payload.config.avatarUrl,
      customBackgroundUrl: isOversizedDataUrl(payload.config.customBackgroundUrl)
        ? null
        : payload.config.customBackgroundUrl,
    },
    messages: payload.messages.slice(0, 200).map((m) => ({
      ...m,
      imageUrl: isOversizedDataUrl(m.imageUrl) ? undefined : m.imageUrl,
    })),
  };
}

export async function persistSimulatorState(
  payload: SimulatorStatePayload,
): Promise<{ syncedToCloud: boolean }> {
  saveLocalState(payload);

  if (!isFirebaseConfigured || !db) {
    return { syncedToCloud: false };
  }

  try {
    const cleanPayload = sanitizeForFirestore(payload);
    await setDoc(
      doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID),
      cleanPayload,
      { merge: true },
    );
    return { syncedToCloud: true };
  } catch (err) {
    console.warn("Firestore 저장 실패 (로컬 저장소에는 유지됨):", err);
    return { syncedToCloud: false };
  }
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("이미지를 읽을 수 없습니다."));
      }
    };
    reader.onerror = () => reject(new Error("이미지 읽기에 실패했습니다."));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image file to Firebase Storage when configured and returns its
 * public download URL. Falls back cleanly to a local Data URL when Storage
 * env vars are absent or unavailable.
 */
export async function uploadSimulatorImage(
  file: File,
  folder: "avatars" | "backgrounds" | "messages",
): Promise<{ url: string; storedInFirebase: boolean }> {
  if (isFirebaseConfigured && storage) {
    try {
      const ext = (file.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || "jpg"}`;
      const storageRef = ref(
        storage,
        `simulators/${FIRESTORE_DOC_ID}/${folder}/${safeName}`,
      );
      await uploadBytes(storageRef, file, {
        contentType: file.type || "image/jpeg",
      });
      const downloadUrl = await getDownloadURL(storageRef);
      return { url: downloadUrl, storedInFirebase: true };
    } catch (err) {
      console.warn(
        "Firebase Storage 업로드 실패로 로컬 이미지 데이터로 폴백합니다:",
        err,
      );
    }
  }

  const dataUrl = await fileToDataUrl(file);
  return { url: dataUrl, storedInFirebase: false };
}
