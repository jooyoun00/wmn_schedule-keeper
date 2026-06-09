"use client";

import { useCallback, useEffect, useState } from "react";
import type { Schedule } from "@/lib/types/schedule";

export function OverdueAlert() {
  const [overdue, setOverdue] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOverdue = useCallback(async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/schedules?range=overdue");
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error);
      }

      setOverdue(data.schedules ?? []);
    } catch {
      setOverdue([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverdue();

    window.addEventListener("schedules-updated", loadOverdue);
    return () => window.removeEventListener("schedules-updated", loadOverdue);
  }, [loadOverdue]);

  if (loading || overdue.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
    >
      <p className="font-semibold">⚠ 기한초과 {overdue.length}건</p>
      <p className="mt-1 text-sm">아래 일정은 예정일이 지났지만 아직 완료되지 않았습니다.</p>
      <ul className="mt-2 space-y-1 text-sm">
        {overdue.map((schedule) => (
          <li key={schedule.id}>
            {schedule.customer} · {schedule.title} ({schedule.assignee || "담당자 미지정"})
          </li>
        ))}
      </ul>
    </div>
  );
}
