import { firebaseStorageAdapter } from "./firebase";
import { localStorageAdapter } from "./local";
import type { ScheduleStorage, StorageProvider } from "./types";

export function getStorageProvider(): StorageProvider {
  const provider = process.env.NEXT_PUBLIC_STORAGE_PROVIDER;

  if (provider === "firebase") return "firebase";
  return "local";
}

/** 환경변수에 따라 저장소 구현체를 선택합니다. */
export function getScheduleStorage(): ScheduleStorage {
  const provider = getStorageProvider();

  switch (provider) {
    case "firebase":
      return firebaseStorageAdapter;
    case "local":
    default:
      return localStorageAdapter;
  }
}

export type { ScheduleStorage, StorageProvider } from "./types";
