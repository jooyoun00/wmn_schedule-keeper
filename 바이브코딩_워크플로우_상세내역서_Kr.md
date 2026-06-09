# 바이브코딩 워크플로우 & 상세내역서

> **목적**: 이 문서 하나로 VS Code / Cursor에서 바로 개발을 시작할 수 있게 함.
> **구성**: ① 준비물 → ② 폴더·컨텍스트 파일 → ③ 단계별 워크플로우(붙여넣을 프롬프트 포함) → ④ 검증·배포 → ⑤ 데모 시나리오
> **개발 도구**: Cursor 권장(이 문서의 프롬프트를 Composer/Chat에 그대로 투입)

---

## ① 사전 준비물 (시작 전 30분)

| 항목 | 발급처 | 메모 |
|------|--------|------|
| Google Gemini API Key | aistudio.google.com/apikey | Google AI Studio에서 발급, `.env`에만 저장 |
| Supabase 프로젝트 + URL/anon key | supabase.com | 무료 프로젝트 생성 |
| Google Cloud 프로젝트 + OAuth 클라이언트 | console.cloud.google.com | Calendar API 사용 설정, 동의 범위 `calendar.events` |
| GitHub 저장소 | github.com | Vercel 연동용 |
| Vercel 계정 | vercel.com | GitHub 연동 자동 배포 |
| Node.js 20+ / Cursor 설치 | — | — |

> ⚠️ **모든 키는 `.env.local`에만**. 코드·문서·커밋에 절대 노출 금지. `.gitignore`에 `.env*` 포함.

---

## ② 폴더 구조 & 컨텍스트 파일

먼저 프로젝트 루트에 `/context` 폴더를 만들고 아래 6개 파일을 넣는다. (Cursor가 작업 시 참조하는 "컨텍스트 엔지니어링" 산출물 = 발표 슬라이드 8의 근거)

```
schedule-keeper/
├── .cursorrules                ← 코딩 규칙(상시 적용)
├── .env.local                  ← API 키 (git 제외)
├── context/
│   ├── PRD.md                  ← PRD 문서 복사본
│   ├── requirements.md         ← 기능 요구사항·수용기준
│   ├── db-schema.md            ← DB 스키마
│   ├── gemini-parse-prompt.md  ← 파싱 프롬프트 명세
│   └── google-calendar.md      ← 캘린더 연동 사양
├── app/                        ← Next.js App Router
│   ├── page.tsx                ← 대시보드
│   ├── api/parse/route.ts      ← Claude 파싱
│   ├── api/schedules/route.ts  ← CRUD
│   └── api/calendar/route.ts   ← 캘린더 연동
└── lib/
    ├── supabase.ts
    ├── gemini.ts
    └── google.ts
```

### 📄 `.cursorrules` (그대로 복사)

```
# 프로젝트 코딩 규칙
- 언어: 모든 주석·로그·사용자 메시지는 한국어로 작성한다.
- 스택: Next.js(App Router) + TypeScript + Tailwind CSS + Supabase + @google/generative-ai(Gemini) + googleapis.
- 보안: API Key는 반드시 process.env에서 읽고, 클라이언트 코드에 노출하지 않는다.
- API 호출은 서버(route handler)에서만 수행한다.
- 데이터 검증: 외부 입력(자연어, API 응답)은 항상 검증 후 사용한다.
- 단순성 우선: 1일 MVP이므로 과한 추상화·불필요한 라이브러리 추가 금지.
- 에러 처리: try/catch로 감싸고 사용자에게 한국어 안내 메시지를 반환한다.
- 커밋 전 점검: 빌드 통과(npm run build), 키 노출 여부 확인.
```

### 📄 `context/requirements.md` (그대로 복사)

```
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
```

### 📄 `context/db-schema.md` (그대로 복사 — Supabase SQL Editor에 실행)

```sql
create table schedules (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('AS','유지보수','정기점검','장비')),
  customer text not null,
  title text not null,
  assignee text,
  assignee_email text,
  as_received_at timestamptz,          -- AS접수일시 (파싱결과 팝업에서 입력/보정)
  scheduled_at timestamptz not null,
  expected_visit_at timestamptz,       -- 예상방문일정 (기사 작성 팝업)
  field_action text,                   -- 현장조치내역 (기사 작성 팝업)
  handover_note text,                  -- 이관내역 (기사 작성 팝업)
  status text not null default '예정' check (status in ('예정','완료')),
  urgency text check (urgency in ('긴급','일반')),
  gcal_event_id text,
  memo text,
  created_at timestamptz not null default now()
);
create index idx_schedules_scheduled_at on schedules (scheduled_at);

-- 이미 테이블이 있다면 아래로 컬럼만 추가 (재실행 안전)
-- alter table schedules add column if not exists as_received_at timestamptz;
-- alter table schedules add column if not exists expected_visit_at timestamptz;
-- alter table schedules add column if not exists field_action text;
-- alter table schedules add column if not exists handover_note text;
```

### 📄 `context/gemini-parse-prompt.md` (파싱 API의 핵심 명세)

