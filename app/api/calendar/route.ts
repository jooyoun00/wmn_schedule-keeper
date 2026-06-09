import { NextResponse } from "next/server";
import { createCalendarEvent } from "@/lib/google";
import { getScheduleById, updateScheduleGcalEventId } from "@/lib/supabase";

/**
 * POST /api/calendar
 * 일정 저장 후 Google Calendar 이벤트 생성 + gcal_event_id 업데이트 (F3)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const scheduleId = body?.scheduleId;

    if (!scheduleId || typeof scheduleId !== "string") {
      return NextResponse.json(
        { error: "scheduleId가 필요합니다." },
        { status: 400 },
      );
    }

    const schedule = await getScheduleById(scheduleId);

    if (!schedule) {
      return NextResponse.json(
        { error: "일정을 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    if (schedule.gcal_event_id) {
      return NextResponse.json({
        gcal_event_id: schedule.gcal_event_id,
        message: "이미 캘린더에 등록된 일정입니다.",
        alreadyExists: true,
      });
    }

    const { eventId, inviteSent, warning } = await createCalendarEvent({
      category: schedule.category,
      customer: schedule.customer,
      title: schedule.title,
      assignee_email: schedule.assignee_email,
      scheduled_at: schedule.scheduled_at,
    });

    await updateScheduleGcalEventId(scheduleId, eventId);

    let message = inviteSent
      ? "캘린더 이벤트가 생성되었고 담당자에게 초대 메일이 발송됩니다."
      : "캘린더 이벤트가 생성되었습니다. (담당자 이메일 없음 — 초대 메일 미발송)";

    if (warning) {
      message = warning;
    }

    return NextResponse.json({
      gcal_event_id: eventId,
      message,
      inviteSent,
      warning,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "캘린더 연동 중 오류가 발생했습니다.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
