# CLAUDE.md — Novel Garage 작업 가이드

이 문서는 Claude Code 등 AI 코딩 도구가 이 저장소에서 UI 및 기능 작업을 일관되게 이어가기 위한 프로젝트 규칙입니다.

## 1. 기술 스택 (Tech Stack)
- **Framework**: Next.js 16 (App Router, `src/` 디렉터리, Turbopack, `cacheComponents: true`)
- **Language**: TypeScript (strict)
- **Styling**: Tailwind CSS v4 + **shadcn/ui** (`base-nova` 스타일, `@base-ui/react` 기반, `lucide-react`)
- **Database / Storage**: Netlify Database (`@netlify/database` + `drizzle-orm/netlify-db`) 및 Netlify Blobs (`@netlify/blobs`)

## 2. 라우트 구조 & 레이아웃 분리
- **`src/app/(studio)/`**: 작가 전용 창작 작업실입니다. 좌측 데스크톱 사이드바 / 모바일 상단 네비게이션이 포함됩니다.
  - **`/novel` (`/novel`, `/novel/new`, `/novel/[slug]`, `/novel/[slug]/write`)**: 장편 시리즈 소설 전용 라우트입니다. `/novel/[slug]/write`는 **PC 2분할 집필실**(좌측 장편 에디터 + 우측 창고 참고 서랍) 구조를 유지하세요.
  - **`/[category]`**: `novel`을 제외한 나머지 5개 카테고리(`idea`, `location`, `memo`, `webtoon`, `review`)만 처리합니다.
- **`src/app/read/` (`/read/[slug]`, `/read/[slug]/[episode]`)**: 친구에게 링크로 공유하는 **독자 전용 서재**입니다.
  - 작업실 사이드바(메모·아이디어·웹툰 연습 등 개인 메뉴)는 절대 렌더링하지 않습니다.
  - `src/app/robots.ts` 및 루트 메타데이터의 `robots: { index: false, follow: false }` 설정으로 검색엔진 비노출(unlisted 링크 공유) 정책을 유지합니다.

## 3. UI 디자인 규칙 (UI Rules)
- **shadcn/ui 우선 사용**: 버튼, 카드, 입력창, 배지, 구분선 등 기본 UI는 `src/components/ui/`의 컴포넌트를 사용합니다.
  - 새 컴포넌트가 필요하면 직접 새로 짜지 말고 먼저 `npx shadcn@latest add <name>` 으로 추가하세요.
  - 현재 설치된 `Button`은 `@base-ui/react/button` 기반이므로 `asChild` prop이 없습니다. `<Link>`를 버튼 모양으로 만들 때는 `buttonVariants(...)`를 `className`에 적용하거나 `render={<Link ... />}`를 사용하세요.
- **색상/테마 토큰 사용**: `src/app/globals.css`의 `:root` 테마 변수(`bg-background`, `text-foreground`, `bg-primary`, `text-muted-foreground`, `border-border`, `bg-sidebar` 등)를 사용하고, 임의의 하드코딩 hex 색상 사용은 피하세요.
- **분위기 & 언어**: 따뜻하고 아늑한 **"창작 차고 / 작업실(Warm Garage)"** 톤을 유지하며, 모든 사용자 노출 UI 텍스트와 안내 문구는 **한국어**로 작성합니다.
- **카테고리 단일 출처**: 6개 창작 공간(`novel`, `idea`, `location`, `memo`, `webtoon`, `review`)의 라벨·이모지·설명·강조 색상은 반드시 `src/lib/categories.ts`에서 가져다 씁니다.

## 4. Next.js 16 & DB 주의사항
- **`cacheComponents` / `<Suspense>` 규칙**: `next.config.ts`에 `cacheComponents: true`가 켜져 있습니다. `usePathname()`, `useSearchParams()`, 또는 `generateStaticParams` 없는 동적 `params`를 읽는 컴포넌트(`/novel/[slug]`, `/novel/[slug]/write`, `/[category]/[id]`, `/read/[slug]`, `/read/[slug]/[episode]`)는 반드시 `<Suspense>` 경계 안에서 렌더링해야 `next build` 프리렌더가 통과합니다.
- **DB 스키마 (`src/db/schema.ts`)**:
  - `novels`: 장편 시리즈 작품 메타 (`slug`, `title`, `synopsis`, `genre`, `coverBlobKey`, `visibility`, `status`)
  - `entries`: 창작 기록 (`novelId`로 `novels.id` 참조, `episode`, `authorNote`, `wordCount` 포함)
  - `images`: 첨부 이미지 메타 (`entryId`로 `entries.id` 참조)
- **DB 초기화**: `src/db/index.ts`의 `getDb()`는 요청 핸들러 내부에서 지연 호출해야 합니다(빌드 시 `NETLIFY_DB_URL`이 없어도 빌드가 깨지지 않도록).
- **마이그레이션 보호**: `netlify/database/migrations/` 아래에 이미 생성된 SQL 마이그레이션 파일은 수정·삭제·이름 변경하지 마세요. 스키마 변경 시 `npx drizzle-kit generate`로 새 마이그레이션을 추가합니다.

## 5. 커밋 전 검증
작업 완료 후 커밋하기 전에 아래 명령이 모두 통과하는지 확인하세요.
```bash
npm run lint
npm run build
```
