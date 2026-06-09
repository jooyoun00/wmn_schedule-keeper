import type { Schedule } from "@/lib/types/schedule";

/** PRD 누락 탐지: status=예정 AND scheduled_at < now */
export function isOverdue(schedule: Schedule, now = new Date()): boolean {
  if (schedule.status !== "예정") return false;
  return new Date(schedule.scheduled_at) < now;
}

export function filterOverdue(schedules: Schedule[]): Schedule[] {
  return schedules.filter((schedule) => isOverdue(schedule));
}

export function isToday(schedule: Schedule, now = new Date()): boolean {
  const date = new Date(schedule.scheduled_at);
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function isThisWeek(schedule: Schedule, now = new Date()): boolean {
  const date = new Date(schedule.scheduled_at);
  const start = new Date(now);
  start.setDate(now.getDate() - now.getDay());
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 7);

  return date >= start && date < end;
}
