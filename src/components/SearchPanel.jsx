import { CATEGORIES } from '../lib/supabase';

/**
 * 검색/필터 바 (상태는 App이 소유하는 controlled 컴포넌트)
 * filters: { keyword, category, from, to, tag }
 */
export default function SearchPanel({ filters, setFilters, onClear }) {
  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const active = filters.keyword || filters.category || filters.from || filters.to || filters.tag;

  return (
    <section className="search-panel" aria-label="검색">
      <input className="in search" type="search"
        placeholder="키워드 검색 (제목·내용)"
        value={filters.keyword}
        onChange={(e) => set('keyword', e.target.value)} />

      <div className="filter-row">
        <select className="in sel" value={filters.category}
          onChange={(e) => set('category', e.target.value)} aria-label="카테고리 필터">
          <option value="">전체 카테고리</option>
          {Object.entries(CATEGORIES).map(([k, c]) => (
            <option key={k} value={k}>{c.label}</option>
          ))}
        </select>
        <input className="in date" type="date" value={filters.from}
          onChange={(e) => set('from', e.target.value)} aria-label="시작일" />
        <span className="tilde">~</span>
        <input className="in date" type="date" value={filters.to}
          onChange={(e) => set('to', e.target.value)} aria-label="종료일" />
      </div>

      {filters.tag && (
        <p className="tag-filter">태그 필터: <b>#{filters.tag}</b>
          <button className="link" onClick={() => set('tag', '')}>해제</button>
        </p>
      )}

      {active && (
        <button className="btn ghost" onClick={onClear}>필터 모두 지우기</button>
      )}
    </section>
  );
}