```
# 역할
너는 한국어 일정 문장을 구조화 JSON으로 변환하는 파서다.

# 입력
- 기준일(오늘): {today}  ← 상대날짜 해석 기준
- 사용자 문장: {text}

# 출력 (반드시 이 JSON만, 설명 금지)
{
  "category": "AS | 유지보수 | 정기점검 | 장비",
  "customer": "고객사명",
  "title": "핵심 작업 내용",
  "assignee": "담당자명 또는 null",
  "assignee_email": "이메일 또는 null",
  "as_received_at": "AS접수일시 ISO8601 또는 null",
  "scheduled_at": "ISO8601 (예 2026-06-09T14:00:00+09:00)",
  "confidence": 0.0~1.0
}

# 제약
- category 는 4종 중 하나로만. 애매하면 가장 가까운 값 + confidence 낮춤.
- "내일/모레/다음 주 화요일" 등은 기준일로 절대시각 환산. 시간 없으면 09:00.
- 한국 시간(+09:00) 기준.
- 필수값(customer, scheduled_at) 추출 불가 시 해당 값 null.
- as_received_at: 문장에 접수 시각이 있으면 추출, 없으면 null(사용자가 팝업에서 입력).
  category 가 AS 가 아니면 보통 null.

# 예시
입력: "오늘 10시 접수된 ABC전자 AS, 내일 오후 2시 방문 예정, 담당 김철수(kim@x.com)"
출력: {"category":"AS","customer":"ABC전자","title":"AS","assignee":"김철수","assignee_email":"kim@x.com","as_received_at":"2026-06-08T10:00:00+09:00","scheduled_at":"2026-06-09T14:00:00+09:00","confidence":0.92}
```

### 📄 `context/google-calendar.md`

```
# Google Calendar 연동 사양 (팀 공용 캘린더)
- 인증: OAuth 2.0, scope = https://www.googleapis.com/auth/calendar.events
- 대상 캘린더: 개인 primary 가 아니라 **팀 공용 캘린더**를 사용한다.
  - 환경변수 GOOGLE_CALENDAR_ID 에 공용 캘린더 ID 저장
  - events.insert / patch 호출 시 calendarId: process.env.GOOGLE_CALENDAR_ID
- 이벤트 생성: events.insert
  - summary: "[{category}] {customer} - {title}"
  - start/end: scheduled_at 기준 1시간 (기사 팝업의 expected_visit_at 저장 시 patch 로 시간 갱신 가능)
  - attendees: [{ email: assignee_email }]
  - reminders: { useDefault:false, overrides:[{method:'email',minutes:30},{method:'popup',minutes:30}] }
  - sendUpdates: 'all'  ← 초대 메일 강제 발송
- 응답의 event.id 를 schedules.gcal_event_id 에 저장
- 토큰 만료 시 refresh_token 으로 갱신

# 팀 공용 캘린더 준비 (1회 설정)
1. Google Calendar 웹 → 좌측 "다른 캘린더 +" → "새 캘린더 만들기"
   - 이름: "월드멀티넷 경영지원팀 일정"
2. 만든 캘린더 → 설정 → "특정 사용자와 공유"에 팀원 이메일 추가(보기/변경 권한)
   - 일정을 만드는 OAuth 계정에는 "변경 및 공유 관리" 권한 부여
3. 같은 설정 화면의 "캘린더 통합 → 캘린더 ID"(xxxx@group.calendar.google.com) 복사 → GOOGLE_CALENDAR_ID
4. 팀원은 이 캘린더를 구독하면 모든 일정이 한 곳에서 공유됨
```

---

## ③ 단계별 워크플로우 (Cursor에 순서대로 투입)

> 각 단계 시작 전 Cursor Chat에서 `@context` 폴더를 첨부하면 정확도가 올라간다.

### STEP 0 — 프로젝트 생성 (터미널)
```bash
npx create-next-app@latest schedule-keeper --typescript --tailwind --app --eslint
cd schedule-keeper
npm install @supabase/supabase-js @google/generative-ai googleapis
```

### STEP 1 — 컨텍스트 세팅
`/context` 폴더와 `.cursorrules`를 위 ②대로 생성하고 `.env.local` 작성:
```
GEMINI_API_KEY=...
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REFRESH_TOKEN=...
GOOGLE_CALENDAR_ID=...   # 팀 공용 캘린더 ID (xxxx@group.calendar.google.com)
```

### STEP 2 — DB 세팅
Supabase SQL Editor에 `db-schema.md`의 SQL 실행 → `lib/supabase.ts` 클라이언트 생성.

**Cursor 프롬프트:**
> `@context/db-schema.md` 를 참고해 `lib/supabase.ts` 에 Supabase 클라이언트를 만들고, schedules 테이블에 대한 createSchedule / listSchedules(범위: today|week) 헬퍼를 작성해줘. 한국어 주석 포함.

