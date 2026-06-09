import { createClient, SupabaseClient } from "@supabase/supabase-js";
import type {
  CreateScheduleInput,
  FieldWorkerUpdateInput,
  Schedule,
  ScheduleStatus,
} from "@/lib/types/schedule";

/** 조회 범위: 오늘 | 이번 주 | 기한초과 */
export type ScheduleRange = "today" | "week" | "overdue";

let supabaseClient: SupabaseClient | null = null;

/** Supabase 클라이언트 (서버 전용) */
export function getSupabase(): SupabaseClient {
  if (supabaseClient) return supabaseClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase 환경변수가 설정되지 않았습니다. .env.local을 확인하세요.",
    );
  }

  supabaseClient = createClient(url, anonKey);
  return supabaseClient;
}

/** KST 기준 YYYY-MM-DD 문자열 */
function formatKstDate(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** KST 날짜 문자열에 n일 더하기 */
function addDaysKst(dateStr: string, days: number): string {
  const base = new Date(`${dateStr}T12:00:00+09:00`);
  base.setDate(base.getDate() + days);
  return formatKstDate(base);
}

/** KST 기준 조회 구간 계산 */
function getRangeBounds(range: ScheduleRange): { from: string; to: string } {
  const today = formatKstDate(new Date());

  if (range === "today") {
    return {
      from: `${today}T00:00:00+09:00`,
      to: `${addDaysKst(today, 1)}T00:00:00+09:00`,
    };
  }

  // 이번 주: 일요일 00:00 ~ 다음 주 일요일 00:00 (KST)
  const noon = new Date(`${today}T12:00:00+09:00`);
  const dayOfWeek = noon.getDay();
  const weekStart = addDaysKst(today, -dayOfWeek);
  const weekEnd = addDaysKst(weekStart, 7);

  return {
    from: `${weekStart}T00:00:00+09:00`,
    to: `${weekEnd}T00:00:00+09:00`,
  };
}

function mapRow(row: Record<string, unknown>): Schedule {
  return {
    id: row.id as string,
    category: row.category as Schedule["category"],
    customer: row.customer as string,
    title: row.title as string,
    assignee: (row.assignee as string | null) ?? "",
    assignee_email: (row.assignee_email as string | null) ?? "",
    as_received_at: (row.as_received_at as string | null) ?? undefined,
    scheduled_at: row.scheduled_at as string,
    expected_visit_at: (row.expected_visit_at as string | null) ?? undefined,
    field_action: (row.field_action as string | null) ?? undefined,
    handover_note: (row.handover_note as string | null) ?? undefined,
    status: row.status as ScheduleStatus,
    urgency: row.urgency as Schedule["urgency"],
    gcal_event_id: (row.gcal_event_id as string | null) ?? undefined,
    memo: (row.memo as string | null) ?? undefined,
    created_at: row.created_at as string,
  };
}

/** id로 일정 단건 조회 */
export async function getScheduleById(id: string): Promise<Schedule | null> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("schedules")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(`일정 조회 실패: ${error.message}`);
  }

  return mapRow(data);
}

/** schedules 테이블에 일정 등록 */
export async function createSchedule(
  input: CreateScheduleInput,
): Promise<Schedule> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("schedules")
    .insert({
      category: input.category,
      customer: input.customer,
      title: input.title,
      assignee: input.assignee || null,
      assignee_email: input.assignee_email || null,
      as_received_at: input.as_received_at ?? null,
      scheduled_at: input.scheduled_at,
      expected_visit_at: input.expected_visit_at ?? null,
      field_action: input.field_action ?? null,
      handover_note: input.handover_note ?? null,
      status: input.status ?? "예정",
      urgency: input.urgency ?? null,
      gcal_event_id: input.gcal_event_id ?? null,
      memo: input.memo ?? null,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`일정 저장 실패: ${error.message}`);
  }

  return mapRow(data);
}

/** 기한초과 일정 조회: status=예정 AND scheduled_at < now */
export async function listOverdueSchedules(): Promise<Schedule[]> {
  const supabase = getSupabase();
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("schedules")
    .select("*")
    .eq("status", "예정")
    .lt("scheduled_at", now)
    .order("scheduled_at", { ascending: true });

  if (error) {
    throw new Error(`기한초과 조회 실패: ${error.message}`);
  }

  return (data ?? []).map(mapRow);
}

/** schedules 목록 조회 (오늘 / 이번 주 / 기한초과) */
export async function listSchedules(
  range: ScheduleRange = "week",
): Promise<Schedule[]> {
  if (range === "overdue") {
    return listOverdueSchedules();
  }

  const supabase = getSupabase();
  const { from, to } = getRangeBounds(range);

  const { data, error } = await supabase
    .from("schedules")
    .select("*")
    .gte("scheduled_at", from)
    .lt("scheduled_at", to)
    .order("scheduled_at", { ascending: true });

  if (error) {
    throw new Error(`일정 조회 실패: ${error.message}`);
  }

  return (data ?? []).map(mapRow);
}

/** 기사 작성 팝업 필드 업데이트 */
export async function updateScheduleFieldWorker(
  id: string,
  input: FieldWorkerUpdateInput,
): Promise<Schedule> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("schedules")
    .update({
      expected_visit_at: input.expected_visit_at ?? null,
      field_action: input.field_action ?? null,
      handover_note: input.handover_note ?? null,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(`기사 작성 내용 저장 실패: ${error.message}`);
  }

  return mapRow(data);
}

/** gcal_event_id 업데이트 (캘린더 연동용) */
export async function updateScheduleGcalEventId(
  id: string,
  gcalEventId: string,
): Promise<Schedule> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("schedules")
    .update({ gcal_event_id: gcalEventId })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(`캘린더 ID 저장 실패: ${error.message}`);
  }

  return mapRow(data);
}
