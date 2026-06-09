import type { CreateScheduleInput, Schedule } from "@/lib/types/schedule";
import type { ScheduleStorage } from "./types";

const STORAGE_KEY = "wm_schedules";

function readAll(): Schedule[] {
  if (typeof window === "undefined") return [];

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];

  try {
    return JSON.parse(raw) as Schedule[];
  } catch {
    return [];
  }
}

function writeAll(schedules: Schedule[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(schedules));
}

function createId(): string {
  return crypto.randomUUID();
}

/** 브라우저 localStorage 기반 저장소 (MVP·오프라인 데모용) */
export const localStorageAdapter: ScheduleStorage = {
  async getAll() {
    return readAll().sort(
      (a, b) =>
        new Date(a.scheduled_at).getTime() -
        new Date(b.scheduled_at).getTime(),
    );
  },

  async getById(id) {
    return readAll().find((s) => s.id === id) ?? null;
  },

  async create(input) {
    const schedule: Schedule = {
      ...input,
      id: createId(),
      created_at: new Date().toISOString(),
    };

    const schedules = readAll();
    schedules.push(schedule);
    writeAll(schedules);

    return schedule;
  },

  async update(id, patch) {
    const schedules = readAll();
    const index = schedules.findIndex((s) => s.id === id);

    if (index === -1) {
      throw new Error(`일정을 찾을 수 없습니다: ${id}`);
    }

    schedules[index] = { ...schedules[index], ...patch };
    writeAll(schedules);

    return schedules[index];
  },

  async remove(id) {
    writeAll(readAll().filter((s) => s.id !== id));
  },
};
