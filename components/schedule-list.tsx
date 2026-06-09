"use client";

import { useCallback, useEffect, useState } from "react";
import { FieldWorkerModal } from "@/components/field-worker-modal";
import { CATEGORY_COLORS } from "@/lib/constants/categories";
import type { Schedule } from "@/lib/types/schedule";
import { isOverdue } from "@/lib/utils/overdue";

type TabRange = "today" | "week";

export function ScheduleList() {
  const [tab, setTab] = useState<TabRange>("today");
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Schedule | null>(null);

  const loadSchedules = useCallback(async (range: TabRange) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/schedules?range=${range}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "일정을 불러오지 못했습니다.");
      }

      setSchedules(data.schedules ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "일정 조회 중 오류가 발생했습니다.",
      );
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSchedules(tab);

    const handleUpdate = () => loadSchedules(tab);
    window.addEventListener("schedules-updated", handleUpdate);
    return () => window.removeEventListener("schedules-updated", handleUpdate);
  }, [tab, loadSchedules]);

  return (
    <>
      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">일정 목록</h2>
          <div className="flex rounded-lg border p-1 text-sm">
            <button
              type="button"
              onClick={() => setTab("today")}
              className={`rounded-md px-3 py-1 ${tab === "today" ? "bg-slate-900 text-white" : "text-slate-600"}`}
            >
              오늘
            </button>
            <button
              type="button"
              onClick={() => setTab("week")}
              className={`rounded-md px-3 py-1 ${tab === "week" ? "bg-slate-900 text-white" : "text-slate-600"}`}
            >
              이번 주
            </button>
          </div>
        </div>

        <p className="mb-3 text-xs text-slate-500">
          일정을 클릭하면 기사 작성 팝업에서 예상방문·현장조치·이관내역을 입력할 수 있습니다.
        </p>

        {loading && <p className="text-sm text-slate-500">불러오는 중...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && !error && schedules.length === 0 && (
          <p className="text-sm text-slate-500">
            {tab === "today" ? "오늘 일정이 없습니다." : "이번 주 일정이 없습니다."}
          </p>
        )}

        {!loading && !error && schedules.length > 0 && (
          <ul className="space-y-2">
            {schedules.map((schedule) => {
              const overdue = isOverdue(schedule);
              const hasFieldNote =
                schedule.expected_visit_at ||
                schedule.field_action ||
                schedule.handover_note;

              return (
                <li key={schedule.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(schedule)}
                    className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition hover:bg-slate-50 ${
                      overdue ? "border-red-300 bg-red-50 hover:bg-red-50" : ""
                    }`}
                  >
                    <div>
                      <p className="font-medium">
                        {overdue && <span className="mr-1 text-red-600">⚠</span>}
                        {schedule.title}
                      </p>
                      <p className="text-sm text-slate-600">
                        {schedule.customer} · {schedule.assignee || "담당자 미지정"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(schedule.scheduled_at).toLocaleString("ko-KR")}
                        {overdue && (
                          <span className="ml-2 font-medium text-red-600">
                            기한초과
                          </span>
                        )}
                      </p>
                      {schedule.expected_visit_at && (
                        <p className="mt-1 text-xs text-blue-700">
                          방문예정:{" "}
                          {new Date(schedule.expected_visit_at).toLocaleString("ko-KR")}
                        </p>
                      )}
                      {hasFieldNote && schedule.field_action && (
                        <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                          조치: {schedule.field_action}
                        </p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${CATEGORY_COLORS[schedule.category]}`}
                    >
                      {schedule.category}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {selected && (
        <FieldWorkerModal
          schedule={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