### STEP 3 — 자연어 파싱 API
**Cursor 프롬프트:**
> `@context/gemini-parse-prompt.md` 명세대로 `app/api/parse/route.ts` 를 만들어줘. POST로 받은 text와 오늘 날짜를 프롬프트에 넣어 Google Generative AI SDK(@google/generative-ai, 모델 gemini-2.0-flash)로 호출하고, responseMimeType을 "application/json"으로 설정해 JSON만 파싱해 반환해. JSON 파싱 실패·필수값 누락 시 한국어 에러를 반환하고, confidence가 낮으면 그 사실을 응답에 포함해.

### STEP 4 — 일정목록 + 파싱결과 팝업 + 기사 작성 팝업 UI
**Cursor 프롬프트:**
> `@context/requirements.md` F1·F2를 구현해줘. `app/page.tsx` 화면 제목을 "일정목록"으로 하고, 상단에 "새 일정 등록" 버튼을 둬.
> (1) "새 일정 등록" 클릭 시 자연어 입력창 → /api/parse 호출 → **파싱결과 확인 모달**: 모든 값을 수정 가능하게 노출하고 `AS접수일시(as_received_at)`는 datetime 입력 필드로 둬. 확인 시 저장.
> (2) 오늘/주간 탭으로 일정을 나열, category별 색상 배지, status='예정'이고 scheduled_at이 과거인 건은 상단 "⚠ 기한초과 N건" 경고와 빨강 강조.
> (3) 목록의 각 건 클릭 시 **기사 작성 팝업**: `예상방문일정(expected_visit_at, datetime)`, `현장조치내역(field_action, textarea)`, `이관내역(handover_note, textarea)` 입력·저장(PATCH /api/schedules). Tailwind로 깔끔하게.

### STEP 5 — 팀 공용 Google Calendar 연동
**Cursor 프롬프트:**
> `@context/google-calendar.md` 사양대로 `lib/google.ts` 와 `app/api/calendar/route.ts` 를 만들어줘. calendarId 는 process.env.GOOGLE_CALENDAR_ID(팀 공용 캘린더)를 사용해. 일정 저장 성공 후 이벤트를 생성하고 assignee_email을 attendee로 초대, 30분 전 리마인더, sendUpdates='all'. 반환된 event.id를 schedules.gcal_event_id에 업데이트하고, 기사 팝업에서 expected_visit_at 저장 시 events.patch 로 이벤트 시간도 갱신해.

> 💡 OAuth refresh_token 발급이 막히면: Google OAuth Playground에서 `calendar.events` 범위로 refresh_token을 한 번 발급받아 `.env.local`에 넣는 방식이 가장 빠르다.

### STEP 6 — 통합 & 로컬 테스트
**Cursor 프롬프트:**
> 입력 → /api/parse → 확인 → /api/schedules 저장 → /api/calendar 이벤트 생성 → 목록 새로고침까지 한 흐름으로 연결해줘. 각 단계 실패 시 한국어 토스트로 안내.

---

## ④ 검증 & 배포

### 검증 체크 (수용기준 기반)
- [ ] "내일 14시 ABC전자 정기점검, 담당 김철수(kim@x.com)" → 정기점검 분류 + 내일 14시
- [ ] 필수값 빠진 입력 → 보정 요청 동작
- [ ] 과거 예정 건 → 기한초과 경고 노출
- [ ] 저장 시 구글 캘린더 이벤트 생성 + 초대 메일 수신
- [ ] `npm run build` 통과, `.env`가 커밋에 없음

### 배포 (Vercel)
```bash
git init && git add . && git commit -m "init"
# GitHub 저장소 push 후 Vercel에서 Import
```
- Vercel 프로젝트 설정 → Environment Variables에 `.env.local` 값 등록
- 배포 완료 후 발급된 `https://...vercel.app` 을 **서비스 URL**로 발표자료·요약문에 기재

---

## ⑤ 데모 시나리오 (발표용, 1분 이내)

| 순서 | 행동 | 보여줄 화면 |
|------|------|------------|
| 1 | 자연어 입력 `내일 오후 2시 ABC전자 정기점검, 담당 김철수` | 입력창 |
| 2 | "등록" 클릭 → 파싱 결과 확인 | 파싱 모달(구분/고객사/일시) |
| 3 | 저장 | 대시보드에 신규 일정 표시 |
| 4 | 구글 캘린더 전환 | 생성된 이벤트 + 담당자 초대 메일 |
| 5 | 과거 일정 예시 | "⚠ 기한초과" 경고 배지 |

> 🎥 위 흐름을 화면녹화(1분 이내)로 백업 → 실시간 데모 실패 대비.

---

## ⑥ 막혔을 때 (트러블슈팅)

| 증상 | 대응 |
|------|------|
| Gemini가 JSON 외 설명을 붙임 | `responseMimeType:"application/json"` 설정 + 프롬프트에 "JSON만 출력" 강조 |
| 상대날짜 오해석 | 기준일(today)을 프롬프트에 명시적으로 주입 |
| 캘린더 초대 메일 미발송 | `sendUpdates:'all'` 확인, OAuth 범위 `calendar.events` 확인 |
| Vercel 빌드 실패 | 환경변수 누락 확인, 서버 전용 키를 클라이언트에서 import 안 했는지 확인 |
| Supabase 권한 오류 | RLS 정책 확인(MVP는 anon insert/select 허용 정책 추가) |
