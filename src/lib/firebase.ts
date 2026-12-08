import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || "",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || "",
};

function isValidEnvValue(val: string): boolean {
  return Boolean(
    val &&
      !val.startsWith("MY_") &&
      !val.startsWith("your-") &&
      !val.includes("REPLACE_WITH"),
  );
}

export const isFirebaseConfigured = Boolean(
  isValidEnvValue(firebaseConfig.apiKey) &&
    isValidEnvValue(firebaseConfig.projectId) &&
    isValidEnvValue(firebaseConfig.appId),
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app);
    if (isValidEnvValue(firebaseConfig.storageBucket)) {
      storage = getStorage(app);
    }
  } catch (err) {
    console.warn(
      "Firebase 초기화에 실패하여 로컬 저장소(LocalStorage) 폴백 모드로 동작합니다.",
      err,
    );
    app = null;
    db = null;
    storage = null;
  }
}

export { app, db, storage };
