# CLAUDE.md — Novel Garage 작업 가이드

이 문서는 Claude Code 등 AI 코딩 도구가 이 저장소에서 UI 및 기능 작업을 일관되게 이어가기 위한 프로젝트 규칙입니다.

## 1. 기술 스택 (Tech Stack)
- **Framework**: Next.js 16 (App Router, `src/` 디렉터리, Turbopack, `cacheComponents: true`)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4 + **shadcn/ui** (`base-nova` 스타일, `@base-ui/react` 기반, `lucide-react`)
- **Database / Storage**: Netlify Database (`@netlify/database` + `drizzle-orm/netlify-db`) 및 Netlify Blobs (`@netlify/blobs`)

## 2. 라우트 구조 & 레이아웃 분리
- **`src/app/(studio)/`**: 작가 전용 창작 작업실입니다. 좌측 데스크톱 사이드바 / 모바일 상단 네비게이션이 포함됩니다.
  - **`/novel` (`/novel`, `/novel/new`, `/novel/[slug]`, `/novel/[slug]/write`)**: 장편 시리즈 소설 전용 라우트입니다. `/novel/[slug]/write`는 **PC 2분할 집필실**(좌측 장편 에디터 + 우측 창고 참고 서랍: 전체·아이디어·메모·로케 사진·독후감·웹툰 연습·이전 화 조회/본문 불러오기) 구조를 유지하세요.
  - **`/manuscript`**: 문학상·공모전 응모용 **원고지 변환실**입니다. 원고지 칸 배치·매수 계산은 `src/lib/manuscript.ts`(순수 함수)가 단일 출처이고, 화면 컴포넌트는 `src/components/manuscript/`에 있습니다. 집필실(`/novel/[slug]/write`)의 `원고지` 탭과 헤더의 매수 표시도 같은 엔진을 씁니다.
  - **`/[category]`**: `novel`을 제외한 나머지 4개 카테고리(`idea`, `location`, `webtoon`, `review`)만 처리합니다. (기존 `/memo` 경로는 `/idea`로 리다이렉트되며, `GET /api/entries?category=idea`는 과거 `"memo"` 기록도 함께 조회합니다.)
- **`src/app/read/` (`/read/[slug]`, `/read/[slug]/[episode]`)**: 친구에게 링크로 공유하는 **독자 전용 서재**입니다.
  - 작업실 사이드바(메모·아이디어·웹툰 연습 등 개인 메뉴)는 절대 렌더링하지 않습니다.
  - `src/app/robots.ts` 및 루트 메타데이터의 `robots: { index: false, follow: false }` 설정으로 검색엔진 비노출(unlisted 링크 공유) 정책을 유지합니다.

## 3. UI 디자인 규칙 (UI Rules)
- **shadcn/ui 우선 사용**: 버튼, 카드, 입력창, 배지, 구분선 등 기본 UI는 `src/components/ui/`의 컴포넌트를 사용합니다.
  - 새 컴포넌트가 필요하면 직접 새로 짜지 말고 먼저 `npx shadcn@latest add <name>` 으로 추가하세요.
  - 현재 설치된 `Button`은 `@base-ui/react/button` 기반이므로 `asChild` prop이 없습니다. `<Link>`를 버튼 모양으로 만들 때는 `buttonVariants(...)`를 `className`에 적용하거나 `render={<Link ... />}`를 사용하세요.
- **테마 & 팔레트 (Bright Creator Studio)**:
  - `src/app/layout.tsx`의 `Noto_Sans_KR` + `Geist` 폰트 조합과 `src/app/globals.css`의 밝은 스튜디오 팔레트(`#f8fafc` 배경, `#4f46e5` 인디고 포인트, `#ffffff` 카드, `#e2e8f0` 경계선)를 사용합니다.
  - 5개 창작 서랍은 `src/lib/categories.ts`의 파스텔 카드·선명한 아이콘 배지 토큰을 단일 출처로 사용합니다.
- **데모 데이터 컨벤션**: Phase 2 DB 연결 전까지 사용하는 예시 작품/회차/창고 노트는 `src/lib/demo-data.ts`에서 관리하며, 화면에 예시 데이터임을 명시하세요.
- **언어**: 모든 사용자 노출 UI 텍스트와 안내 문구는 **한국어**로 작성합니다.

## 4. Next.js 16 & DB 주의사항
- **`cacheComponents` / `<Suspense>` 규칙**: `next.config.ts`에 `cacheComponents: true`가 켜져 있습니다. `usePathname()`, `useSearchParams()`, 또는 `generateStaticParams` 없는 동적 `params`를 읽는 컴포넌트(`/novel/[slug]`, `/novel/[slug]/write`, `/[category]/[id]`, `/read/[slug]`, `/read/[slug]/[episode]`)는 반드시 `<Suspense>` 경계 안에서 렌더링해야 `next build` 프리렌더가 통과합니다.
- **DB 스키마 (`src/db/schema.ts`)**:
  - `novels`: 장편 시리즈 작품 메타 (`slug`, `title`, `synopsis`, `genre`, `coverBlobKey`, `visibility`, `status`)
  - `entries`: 창작 기록 (`novelId`로 `novels.id` 참조, `episode`, `authorNote`, `wordCount` 포함)
  - `images`: 첨부 이미지 메타 (`entryId`로 `entries.id` 참조)
- **DB 초기화**: `src/db/index.ts`의 `getDb()`는 요청 핸들러 내부에서 지연 호출해야 합니다(빌드 시 `NETLIFY_DB_URL`이 없어도 빌드가 깨지지 않도록).
- **마이그레이션 보호**: `netlify/database/migrations/` 아래에 이미 생성된 SQL 마이그레이션 파일은 수정·삭제·이름 변경하지 마세요. 스키마 변경 시 `npx drizzle-kit generate`로 새 마이그레이션을 추가합니다.

## 5. 인증 및 권한 분리 (`@netlify/identity`)
- **실명 기반 웹앱 승인 로그인**: 친구가 Google 로그인을 하면 `pending` 상태가 되며, 반드시 본인 실명(`user_metadata.real_name`)을 등록해야 작가가 `/members`에서 승인할 수 있습니다.
- **실명 잠금 (`app_metadata.approved_name`)**: `netlify/functions/admin-members.mts` (`/api/admin/members`)가 `author`의 승인 시 실명을 서버 전용 `app_metadata.approved_name`에 고정합니다. 응원 댓글은 자유 닉네임 입력창을 두지 않고 항상 확정된 실명(`approved_name`)을 사용합니다.
- **권한 경계**:
  - `src/app/(studio)/layout.tsx`: `AuthGate requireRole="author"` (작가 전용)
  - `src/app/read/layout.tsx`: `AuthGate requireRole="reader"` (실명 승인된 `reader` + `author`; `pending` 사용자는 실명 입력/승인 대기 화면 표시)
  - `src/lib/server-auth.ts`: API 라우트(`/api/novels`, `/api/entries`, `/api/images`)의 `GET`은 `reader` 이상, `POST`는 `author` 전용으로 검사합니다.
- **주의**: Netlify Identity는 로컬(`localhost` / `netlify dev`)에서는 동작하지 않으며, 역할(`roles`) 및 `approved_name` 변경은 다음 로그인 또는 세션 새로고침(`refreshSession()`) 시 반영됩니다.

## 6. 커밋 전 검증
작업 완료 후 커밋하기 전에 아래 명령이 모두 통과하는지 확인하세요.
```bash
npm run lint
npm run build
```
