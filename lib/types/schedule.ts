/** PRD schedules 테이블 기준 공통 타입 */

export type ScheduleCategory = "AS" | "유지보수" | "정기점검" | "장비";
export type ScheduleStatus = "예정" | "완료";
export type ScheduleUrgency = "긴급" | "일반";

export interface Schedule {
  id: string;
  category: ScheduleCategory;
  customer: string;
  title: string;
  assignee: string;
  assignee_email: string;
  as_received_at?: string;
  scheduled_at: string;
  expected_visit_at?: string;
  field_action?: string;
  handover_note?: string;
  status: ScheduleStatus;
  urgency?: ScheduleUrgency;
  gcal_event_id?: string;
  memo?: string;
  created_at: string;
}

export type CreateScheduleInput = Omit<Schedule, "id" | "created_at">;

/** 기사 작성 팝업에서 수정하는 필드 */
export interface FieldWorkerUpdateInput {
  expected_visit_at?: string | null;
  field_action?: string | null;
  handover_note?: string | null;
}
