import { supabase } from '../lib/supabase';

/* ============================================================
   기록소 데이터 API 레이어
   - 모든 함수는 { data, error } 형태를 반환 (Supabase 규약 유지)
   - RLS가 적용되므로 user_id 필터는 서버에서 강제됨
   ============================================================ */

/** 오늘 날짜를 YYYY-MM-DD (로컬 기준)로 반환 */
export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 기록 생성 */
export async function createEntry({ category, title, content, tags, entryDate, dueTime }) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('로그인이 필요합니다.') };

  return supabase
    .from('entries')
    .insert({
      user_id: user.id,
      category,
      title: title?.trim() ?? '',
      content: content?.trim() ?? '',
      tags: normalizeTags(tags),
      entry_date: entryDate || todayStr(),
      due_time: category === 'todo' && dueTime ? dueTime : null
    })
    .select()
    .single();
}

/** 기록 수정 */
export async function updateEntry(id, patch) {
  const clean = { ...patch };
  if ('tags' in clean) clean.tags = normalizeTags(clean.tags);
  if ('title' in clean) clean.title = clean.title?.trim() ?? '';
  if ('content' in clean) clean.content = clean.content?.trim() ?? '';
  return supabase.from('entries').update(clean).eq('id', id).select().single();
}

/** 기록 삭제 */
export async function deleteEntry(id) {
  return supabase.from('entries').delete().eq('id', id);
}

/** 할 일 완료 토글 */
export async function toggleDone(id, isDone) {
  return supabase.from('entries').update({ is_done: isDone }).eq('id', id).select().single();
}

/**
 * 통합 검색/조회
 * @param {object} f 필터
 * @param {string=} f.category  'daily'|'work'|'idea'|'todo'
 * @param {string=} f.date      특정 일자 YYYY-MM-DD
 * @param {string=} f.from      기간 시작
 * @param {string=} f.to        기간 끝
 * @param {string=} f.keyword   제목/본문 부분일치 (한국어 지원, pg_trgm 인덱스 가속)
 * @param {string=} f.tag       태그 정확일치
 * @param {number=} f.limit     기본 50
 * @param {number=} f.offset    페이지네이션
 */
export async function searchEntries(f = {}) {
  let q = supabase
    .from('entries')
    .select('*')
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (f.category) q = q.eq('category', f.category);
  if (f.date) q = q.eq('entry_date', f.date);
  if (f.from) q = q.gte('entry_date', f.from);
  if (f.to) q = q.lte('entry_date', f.to);
  if (f.tag) q = q.contains('tags', [f.tag]);
  if (f.keyword?.trim()) {
    const kw = f.keyword.trim().replaceAll('%', '\\%').replaceAll(',', ' ');
    q = q.or(`title.ilike.%${kw}%,content.ilike.%${kw}%`);
  }

  const limit = f.limit ?? 50;
  const offset = f.offset ?? 0;
  q = q.range(offset, offset + limit - 1);

  return q;
}

/**
 * 캘린더 뷰용: 해당 월에 기록이 존재하는 날짜별 카테고리 집계
 * 반환: { '2026-07-04': Set{'daily','todo'}, ... }
 */
export async function monthEntryMap(year, month /* 1-12 */) {
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const to = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

  const { data, error } = await supabase
    .from('entries')
    .select('entry_date, category')
    .gte('entry_date', from)
    .lte('entry_date', to);

  if (error) return { data: null, error };

  const map = {};
  for (const row of data) {
    if (!map[row.entry_date]) map[row.entry_date] = new Set();
    map[row.entry_date].add(row.category);
  }
  return { data: map, error: null };
}

/**
 * 지금 이후 해야 할 일 (미완료 todo)
 * 정렬: 날짜 오름차순 → 시각 오름차순(시각 없는 항목은 뒤로)
 * 오늘 항목 중 시각이 이미 지난 것도 "아직 안 한 일"이므로 포함
 */
export async function upcomingTodos(limit = 15) {
  const base = () => supabase
    .from('entries')
    .select('*')
    .eq('category', 'todo')
    .eq('is_done', false)
    .gte('entry_date', todayStr())
    .order('entry_date', { ascending: true });

  // 1차: due_time 시각 순 정렬 포함
  let { data, error } = await base()
    .order('due_time', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: true })
    .limit(limit);

  // 폴백: DB에 due_time 컬럼이 아직 없으면(마이그레이션 미실행) 시각 정렬 없이 재조회
  if (error && /due_time/.test(error.message || '')) {
    ({ data, error } = await base()
      .order('created_at', { ascending: true })
      .limit(limit));
    if (data) data = data.map((r) => ({ ...r, due_time: r.due_time ?? null }));
  }
  return { data, error };
}

/**
 * 카테고리별 태그 사용 빈도 통계
 * 반환: { daily: [{tag, count}...], work: [...], idea: [...], todo: [...], _all: [...] }
 * 각 배열은 사용 횟수 내림차순 정렬
 */
export async function tagStats() {
  const { data, error } = await supabase
    .from('entries')
    .select('category, tags');
  if (error) return { data: null, error };

  const counts = { daily: {}, work: {}, idea: {}, todo: {}, _all: {} };
  for (const row of data) {
    for (const t of row.tags || []) {
      counts[row.category][t] = (counts[row.category][t] || 0) + 1;
      counts._all[t] = (counts._all[t] || 0) + 1;
    }
  }
  const sorted = {};
  for (const key of Object.keys(counts)) {
    sorted[key] = Object.entries(counts[key])
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }
  return { data: sorted, error: null };
}

/** 실시간 동기화 구독: 다른 기기에서의 변경을 즉시 수신 */
export function subscribeEntries(onChange) {
  const channel = supabase
    .channel('entries-sync')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'entries' },
      (payload) => onChange(payload)
    )
    .subscribe();
  return () => supabase.removeChannel(channel);
}

/** 태그 문자열/배열 정규화: 공백 제거, 중복 제거, # 제거 */
function normalizeTags(tags) {
  if (!tags) return [];
  const arr = Array.isArray(tags)
    ? tags
    : String(tags).split(/[,\s]+/);
  return [...new Set(arr.map((t) => t.replace(/^#/, '').trim()).filter(Boolean))];
}
