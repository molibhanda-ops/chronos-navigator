import { useEffect, useState } from 'react';
import { upcomingTodos, toggleDone, todayStr } from '../api/entries';

/** 캘린더 아래: 지금 이후 해야 할 일을 날짜·시각 순으로 표시 */
export default function UpcomingTodos({ refreshKey, onChanged }) {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');

  useEffect(() => {
    (async () => {
      const { data, error } = await upcomingTodos();
      if (error) { setErr(`할 일을 불러오지 못했습니다: ${error.message}`); return; }
      setErr('');
      setItems(data);
    })();
  }, [refreshKey]);

  async function check(item) {
    const { error } = await toggleDone(item.id, true);
    if (!error) onChanged?.();
  }

  const today = todayStr();
  const label = (d) => (d === today ? '오늘' : d.slice(5).replace('-', '/'));

  return (
    <section className="upcoming" aria-label="다가오는 할 일">
      <h2 className="up-title">이후 해야 할 일</h2>
      {err && <p className="form-err">{err}</p>}
      {!err && items.length === 0 && <p className="up-empty">남은 할 일이 없습니다.</p>}
      <ul className="up-list">
        {items.map((t) => (
          <li key={t.id} className="up-item">
            <input type="checkbox" className="todo-check" checked={false}
              onChange={() => check(t)} aria-label="완료 처리" />
            <span className={`up-when ${t.entry_date === today ? 'today' : ''}`}>
              {label(t.entry_date)}
              {t.due_time && <b>{t.due_time.slice(0, 5)}</b>}
            </span>
            <span className="up-text">{t.title || t.content}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
