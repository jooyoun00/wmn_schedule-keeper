# 기능 요구사항 & 수용 기준

## F1. 자연어 일정 등록
- 입력: 자연어 한 줄 (예: "내일 14시 ABC전자 정기점검, 담당 김철수(kim@x.com)")
- 처리: /api/parse 가 Gemini를 호출해 아래 JSON으로 파싱
  { category, customer, title, assignee, assignee_email, as_received_at, scheduled_at }
- category 는 [AS, 유지보수, 정기점검, 장비] 중 하나로 분류
- 파싱결과 확인 팝업: 모든 값을 수정 가능하게 노출. 특히 `AS접수일시(as_received_at)`는
  datetime 입력 필드로 두어 사용자가 입력/보정한다(AS 외 구분은 비워둘 수 있음).
- 수용기준: 4종 분류 정확, 상대날짜("내일/다음주") 해석, 필수값 누락 시 보정 요청, AS접수일시 보정 가능

## F2. 일정목록 + 기사 작성 팝업 + 누락 탐지
- 메인 화면 명칭은 "일정목록"(기존 "등록"에서 변경). 상단에 "새 일정 등록" 버튼.
- 오늘/주간 탭으로 일정을 나열, category별 색상 구분.
- 목록의 각 건 클릭 → "기사 작성 팝업" 오픈. 다음 필드를 입력/수정·저장:
  - 예상방문일정(expected_visit_at): datetime
  - 현장조치내역(field_action): textarea
  - 이관내역(handover_note): textarea
- 저장 시 PATCH /api/schedules 로 해당 행 업데이트.
- 누락: status='예정' AND scheduled_at < now() → 상단 경고 배지 + 행 강조.
- 수용기준: 목록 표시·날짜 필터 정상, 기사 팝업 3개 필드 저장됨, 기한초과 건이 분명히 드러남

## F3. 팀 공용 Google Calendar 연동
- 저장 성공 시 **팀 공용 캘린더(GOOGLE_CALENDAR_ID)** 에 이벤트 생성(calendarId='primary' 아님).
- assignee_email 을 attendee 로 초대, 30분 전 popup/email 리마인더, sendUpdates=all.
- 저장된 gcal_event_id 를 schedules 행에 기록. 기사 팝업에서 예상방문일정 저장 시 이벤트 시간도 갱신(선택).
- 수용기준: 팀 공용 캘린더에 이벤트 생성됨, 팀원이 캘린더에서 공유 확인, 담당자에게 초대 메일 발송됨

## 공통
- 모든 사용자 메시지 한국어
- 실패 시 사용자에게 원인 안내
