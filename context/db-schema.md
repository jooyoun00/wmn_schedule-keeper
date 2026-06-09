# DB 스키마 — Supabase SQL Editor에 실행

## 신규 프로젝트 (테이블 없을 때)

```sql
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('AS','유지보수','정기점검','장비')),
  customer text not null,
  title text not null,
  assignee text,
  assignee_email text,
  as_received_at timestamptz,
  scheduled_at timestamptz not null,
  expected_visit_at timestamptz,
  field_action text,
  handover_note text,
  status text not null default '예정' check (status in ('예정','완료')),
  urgency text check (urgency in ('긴급','일반')),
  gcal_event_id text,
  memo text,
  created_at timestamptz not null default now()
);
create index if not exists idx_schedules_scheduled_at on public.schedules (scheduled_at);
```

## 기존 테이블에 컬럼 추가 (이미 schedules가 있을 때)

```sql
alter table public.schedules add column if not exists as_received_at timestamptz;
alter table public.schedules add column if not exists expected_visit_at timestamptz;
alter table public.schedules add column if not exists field_action text;
alter table public.schedules add column if not exists handover_note text;
```

## RLS 정책 (MVP 빠른 진행용)

```sql
alter table public.schedules enable row level security;

create policy "Allow public read" on public.schedules for select using (true);
create policy "Allow public insert" on public.schedules for insert with check (true);
create policy "Allow public update" on public.schedules for update using (true);
```

> 실서비스라면 인증 기반 정책이 필요 — 발표 한계 항목에 명시.
