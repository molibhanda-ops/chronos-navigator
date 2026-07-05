-- 기존 Supabase 프로젝트에 이 한 줄만 실행 (SQL Editor)
alter table public.entries add column if not exists due_time time;
