import type { ScheduleCategory } from "@/lib/types/schedule";

export const SCHEDULE_CATEGORIES: ScheduleCategory[] = [
  "AS",
  "유지보수",
  "정기점검",
  "장비",
];

/** 대시보드 구분 색상 (PRD F2) */
export const CATEGORY_COLORS: Record<ScheduleCategory, string> = {
  AS: "bg-red-100 text-red-800",
  유지보수: "bg-blue-100 text-blue-800",
  정기점검: "bg-green-100 text-green-800",
  장비: "bg-amber-100 text-amber-800",
};
