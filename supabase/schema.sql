-- ============================================================
-- 기록소 DB 스키마 (Supabase SQL Editor에 그대로 붙여넣어 실행)
-- ============================================================

-- 1. 기록 테이블 -------------------------------------------------
create table if not exists public.entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  category    text not null check (category in ('daily', 'work', 'idea', 'todo')),
  title       text not null default '',
  content     text not null default '',
  tags        text[] not null default '{}',
  entry_date  date not null default (now() at time zone 'Asia/Seoul')::date,
  is_done     boolean not null default false,   -- todo 전용 (완료 체크)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- 2. 검색/조회 성능 인덱스 ----------------------------------------
create index if not exists idx_entries_user_date
  on public.entries (user_id, entry_date desc);

create index if not exists idx_entries_user_category
  on public.entries (user_id, category, entry_date desc);

create index if not exists idx_entries_tags
  on public.entries using gin (tags);

-- 한국어 키워드 부분일치 검색 가속 (pg_trgm)
create extension if not exists pg_trgm;
create index if not exists idx_entries_content_trgm
  on public.entries using gin (content gin_trgm_ops);
create index if not exists idx_entries_title_trgm
  on public.entries using gin (title gin_trgm_ops);

-- 3. updated_at 자동 갱신 트리거 ----------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_entries_updated on public.entries;
create trigger trg_entries_updated
  before update on public.entries
  for each row execute function public.set_updated_at();

-- 4. RLS (본인 데이터만 접근 가능) --------------------------------
alter table public.entries enable row level security;

drop policy if exists "own rows select" on public.entries;
create policy "own rows select" on public.entries
  for select using (auth.uid() = user_id);

drop policy if exists "own rows insert" on public.entries;
create policy "own rows insert" on public.entries
  for insert with check (auth.uid() = user_id);

drop policy if exists "own rows update" on public.entries;
create policy "own rows update" on public.entries
  for update using (auth.uid() = user_id);

drop policy if exists "own rows delete" on public.entries;
create policy "own rows delete" on public.entries
  for delete using (auth.uid() = user_id);

-- 5. Realtime 동기화 활성화 (기기 간 실시간 반영) ------------------
alter publication supabase_realtime add table public.entries;

-- ============================================================
-- [v1.1 마이그레이션] 할 일 시각 컬럼 추가
-- 기존 DB에는 아래 한 줄만 SQL Editor에서 실행하면 됨
-- ============================================================
alter table public.entries add column if not exists due_time time;
