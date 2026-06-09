# Google Calendar 연동 사양 (팀 공용 캘린더)

- 인증: OAuth 2.0, scope = https://www.googleapis.com/auth/calendar.events
- 대상 캘린더: 개인 primary 가 아니라 **팀 공용 캘린더**를 사용한다.
  - 환경변수 `GOOGLE_CALENDAR_ID` 에 공용 캘린더 ID 저장
  - events.insert / patch 호출 시 `calendarId: process.env.GOOGLE_CALENDAR_ID`
- 이벤트 생성: events.insert
  - summary: "[{category}] {customer} - {title}"
  - start/end: scheduled_at 기준 1시간 (기사 팝업의 expected_visit_at 저장 시 patch 로 시간 갱신 가능)
  - attendees: [{ email: assignee_email }] (유효한 이메일만)
  - reminders: { useDefault:false, overrides:[{method:'email',minutes:30},{method:'popup',minutes:30}] }
  - sendUpdates: 'all'  ← 초대 메일 강제 발송
- 응답의 event.id 를 schedules.gcal_event_id 에 저장
- 토큰 만료 시 refresh_token 으로 갱신

## 팀 공용 캘린더 준비 (1회 설정)

1. Google Calendar 웹 → 좌측 "다른 캘린더 +" → "새 캘린더 만들기"
   - 이름: `월드멀티넷 경영지원팀 일정`
2. 만든 캘린더 → 설정 → "특정 사용자와 공유"에 팀원 이메일 추가(보기/변경 권한)
   - 일정을 만드는 OAuth 계정에는 **변경 및 공유 관리** 권한 부여
3. 같은 설정 화면의 "캘린더 통합 → 캘린더 ID" (`xxxx@group.calendar.google.com`) 복사 → `.env.local`의 `GOOGLE_CALENDAR_ID`
4. 팀원은 이 캘린더를 구독하면 모든 일정이 한 곳에서 공유됨
