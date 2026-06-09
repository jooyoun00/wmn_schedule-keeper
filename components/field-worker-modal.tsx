"use client";

import { useEffect, useState } from "react";
import type { Schedule } from "@/lib/types/schedule";

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocalValue(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

interface FieldWorkerModalProps {
  schedule: Schedule;
  onClose: () => void;
}

export function FieldWorkerModal({ schedule, onClose }: FieldWorkerModalProps) {
  const [expectedVisitAt, setExpectedVisitAt] = useState("");
  const [fieldAction, setFieldAction] = useState("");
  const [handoverNote, setHandoverNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  useEffect(() => {
    setExpectedVisitAt(toDatetimeLocalValue(schedule.expected_visit_at));
    setFieldAction(schedule.field_action ?? "");
    setHandoverNote(schedule.handover_note ?? "");
  }, [schedule]);

  async function handleSave() {
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/schedules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: schedule.id,
          expected_visit_at: fromDatetimeLocalValue(expectedVisitAt),
          field_action: fieldAction.trim() || null,
          handover_note: handoverNote.trim() || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "저장에 실패했습니다.");
      }

      setMessageType(data.warning ? "error" : "success");
      setMessage(data.warning ?? data.message ?? "저장되었습니다.");
      window.dispatchEvent(new Event("schedules-updated"));

      if (!data.warning) {
        setTimeout(onClose, 800);
      }
    } catch (error) {
      setMessageType("error");
      setMessage(
        error instanceof Error ? error.message : "저장 중 오류가 발생했습니다.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h3 className="text-lg font-semibold">기사 작성</h3>
        <p className="mt-1 text-sm text-slate-600">
          {schedule.customer} · {schedule.title} ({schedule.assignee || "담당자 미지정"})
        </p>

        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            <span className="font-medium">예상방문일정</span>
            <input
              type="datetime-local"
              value={expectedVisitAt}
              onChange={(e) => setExpectedVisitAt(e.target.value)}
              className="mt-1 w-full rounded-lg border p-2"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium">현장조치내역</span>
            <textarea
              value={fieldAction}
              onChange={(e) => setFieldAction(e.target.value)}
              placeholder="예: 충북 음성 현장 방문, 장비 점검 완료"
              className="mt-1 min-h-24 w-full rounded-lg border p-2"
            />
          </label>

          <label className="block text-sm">
            <span className="font-medium">이관내역</span>
            <textarea
              value={handoverNote}
              onChange={(e) => setHandoverNote(e.target.value)}
              placeholder="예: 후속 부품 발주 필요, 경영지원팀 이관"
              className="mt-1 min-h-20 w-full rounded-lg border p-2"
            />
          </label>
        </div>

        {message && (
          <p
            className={`mt-3 text-sm ${messageType === "error" ? "text-red-600" : "text-green-700"}`}
          >
            {message}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {saving ? "저장 중..." : "저장"}
          </button>
        </div>
      </div>
    </div>
  );
}
