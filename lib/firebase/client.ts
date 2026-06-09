/**
 * Firebase 클라이언트 초기화 (firebase 모드 전환 시 사용)
 *
 * TODO:
 * import { initializeApp, getApps } from "firebase/app";
 * import { getFirestore } from "firebase/firestore";
 */

export function getFirebaseConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
}

/** Firebase 앱·Firestore 인스턴스 반환 — 구현 예정 */
export function getFirestoreDb() {
  throw new Error(
    "Firebase가 아직 설정되지 않았습니다. firebase 패키지 설치 후 client.ts를 완성하세요.",
  );
}
