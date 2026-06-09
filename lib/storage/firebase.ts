import type { CreateScheduleInput, Schedule } from "@/lib/types/schedule";
import type { ScheduleStorage } from "./types";

/**
 * Firebase Firestore 저장소 (확장용 스켈레톤)
 *
 * 사용 시:
 * 1. firebase 패키지 설치
 * 2. lib/firebase/client.ts 에 앱 초기화
 * 3. 아래 TODO를 Firestore CRUD로 구현
 */
export const firebaseStorageAdapter: ScheduleStorage = {
  async getAll() {
    // TODO: collection("schedules").orderBy("scheduled_at").get()
    console.warn("[firebase] getAll — 아직 미구현");
    return [];
  },

  async getById(id) {
    // TODO: doc("schedules", id).get()
    console.warn("[firebase] getById — 아직 미구현:", id);
    return null;
  },

  async create(input: CreateScheduleInput) {
    // TODO: collection("schedules").add({ ...input, created_at })
    const schedule: Schedule = {
      ...input,
      id: "firebase-placeholder",
      created_at: new Date().toISOString(),
    };

    throw new Error(
      "Firebase 저장소가 아직 구현되지 않았습니다. lib/storage/firebase.ts를 완성하세요.",
    );
  },

  async update(id, patch) {
    // TODO: doc("schedules", id).update(patch)
    throw new Error(`Firebase update 미구현: ${id}`, { cause: patch });
  },

  async remove(id) {
    // TODO: doc("schedules", id).delete()
    throw new Error(`Firebase remove 미구현: ${id}`);
  },
};
