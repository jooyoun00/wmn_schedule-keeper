"use client";

import { useState } from "react";
import { SCHEDULE_CATEGORIES } from "@/lib/constants/categories";
import type {
  CreateScheduleInput,
  ScheduleCategory,
} from "@/lib/types/schedule";

interface ParseFormData {
  category: ScheduleCategory;
  customer: string;
  title: string;
  assignee: string;
  assignee_email: string;
  as_received_at?: string;
  scheduled_at: string;
  status: "예정";
}

interface ScheduleFormProps {
  onSaved?: () => void;
}

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDatetimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}

export function ScheduleForm({ onSaved }: ScheduleFormProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [modalOpen, setModalOpen] = useState(false);
  const [needsReview, setNeedsReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState<ParseFormData | null>(null);

  async function handleParse(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "파싱에 실패했습니다.");
      }

      setFormData(data.parsed as ParseFormData);
      setNeedsReview(Boolean(data.needsReview));
      setReviewMessage(data.reviewMessage ?? null);
      setModalOpen(true);
    } catch (error) {
      setMessageType("error");
      setMessage(
        error instanceof Error ? error.message : "파싱 중 오류가 발생했습니다.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!formData) return;

    if (!formData.customer.trim() || !formData.title.trim() || !formData.scheduled_at) {
      setMessageType("error");
      setMessage("고객사, 제목, 예정 일시는 필수입니다.");
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const payload: CreateScheduleInput = {
        category: formData.category,
        customer: formData.customer.trim(),
        title: formData.title.trim(),
        assignee: formData.assignee.trim(),
        assignee_email: formData.assignee_email.trim(),
        as_received_at: formData.as_received_at || undefined,
        scheduled_at: formData.scheduled_at,
        status: "예정",
      };

      const res = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "일정 저장에 실패했습니다.");
      }

      const schedule = data.schedule;
      let successMessage = "일정이 등록되었습니다.";

      try {
        const calRes = await fetch("/api/calendar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scheduleId: schedule.id }),
        });

        const calData = await calRes.json();

        if (!calRes.ok) {
          successMessage = `일정은 저장되었으나 캘린더 연동에 실패했습니다: ${calData.error}`;
          setMessageType("error");
        } else {
          successMessage =
            calData.message ?? "일정이 등록되고 캘린더에 추가되었습니다.";
          setMessageType(calData.warning ? "error" : "success");
        }
      } catch {
        successMessage =
          "일정은 저장되었으나 캘린더 연동 중 오류가 발생했습니다.";
        setMessageType("error");
      }

      setText("");
      setModalOpen(false);
      setFormData(null);
      setMessage(successMessage);
      window.dispatchEvent(new Event("schedules-updated"));
      onSaved?.();
    } catch (error) {
      setMessageType("error");
      setMessage(
        error instanceof Error ? error.message : "저장 중 오류가 발생했습니다.",
      );
    } finally {
      setSaving(false);
    }
  }

  function updateField<K extends keyof ParseFormData>(
    key: K,
    value: ParseFormData[K],
  ) {
    setFormData((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  return (
    <>
      <section className="rounded-xl border bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">자연어 일정 등록</h2>
        <form onSubmit={handleParse} className="space-y-3">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='예: 내일 14시 ABC전자 정기점검, 담당 김철수(kim@worldmn.co.kr)'
            className="min-h-24 w-full rounded-lg border p-3 text-sm outline-none focus:border-slate-400"
          />
          <button
            type="submit"
            disabled={loading || !text.trim()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
          >
            {loading ? "파싱 중..." : "등록"}
          </button>
        </form>
        {message && (
          <p
            className={`mt-2 text-sm ${messageType === "error" ? "text-red-600" : "text-green-700"}`}
          >
            {message}
          </p>
        )}
      </section>

      {modalOpen && formData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold">파싱 결과 확인</h3>
            <p className="mt-1 text-sm text-slate-600">
              내용을 확인하고 필요하면 수정한 뒤 저장하세요.
            </p>

            {needsReview && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {reviewMessage ?? "파싱 신뢰도가 낮습니다. 저장 전 내용을 확인해 주세요."}
              </p>
            )}

            <div className="mt-4 space-y-3">
              <label className="block text-sm">
                <span className="font-medium">구분</span>
                <select
                  value={formData.category}
                  onChange={(e) =>
                    updateField("category", e.target.value as ScheduleCategory)
                  }
                  className="mt-1 w-full rounded-lg border p-2"
                >
                  {SCHEDULE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <span className="font-medium">고객사</span>
                <input
                  value={formData.customer}
                  onChange={(e) => updateField("customer", e.target.value)}
                  className="mt-1 w-full rounded-lg border p-2"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium">제목</span>
                <input
                  value={formData.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className="mt-1 w-full rounded-lg border p-2"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium">담당자</span>
                <input
                  value={formData.assignee}
                  onChange={(e) => updateField("assignee", e.target.value)}
                  className="mt-1 w-full rounded-lg border p-2"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium">담당자 이메일</span>
                <input
                  type="email"
                  value={formData.assignee_email}
                  onChange={(e) => updateField("assignee_email", e.target.value)}
                  className="mt-1 w-full rounded-lg border p-2"
                  placeholder="kim@worldmn.co.kr"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  캘린더 초대 메일 발송용 — @ 포함 전체 주소를 입력하세요.
                </span>
              </label>

              <label className="block text-sm">
                <span className="font-medium">AS접수일시</span>
                <input
                  type="datetime-local"
                  value={
                    formData.as_received_at
                      ? toDatetimeLocalValue(formData.as_received_at)
                      : ""
                  }
                  onChange={(e) =>
                    updateField(
                      "as_received_at",
                      e.target.value
                        ? fromDatetimeLocalValue(e.target.value)
                        : undefined,
                    )
                  }
                  className="mt-1 w-full rounded-lg border p-2"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  AS 건일 때 접수 시각을 입력·보정하세요. 해당 없으면 비워두세요.
                </span>
              </label>

              <label className="block text-sm">
                <span className="font-medium">예정 일시</span>
                <input
                  type="datetime-local"
                  value={toDatetimeLocalValue(formData.scheduled_at)}
                  onChange={(e) =>
                    updateField(
                      "scheduled_at",
                      fromDatetimeLocalValue(e.target.value),
                    )
                  }
                  className="mt-1 w-full rounded-lg border p-2"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setFormData(null);
                }}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                취소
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
      )}
    </>
  );
}
