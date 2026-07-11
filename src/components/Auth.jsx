import { useState } from 'react';
import { supabase } from '../lib/supabase';

/** 이메일 + 비밀번호 로그인. 계정 하나로 PC/모바일 모두 로그인하면 자동 동기화됨 */
const LAST_EMAIL_KEY = 'chronos_last_email'; // ID(이메일)만 localStorage에 기억 — 비밀번호는 저장하지 않음

export default function Auth() {
  const [email, setEmail] = useState(() => localStorage.getItem(LAST_EMAIL_KEY) || '');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email || !password) { setMsg('이메일과 비밀번호를 입력하세요.'); return; }
    setBusy(true);
    setMsg('');
    const fn = mode === 'login'
      ? supabase.auth.signInWithPassword({ email, password })
      : supabase.auth.signUp({ email, password });
    const { error } = await fn;
    setBusy(false);
    if (error) {
      setMsg(error.message === 'Invalid login credentials'
        ? '이메일 또는 비밀번호가 올바르지 않습니다.'
        : error.message);
    } else if (mode === 'login') {
      localStorage.setItem(LAST_EMAIL_KEY, email); // 로그인 성공 시 ID 기억
    } else if (mode === 'signup') {
      setMsg('가입 완료. 확인 메일이 발송된 경우 메일 인증 후 로그인하세요.');
      setMode('login');
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1 className="wordmark">Chronos Navigator</h1>
        <p className="auth-sub">일상 · 업무 · 아이디어 · 할 일을 한 곳에</p>

        <label className="field">
          <span>이메일</span>
          <input type="email" value={email} autoComplete="email"
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </label>
        <label className="field">
          <span>비밀번호</span>
          <input type="password" value={password} autoFocus={!!email}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </label>

        {msg && <p className="auth-msg">{msg}</p>}

        <button className="btn primary wide" onClick={submit} disabled={busy}>
          {busy ? '처리 중…' : mode === 'login' ? '로그인' : '계정 만들기'}
        </button>
        <button className="btn ghost wide" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(''); }}>
          {mode === 'login' ? '처음이신가요? 계정 만들기' : '이미 계정이 있어요. 로그인'}
        </button>
      </div>
    </div>
  );
}
