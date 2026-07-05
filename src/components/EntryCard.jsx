import { CATEGORIES } from '../lib/supabase';
import { toggleDone, deleteEntry } from '../api/entries';

/** 단일 기록 카드 (왼쪽 컬러 스파인 = 카테고리) */
export default function EntryCard({ entry, onEdit, onChanged, onTagClick }) {
  const cat = CATEGORIES[entry.category];

  async function handleToggle() {
    const { error } = await toggleDone(entry.id, !entry.is_done);
    if (!error) onChanged?.();
  }

  async function handleDelete() {
    if (!window.confirm('이 기록을 삭제할까요? 되돌릴 수 없습니다.')) return;
    const { error } = await deleteEntry(entry.id);
    if (!error) onChanged?.();
  }

  return (
    <article className={`card ${entry.is_done ? 'done' : ''}`} style={{ '--spine': cat.color }}>
      <div className="card-head">
        <span className="card-cat" style={{ color: cat.color }}>{cat.label}</span>
        <time className="card-date">
          {entry.entry_date}
          {entry.due_time && ` ${entry.due_time.slice(0, 5)}`}
        </time>
      </div>

      <div className="card-main">
        {entry.category === 'todo' && (
          <input type="checkbox" className="todo-check" checked={entry.is_done}
            onChange={handleToggle} aria-label="완료 표시" />
        )}
        <div className="card-text">
          {entry.title && <h3 className="card-title">{entry.title}</h3>}
          {entry.content && <p className="card-body">{entry.content}</p>}
        </div>
      </div>

      {entry.tags.length > 0 && (
        <div className="card-tags">
          {entry.tags.map((t) => (
            <button key={t} className="tag" onClick={() => onTagClick?.(t)}>#{t}</button>
          ))}
        </div>
      )}

      <div className="card-actions">
        <button className="link" onClick={() => onEdit(entry)}>수정</button>
        <button className="link danger" onClick={handleDelete}>삭제</button>
      </div>
    </article>
  );
}
