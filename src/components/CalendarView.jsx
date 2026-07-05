import { useEffect, useState } from 'react';
import { CATEGORIES } from '../lib/supabase';
import { monthEntryMap, todayStr } from '../api/entries';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** 월 캘린더. 기록이 있는 날에 카테고리별 컬러 도트 표시 */
export default function CalendarView({ selectedDate, onSelectDate, refreshKey }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-12
  const [map, setMap] = useState({});
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error } = await monthEntryMap(year, month);
      if (error) { setErr('캘린더 데이터를 불러오지 못했습니다.'); return; }
      setErr('');
      setMap(data);
    })();
  }, [year, month, refreshKey]);

  function move(diff) {
    let m = month + diff, y = year;
    if (m < 1) { m = 12; y -= 1; }
    if (m > 12) { m = 1; y += 1; }
    setYear(y); setMonth(m);
  }

  const firstDow = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const cells = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: days }, (_, i) => i + 1)
  ];
  const today = todayStr();

  return (
    <section className="calendar" aria-label="캘린더">
      <div className="cal-head">
        <button className="btn ghost" onClick={() => move(-1)} aria-label="이전 달">‹</button>
        <h2 className="cal-title">{year}년 {month}월</h2>
        <button className="btn ghost" onClick={() => move(1)} aria-label="다음 달">›</button>
      </div>

      <div className="cal-grid cal-week">
        {WEEK.map((w, i) => (
          <div key={w} className={`cal-dow ${i === 0 ? 'sun' : ''} ${i === 6 ? 'sat' : ''}`}>{w}</div>
        ))}
      </div>

      <div className="cal-grid">
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} className="cal-cell empty" />;
          const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const cats = map[dateStr];
          return (
            <button key={dateStr}
              className={`cal-cell ${dateStr === selectedDate ? 'selected' : ''} ${dateStr === today ? 'today' : ''}`}
              onClick={() => onSelectDate(dateStr === selectedDate ? null : dateStr)}>
              <span className="cal-num">{d}</span>
              <span className="cal-dots">
                {cats && [...cats].map((c) => (
                  <i key={c} className="dot" style={{ background: CATEGORIES[c].color }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {err && <p className="form-err">{err}</p>}
      <p className="cal-hint">날짜를 누르면 그날의 기록만 아래에 표시됩니다. 다시 누르면 해제됩니다.</p>
    </section>
  );
}
