import { createClient } from '@supabase/supabase-js';

// .env 파일의 값을 읽음 (.env.example 참고)
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error('환경변수 누락: .env 파일에 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY를 설정하세요.');
}

export const supabase = createClient(url ?? 'https://placeholder.supabase.co', anonKey ?? 'placeholder', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storage: window.sessionStorage // 탭/앱 닫으면 세션 소멸 → 매번 비밀번호 입력. 새로고침(F5)은 로그인 유지
  }
});

export const CATEGORIES = {
  daily: { label: '일상', color: 'var(--c-daily)' },
  work:  { label: '업무', color: 'var(--c-work)' },
  idea:  { label: '아이디어', color: 'var(--c-idea)' },
  todo:  { label: '할 일', color: 'var(--c-todo)' }
};
