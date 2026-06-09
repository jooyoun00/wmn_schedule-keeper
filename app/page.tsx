"use client";

import { useState } from "react";
import { OverdueAlert } from "@/components/overdue-alert";
import { ScheduleForm } from "@/components/schedule-form";
import { ScheduleList } from "@/components/schedule-list";

export default function HomePage() {
  const [showRegister, setShowRegister] = useState(false);

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">일정목록</h1>
          <p className="text-sm text-slate-600">
            월드멀티넷 경영지원팀 일정을 등록·조회하고, 현장 후속 내용을 기록합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRegister((prev) => !prev)}
          className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white"
        >
          {showRegister ? "닫기" : "새 일정 등록"}
        </button>
      </header>

      <OverdueAlert />
      {showRegister && <ScheduleForm onSaved={() => setShowRegister(false)} />}
      <ScheduleList />
    </main>
  );
}
