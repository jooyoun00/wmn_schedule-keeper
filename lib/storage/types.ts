import type { CreateScheduleInput, Schedule } from "@/lib/types/schedule";

/**
 * 저장소 공통 인터페이스
 * localStorage / Firebase 구현체가 이 규약을 따릅니다.
 */
export interface ScheduleStorage {
  getAll(): Promise<Schedule[]>;
  getById(id: string): Promise<Schedule | null>;
  create(input: CreateScheduleInput): Promise<Schedule>;
  update(id: string, patch: Partial<Schedule>): Promise<Schedule>;
  remove(id: string): Promise<void>;
}

export type StorageProvider = "local" | "firebase";
