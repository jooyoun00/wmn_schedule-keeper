import { google } from "googleapis";

export interface CreateCalendarEventInput {
  category: string;
  customer: string;
  title: string;
  assignee_email?: string;
  scheduled_at: string;
}

export interface CreateCalendarEventResult {
  eventId: string;
  inviteSent: boolean;
  warning?: string;
}

/** 간단한 이메일 형식 검증 */
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** 팀 공용 캘린더 ID (primary 아님) */
export function getTeamCalendarId(): string {
  const calendarId = process.env.GOOGLE_CALENDAR_ID?.trim();

  if (!calendarId) {
    throw new Error(
      "GOOGLE_CALENDAR_ID가 설정되지 않았습니다. 팀 공용 캘린더 ID를 .env.local에 추가하세요.",
    );
  }

  return calendarId;
}

/** OAuth 2.0 클라이언트 (refresh_token으로 자동 갱신) */
function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Google OAuth 환경변수가 설정되지 않았습니다. GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN을 확인하세요.",
    );
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret);
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  return oauth2Client;
}

/** Google Calendar API 클라이언트 */
export function getGoogleCalendarClient() {
  return google.calendar({ version: "v3", auth: getOAuth2Client() });
}

function buildEventTimes(scheduledAt: string) {
  const start = new Date(scheduledAt);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return { start, end };
}

/**
 * 팀 공용 캘린더에 이벤트 생성 (context/google-calendar.md 사양)
 */
export async function createCalendarEvent(
  input: CreateCalendarEventInput,
): Promise<CreateCalendarEventResult> {
  const calendar = getGoogleCalendarClient();
  const calendarId = getTeamCalendarId();
  const { start, end } = buildEventTimes(input.scheduled_at);

  const rawEmail = input.assignee_email?.trim() ?? "";
  const validEmail =
    rawEmail && isValidEmail(rawEmail) ? rawEmail : null;
  const attendees = validEmail ? [{ email: validEmail }] : [];

  let warning: string | undefined;
  if (rawEmail && !validEmail) {
    warning = `담당자 이메일 형식이 올바르지 않아 초대 메일 없이 팀 공용 캘린더에만 등록했습니다. (입력값: ${rawEmail})`;
  }

  try {
    const response = await calendar.events.insert({
      calendarId,
      sendUpdates: validEmail ? "all" : "none",
      requestBody: {
        summary: `[${input.category}] ${input.customer} - ${input.title}`,
        start: {
          dateTime: start.toISOString(),
          timeZone: "Asia/Seoul",
        },
        end: {
          dateTime: end.toISOString(),
          timeZone: "Asia/Seoul",
        },
        attendees,
        reminders: {
          useDefault: false,
          overrides: [
            { method: "email", minutes: 30 },
            { method: "popup", minutes: 30 },
          ],
        },
      },
    });

    if (!response.data.id) {
      throw new Error("캘린더 이벤트 ID를 받지 못했습니다.");
    }

    return {
      eventId: response.data.id,
      inviteSent: Boolean(validEmail),
      warning,
    };
  } catch (error) {
    throw mapCalendarError(error);
  }
}

/** 예상방문일정 저장 시 캘린더 이벤트 시간 갱신 */
export async function updateCalendarEventTime(
  eventId: string,
  scheduledAt: string,
): Promise<void> {
  const calendar = getGoogleCalendarClient();
  const calendarId = getTeamCalendarId();
  const { start, end } = buildEventTimes(scheduledAt);

  try {
    await calendar.events.patch({
      calendarId,
      eventId,
      sendUpdates: "all",
      requestBody: {
        start: {
          dateTime: start.toISOString(),
          timeZone: "Asia/Seoul",
        },
        end: {
          dateTime: end.toISOString(),
          timeZone: "Asia/Seoul",
        },
      },
    });
  } catch (error) {
    throw mapCalendarError(error);
  }
}

function mapCalendarError(error: unknown): Error {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("Invalid attendee email")) {
    return new Error(
      "담당자 이메일 형식이 올바르지 않습니다. 예: kim@worldmn.co.kr",
    );
  }
  if (message.includes("invalid_grant")) {
    return new Error(
      "Google Refresh Token이 만료되었거나 유효하지 않습니다. OAuth Playground에서 새 토큰을 발급하세요.",
    );
  }
  if (message.includes("insufficient") || message.includes("Forbidden")) {
    return new Error(
      "팀 공용 캘린더 권한이 부족합니다. OAuth 계정에 '변경 및 공유 관리' 권한이 있는지 확인하세요.",
    );
  }
  if (message.includes("Not Found")) {
    return new Error(
      "팀 공용 캘린더를 찾을 수 없습니다. GOOGLE_CALENDAR_ID가 올바른지 확인하세요.",
    );
  }

  return new Error(`캘린더 이벤트 처리 실패: ${message}`);
}
