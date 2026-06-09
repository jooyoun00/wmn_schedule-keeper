import { NextResponse } from "next/server";
import {
  createSchedule,
  listSchedules,
  updateScheduleFieldWorker,
  type ScheduleRange,
} from "@/lib/supabase";
import { updateCalendarEventTime } from "@/lib/google";
import type {
  CreateScheduleInput,
  FieldWorkerUpdateInput,
} from "@/lib/types/schedule";

/** GET /api/schedules?range=today|week|overdue */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const range = (searchParams.get("range") ?? "week") as ScheduleRange;

    if (range !== "today" && range !== "week" && range !== "overdue") {
      return NextResponse.json(
        { error: "range는 today, week, overdue 중 하나여야 합니다." },
        { status: 400 },
      );
    }

    const schedules = await listSchedules(range);
    return NextResponse.json({ schedules });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "일정 조회 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** POST /api/schedules — 일정 저장 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateScheduleInput;

    if (!body.category || !body.customer || !body.title || !body.scheduled_at) {
      return NextResponse.json(
        { error: "category, customer, title, scheduled_at은 필수입니다." },
        { status: 400 },
      );
    }

    const schedule = await createSchedule(body);
    return NextResponse.json({ schedule }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "일정 저장 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** PATCH /api/schedules — 기사 작성 팝업 필드 업데이트 */
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = body?.id as string | undefined;

    if (!id) {
      return NextResponse.json({ error: "id가 필요합니다." }, { status: 400 });
    }

    const patch: FieldWorkerUpdateInput = {
      expected_visit_at: body.expected_visit_at ?? null,
      field_action: body.field_action ?? null,
      handover_note: body.handover_note ?? null,
    };

    const schedule = await updateScheduleFieldWorker(id, patch);

    // 예상방문일정 저장 시 팀 공용 캘린더 이벤트 시간 갱신
    if (patch.expected_visit_at && schedule.gcal_event_id) {
      try {
        await updateCalendarEventTime(
          schedule.gcal_event_id,
          patch.expected_visit_at,
        );
      } catch (calError) {
        const calMessage =
          calError instanceof Error ? calError.message : "캘린더 갱신 실패";
        return NextResponse.json({
          schedule,
          warning: `내용은 저장되었으나 캘린더 시간 갱신에 실패했습니다: ${calMessage}`,
        });
      }
    }

    return NextResponse.json({
      schedule,
      message: "기사 작성 내용이 저장되었습니다.",
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "기사 작성 내용 저장 중 오류가 발생했습니다.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
