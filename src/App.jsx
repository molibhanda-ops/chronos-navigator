import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from './lib/supabase';
import { searchEntries, subscribeEntries } from './api/entries';
import Auth from './components/Auth';
import EntryForm from './components/EntryForm';
import EntryCard from './components/EntryCard';
import CalendarView from './components/CalendarView';
import UpcomingTodos from './components/UpcomingTodos';
import SearchPanel from './components/SearchPanel';

const EMPTY_FILTERS = { keyword: '', category: '', from: '', to: '', tag: '' };
const PAGE = 50;

export default function App() {
  const [session, setSession] = useState(undefined); // undefined=확인중, null=미로그인
  const [tab, setTab] = useState('write');           // 모바일 탭: write | calendar | search
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedDate, setSelectedDate] = useState(null);
  const [entries, setEntries] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [editing, setEditing] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);   // 캘린더 도트 갱신용

  /* ----- 인증 세션 ----- */
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  /* ----- 목록 로드 ----- */
  const load = useCallback(async (append = false, offset = 0) => {
    setLoading(true);
    setLoadErr('');
    const { data, error } = await searchEntries({
      keyword: filters.keyword,
      category: filters.category || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      tag: filters.tag || undefined,
      date: selectedDate || undefined,
      limit: PAGE,
      offset
    });
    setLoading(false);
    if (error) { setLoadErr('기록을 불러오지 못했습니다. 네트워크를 확인하세요.'); return; }
    setHasMore(data.length === PAGE);
    setEntries((prev) => (append ? [...prev, ...data] : data));
  }, [filters, selectedDate]);

  // 필터 변경 시 300ms 디바운스 후 재조회
  useEffect(() => {
    if (!session) return;
    const t = setTimeout(() => load(false, 0), 300);
    return () => clearTimeout(t);
  }, [session, load]);

  /* ----- 실시간 동기화: 다른 기기의 변경을 즉시 반영 ----- */
  useEffect(() => {
    if (!session) return;
    const unsub = subscribeEntries(() => {
      load(false, 0);
      setRefreshKey((k) => k + 1);
    });
    return unsub;
  }, [session, load]);

  const afterMutate = () => {
    setEditing(null);
    load(false, 0);
    setRefreshKey((k) => k + 1);
  };

  const listTitle = useMemo(() => {
    if (selectedDate) return `${selectedDate} 기록`;
    if (filters.keyword || filters.tag || filters.category || filters.from || filters.to) return '검색 결과';
    return '최근 기록';
  }, [selectedDate, filters]);

  if (session === undefined) return <div className="boot">불러오는 중…</div>;
  if (!session) return <Auth />;

  return (
    <div className="app">
      {/* ===== 헤더 ===== */}
      <header className="topbar">
        <h1 className="wordmark small">Chronos Navigator</h1>
        <span className="topbar-user">{session.user.email}</span>
        <button className="link" onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </header>

      <div className="layout">
        {/* ===== 좌측(데스크톱) / 탭(모바일): 캘린더 + 검색 ===== */}
        <aside className={`side ${tab === 'calendar' ? 'show-m' : ''}`}>
          <CalendarView selectedDate={selectedDate} refreshKey={refreshKey}
            onSelectDate={(d) => { setSelectedDate(d); if (d) setTab('search'); }} />
          <UpcomingTodos refreshKey={refreshKey} onChanged={afterMutate} />
        </aside>

        {/* ===== 중앙: 작성 + 목록 ===== */}
        <main className="center">
          <div className={`pane ${tab === 'write' ? 'show-m' : ''}`}>
            <EntryForm editing={editing} onSaved={afterMutate} onCancel={() => setEditing(null)} />
          </div>

          <div className={`pane ${tab === 'search' ? 'show-m' : ''}`}>
            <SearchPanel filters={filters} setFilters={setFilters}
              onClear={() => { setFilters(EMPTY_FILTERS); setSelectedDate(null); }} />

            <div className="list-head">
              <h2>{listTitle}</h2>
              {selectedDate && (
                <button className="link" onClick={() => setSelectedDate(null)}>날짜 해제</button>
              )}
            </div>

            {loadErr && <p className="form-err">{loadErr}</p>}
            {loading && entries.length === 0 && <p className="empty">불러오는 중…</p>}
            {!loading && entries.length === 0 && !loadErr && (
              <p className="empty">기록이 없습니다. 첫 기록을 남겨보세요.</p>
            )}

            <div className="cards">
              {entries.map((e) => (
                <EntryCard key={e.id} entry={e}
                  onEdit={(en) => { setEditing(en); setTab('write'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  onChanged={afterMutate}
                  onTagClick={(t) => { setFilters((f) => ({ ...f, tag: t })); setTab('search'); }} />
              ))}
            </div>

            {hasMore && (
              <button className="btn ghost wide" disabled={loading}
                onClick={() => load(true, entries.length)}>
                {loading ? '불러오는 중…' : '더 보기'}
              </button>
            )}
          </div>
        </main>
      </div>

      {/* ===== 모바일 하단 탭 ===== */}
      <nav className="tabbar" aria-label="주요 화면">
        <button className={tab === 'write' ? 'on' : ''} onClick={() => setTab('write')}>기록</button>
        <button className={tab === 'calendar' ? 'on' : ''} onClick={() => setTab('calendar')}>캘린더</button>
        <button className={tab === 'search' ? 'on' : ''} onClick={() => setTab('search')}>검색</button>
      </nav>
    </div>
  );
}
