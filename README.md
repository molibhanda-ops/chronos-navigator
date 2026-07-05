# 기록소 (Gieokso)

일상 · 업무일지 · 아이디어 · 할 일을 한 곳에 기록하고, PC와 휴대폰에서 실시간 동기화되는 개인용 통합 기록 앱.

- **스택**: React 18 (Vite) + Supabase (Auth / Postgres / Realtime) + PWA
- **비용**: Supabase Free Tier + Netlify Free = 월 0원
- **동기화**: 같은 계정으로 로그인하면 모든 기기에서 즉시 동기화 (Supabase Realtime)

---

## 1. Supabase 설정 (약 5분, 최초 1회)

1. https://supabase.com 로그인 → **New Project** 생성 (Region: `Northeast Asia (Seoul)` 권장)
2. 좌측 메뉴 **SQL Editor** → **New query** → `supabase/schema.sql` 파일 내용 전체를 붙여넣고 **Run**
   - `Success. No rows returned` 가 나오면 정상
3. 좌측 메뉴 **Project Settings → API** 에서 두 값을 복사
   - `Project URL`
   - `anon public` 키
4. (권장) **Authentication → Providers → Email** 에서 `Confirm email` 을 **끄면** 메일 인증 없이 즉시 가입 가능 (개인용이므로 편의상 권장)

## 2. 로컬 실행 (PC)

```bash
# 사전 요구사항: Node.js 18 이상
cd gieokso
cp .env.example .env
# .env 파일을 열어 1-3에서 복사한 URL/키 입력

npm install
npm run dev
# → 브라우저에서 http://localhost:5173 접속
```

첫 화면에서 **계정 만들기** → 이메일/비밀번호 등록 → 로그인.
이 계정 하나를 PC와 휴대폰에서 공통으로 사용합니다.

## 3. 무료 배포 (Netlify) — 휴대폰에서 쓰려면 필수

1. GitHub에 이 프로젝트를 push (private repo 권장)
2. https://app.netlify.com → **Add new site → Import an existing project** → 해당 repo 선택
3. 빌드 설정
   - Build command: `npm run build`
   - Publish directory: `dist`
4. **Site settings → Environment variables** 에 추가
   - `VITE_SUPABASE_URL` = Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon 키
5. **Deploy** → `https://내사이트명.netlify.app` 발급 완료

> 보안 참고: anon 키가 노출되어도 RLS 정책 때문에 본인 데이터 외에는 접근 불가.
> 그래도 URL 자체를 숨기고 싶으면 battery-genius-hub에 적용했던 것과 동일한
> Netlify Edge Function Basic Auth를 추가하면 됩니다.

## 4. 휴대폰 설치 (PWA)

- **Android (Chrome)**: 배포 URL 접속 → 메뉴(⋮) → **홈 화면에 추가** / "앱 설치"
- **iPhone (Safari)**: 배포 URL 접속 → 공유 버튼 → **홈 화면에 추가**
- 설치 후 일반 앱처럼 아이콘으로 실행. PC에서 쓴 기록이 즉시 보입니다.

## 5. 폴더 구조

```
gieokso/
├─ supabase/schema.sql        # DB 스키마 + RLS + Realtime (Supabase에서 1회 실행)
├─ index.html                 # 진입점, 한글 폰트 로드
├─ vite.config.js             # PWA 매니페스트/서비스워커 설정
├─ .env.example               # 환경변수 템플릿
├─ public/                    # 앱 아이콘 (192/512 PNG, SVG)
└─ src/
   ├─ main.jsx                # React 마운트
   ├─ index.css               # 디자인 시스템 전체 (반응형 포함)
   ├─ lib/supabase.js         # Supabase 클라이언트 + 카테고리 정의
   ├─ api/entries.js          # 백엔드 로직: CRUD, 검색, 캘린더 집계, 실시간 구독
   ├─ App.jsx                 # 상태/라우팅/동기화 총괄
   └─ components/
      ├─ Auth.jsx             # 로그인/가입
      ├─ EntryForm.jsx        # 기록 작성/수정
      ├─ EntryCard.jsx        # 기록 카드 (할일 체크, 태그, 수정/삭제)
      ├─ CalendarView.jsx     # 월 캘린더 (카테고리 도트, 날짜 필터)
      └─ SearchPanel.jsx      # 키워드/카테고리/기간/태그 검색
```

## 6. 기능 요약

| 기능 | 구현 |
|---|---|
| 카테고리 기록 | 일상/업무/아이디어/할일 4종, 할일은 완료 체크 지원 |
| 캘린더 뷰 | 기록 있는 날 카테고리별 컬러 도트, 클릭 시 해당일만 필터 |
| 검색 | 키워드(제목·본문, pg_trgm 인덱스 가속), 카테고리, 기간, 태그 |
| 동기화 | Supabase Realtime — 다른 기기의 변경 즉시 반영 |
| 반응형 | 데스크톱 2단 레이아웃 ↔ 모바일 하단 탭바(기록/캘린더/검색) 자동 전환 |
