# 사전 준비물 발급 가이드 (앱 빌드 전)

> 5개를 순서대로 발급하고, 마지막 `.env.local`에 한 번에 채워넣습니다.
> ⚠️ 모든 키는 `.env.local`에만 저장하고 GitHub에 커밋하지 마세요.

발급할 값 미리보기:
```
GEMINI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
```

---

## 1. Gemini API Key (5분)

1. https://aistudio.google.com/apikey 접속 (구글 계정 로그인)
2. **Create API key** 클릭 → 기존/새 프로젝트 선택
3. 생성된 키 복사 → `GEMINI_API_KEY` 에 저장
4. 무료 티어로 충분 (별도 결제 불필요)

---

## 2. Supabase (10분)

1. https://supabase.com → **Start your project** → GitHub로 로그인
2. **New project** 생성
   - Name: `schedule-keeper`
   - Database Password: 임의 설정(메모해 둘 것)
   - Region: **Northeast Asia (Seoul)** 권장
3. 프로젝트 생성 후 좌측 **Settings → API** 에서:
   - **Project URL** 복사 → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** 키 복사 → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. 좌측 **SQL Editor → New query** 에 상세내역서의 `db-schema.md` SQL 붙여넣고 **Run**
5. (MVP 빠른 진행용) **Table Editor → schedules → RLS** 에서 정책 추가:
   - 가장 빠른 방법: `Authentication > Policies`에서 schedules에 `Enable read/insert for all` 정책 추가
   - ⚠️ 실서비스라면 인증 기반 정책이 필요 — 발표 한계 항목에 명시됨

---

## 3. Google Calendar API + OAuth (20분, 제일 까다로움)

### 3-1. 프로젝트 & API 활성화
1. https://console.cloud.google.com 접속 → 상단 프로젝트 선택 → **새 프로젝트** 생성
2. 좌측 **API 및 서비스 → 라이브러리** → "Google Calendar API" 검색 → **사용 설정**

### 3-2. OAuth 동의 화면
3. **API 및 서비스 → OAuth 동의 화면**
   - User Type: **외부(External)** 선택 → 만들기
   - 앱 이름/이메일 등 필수값 입력 후 저장
   - **범위(Scopes)** 단계에서 `.../auth/calendar.events` 추가
   - **테스트 사용자(Test users)** 에 **본인 구글 이메일 추가** (필수!)

### 3-3. OAuth 클라이언트 ID
4. **API 및 서비스 → 사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID**
   - 애플리케이션 유형: **웹 애플리케이션**
   - 승인된 리디렉션 URI에 추가: `https://developers.google.com/oauthplayground`
   - 만들기 → **클라이언트 ID** → `GOOGLE_CLIENT_ID`, **클라이언트 보안 비밀** → `GOOGLE_CLIENT_SECRET`

### 3-4. Refresh Token 발급 (OAuth Playground)
5. https://developers.google.com/oauthplayground 접속
6. 우측 상단 ⚙️(설정) → **Use your own OAuth credentials** 체크 → 위 Client ID/Secret 입력
7. 좌측 목록에서 **Calendar API v3** → `https://www.googleapis.com/auth/calendar.events` 선택
8. **Authorize APIs** → 본인 계정 로그인·동의 (테스트 사용자라 "확인되지 않은 앱" 경고 나오면 고급→계속)
9. **Exchange authorization code for tokens** → 나오는 **Refresh token** 복사 → `GOOGLE_REFRESH_TOKEN`

> 💡 Refresh token은 한 번만 받아 `.env`에 넣으면 계속 재사용됩니다.

---

## 4. GitHub 저장소 (5분)

1. https://github.com → **New repository**
   - 이름: `schedule-keeper` (Public/Private 무관)
   - README 등 체크 안 해도 됨(앱 생성 후 push)
2. 저장소 URL 메모 → **요약문·발표자료 표지의 GitHub 주소**로 사용

---

## 5. Vercel (5분, 배포 단계에서 사용)

1. https://vercel.com → **GitHub로 로그인**
2. 앱 코드를 GitHub에 push한 뒤 **Add New → Project → Import** (4단계 저장소 선택)
3. **Environment Variables** 에 위 `.env.local`의 모든 값 등록 (중요!)
4. Deploy → 발급된 `https://....vercel.app` → **서비스 URL**

---

## 완료 체크리스트

- [ ] `GEMINI_API_KEY` 확보
- [ ] `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` 확보 + schedules 테이블 생성
- [ ] `GOOGLE_CLIENT_ID` / `SECRET` / `REFRESH_TOKEN` 확보 + Calendar API 사용 설정
- [ ] GitHub 저장소 생성
- [ ] Vercel 계정 로그인

→ 5개 다 되면 상세내역서 **STEP 0**(create-next-app)부터 시작!
