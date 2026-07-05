import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES } from '../lib/supabase';
import { createEntry, updateEntry, todayStr, tagStats } from '../api/entries';

const TOP_N = 10;      // 카테고리별 인기 태그 노출 개수
const SUGGEST_N = 6;   // 자동완성 추천 개수

/**
 * 기록 작성/수정 폼
 * - 카테고리별 인기 태그 칩 (상위 10개)
 * - 태그 자동완성 (타이핑 중 기존 태그 추천)
 * - 내용 입력창 전체화면 편집 (↗ 크게 보기)
 */
export default function EntryForm({ editing, onSaved, onCancel }) {
  const [category, setCategory] = useState('daily');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [entryDate, setEntryDate] = useState(todayStr());
  const [dueTime, setDueTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const [stats, setStats] = useState(null);      // 태그 사용 통계
  const [tagFocus, setTagFocus] = useState(false);
  const [expanded, setExpanded] = useState(false); // 전체화면 편집
  const bigRef = useRef(null);

  /* ----- 태그 통계 로드 ----- */
  async function loadStats() {
    const { data } = await tagStats();
    if (data) setStats(data);
  }
  useEffect(() => { loadStats(); }, []);

  useEffect(() => {
    if (editing) {
      setCategory(editing.category);
      setTitle(editing.title);
      setContent(editing.content);
      setTags(editing.tags.join(', '));
      setEntryDate(editing.entry_date);
      setDueTime(editing.due_time ? editing.due_time.slice(0, 5) : '');
    }
  }, [editing]);

  useEffect(() => {
    if (expanded && bigRef.current) bigRef.current.focus();
  }, [expanded]);

  /* ----- 현재 입력된 태그 배열 / 타이핑 중인 마지막 토큰 ----- */
  const currentTags = useMemo(
    () => tags.split(/[,\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean),
    [tags]
  );
  const typing = useMemo(() => {
    const m = tags.match(/[,\s]*([^,\s]*)$/);
    return m ? m[1].replace(/^#/, '') : '';
  }, [tags]);

  /* ----- 1+2. 현재 카테고리의 인기 태그 상위 10개 (이미 선택한 태그 제외) ----- */
  const popular = useMemo(() => {
    if (!stats) return [];
    return (stats[category] || [])
      .filter(({ tag }) => !currentTags.includes(tag))
      .slice(0, TOP_N);
  }, [stats, category, currentTags]);

  /* ----- 3. 자동완성: 타이핑 중인 글자와 일치하는 기존 태그 (전 카테고리) ----- */
  const suggestions = useMemo(() => {
    if (!stats || !typing) return [];
    return stats._all
      .filter(({ tag }) =>
        tag.toLowerCase().includes(typing.toLowerCase()) &&
        tag !== typing &&
        !currentTags.includes(tag))
      .slice(0, SUGGEST_N);
  }, [stats, typing, currentTags]);

  /* ----- 칩 클릭: 태그 추가 ----- */
  function addTag(tag) {
    const base = typing
      ? tags.replace(/[^,\s]*$/, '') // 타이핑 중이던 토큰을 선택한 태그로 교체
      : tags;
    const list = base.split(/[,\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean);
    if (!list.includes(tag)) list.push(tag);
    setTags(list.join(', ') + ', ');
  }

  function reset() {
    setTitle(''); setContent(''); setTags('');
    setEntryDate(todayStr()); setDueTime(''); setErr('');
  }

  async function save() {
    if (!title.trim() && !content.trim()) {
      setErr('제목 또는 내용을 입력하세요.');
      return;
    }
    setBusy(true);
    setErr('');
    const { error } = editing
      ? await updateEntry(editing.id, {
          category, title, content, tags, entry_date: entryDate,
          due_time: category === 'todo' && dueTime ? dueTime : null
        })
      : await createEntry({ category, title, content, tags, entryDate, dueTime });
    setBusy(false);
    if (error) { setErr(`저장 실패: ${error.message}`); return; }
    reset();
    setExpanded(false);
    loadStats(); // 새 태그가 칩 목록에 즉시 반영되도록 갱신
    onSaved?.();
  }

  return (
    <section className="entry-form" aria-label={editing ? '기록 수정' : '새 기록'}>
      <div className="cat-picker" role="radiogroup" aria-label="카테고리">
        {Object.entries(CATEGORIES).map(([key, c]) => (
          <button key={key} role="radio" aria-checked={category === key}
            className={`cat-chip ${category === key ? 'on' : ''}`}
            style={{ '--chip': c.color }}
            onClick={() => setCategory(key)}>
            {c.label}
          </button>
        ))}
      </div>

      <div className="form-row">
        <input className="in title" placeholder="제목"
          value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="in date" type="date" value={entryDate}
          onChange={(e) => setEntryDate(e.target.value)} aria-label="기록 날짜" />
        {category === 'todo' && (
          <input className="in time" type="time" value={dueTime}
            onChange={(e) => setDueTime(e.target.value)} aria-label="할 일 시각" />
        )}
      </div>

      {/* ----- 내용 입력 + 크게 보기 버튼 ----- */}
      <div className="body-wrap">
        <textarea className="in body" rows={4}
          placeholder={category === 'todo' ? '해야 할 일을 적어주세요' : '내용을 적어주세요'}
          value={content} onChange={(e) => setContent(e.target.value)} />
        <button className="expand-btn" title="크게 보기" aria-label="크게 보기"
          onClick={() => setExpanded(true)}>↗</button>
      </div>

      {/* ----- 태그 입력 + 자동완성 + 인기 태그 칩 ----- */}
      <div className="tag-area">
        <input className="in tags" placeholder="태그 (쉼표로 구분: 비전검사, 소설, 코터…)"
          value={tags} onChange={(e) => setTags(e.target.value)}
          onFocus={() => setTagFocus(true)}
          onBlur={() => setTimeout(() => setTagFocus(false), 150)} />

        {suggestions.length > 0 && (
          <div className="tag-suggest" aria-label="태그 추천">
            {suggestions.map(({ tag, count }) => (
              <button key={tag} className="tag-pick suggest" onMouseDown={(e) => e.preventDefault()}
                onClick={() => addTag(tag)}>
                #{tag} <em>{count}</em>
              </button>
            ))}
          </div>
        )}

        {popular.length > 0 && suggestions.length === 0 && (
          <div className="tag-popular" aria-label={`${CATEGORIES[category].label} 인기 태그`}>
            <span className="tag-popular-label">{CATEGORIES[category].label} 태그</span>
            {popular.map(({ tag }) => (
              <button key={tag} className="tag-pick" onMouseDown={(e) => e.preventDefault()}
                onClick={() => addTag(tag)}>
                #{tag}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="form-row">
        <div className="form-actions">
          {editing && <button className="btn ghost" onClick={onCancel}>취소</button>}
          <button className="btn primary" onClick={save} disabled={busy}>
            {busy ? '저장 중…' : editing ? '수정 저장' : '기록하기'}
          </button>
        </div>
      </div>

      {err && <p className="form-err">{err}</p>}

      {/* ----- 전체화면 편집 모달 ----- */}
      {expanded && (
        <div className="editor-modal" role="dialog" aria-label="내용 크게 보기">
          <div className="editor-head">
            <span className="editor-title">
              {CATEGORIES[category].label} · {entryDate}
            </span>
            <button className="btn primary" onClick={() => setExpanded(false)}>완료</button>
          </div>
          <textarea ref={bigRef} className="editor-big"
            placeholder={category === 'todo' ? '해야 할 일을 적어주세요' : '내용을 적어주세요'}
            value={content} onChange={(e) => setContent(e.target.value)} />
        </div>
      )}
    </section>
  );
}
