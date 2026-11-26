# Novel Garage 개발 로드맵

## Phase 1: 프로젝트 스캐폴딩 & 장편 연재 골격 (완료)
- Next.js 16 (App Router, TypeScript, Tailwind CSS) + shadcn/ui 기반 프로젝트 구성
- 작업실 `(studio)`과 친구 공유 독자 서재 `/read` 레이아웃 분리 및 검색엔진 비노출(`robots.ts`, `noindex`) 설정
- 장편 시리즈 전용 라우트(`/novel`, `/novel/new`, `/novel/[slug]`, `/novel/[slug]/write` PC 2분할 집필실) 및 나머지 5개 카테고리 라우팅 구축
- Netlify Database(`@netlify/database` + Drizzle ORM) 및 Netlify Blobs(`@netlify/blobs`) 연동 준비
- DB 스키마(`novels`, `entries`, `images`) 및 마이그레이션 생성
- API 라우트 스텁(`/api/novels`, `/api/entries`, `/api/images`) 준비

## Phase 2: CRUD & 장편 집필·공유 기능 구현 (다음 단계)
- 작품 생성(`/novel/new`), 회차 집필(`/novel/[slug]/write`), 일반 기록(`/new`) 폼과 API 실제 연동
- 집필실 우측 **창고 참고 서랍** 실시간 연동(아이디어·로케 사진·메모 필터 및 검색)
- 에디터 자동 임시저장, 실시간 글자 수 카운트, 간단한 서식/삽화 삽입 지원
- 로케 사진·웹툰 연습 이미지·소설 표지 업로드(Netlify Blobs) 및 갤러리 뷰
- 독자 뷰어(`/read/[slug]`, `/read/[slug]/[episode]`) 실제 발행 회차 연동 및 공유 링크 복사

## Phase 3: 인증 및 친구 반응 (Netlify Identity + 응원 기능)
- 작성자(아들) 전용 로그인 및 작업실(`/novel`, `/idea` 등) 글쓰기·수정·삭제 보호
- 친구 공유 링크(`/read/[slug]`)는 로그인 없이 열람 유지
- 회차별 친구 응원 한마디(닉네임 댓글) 및 하트(❤️) 반응 기능

## Phase 4: 독자 경험 & 창작 도구 고도화
- 독자 뷰어 다크/세피아 읽기 모드, 글자 크기 조절, 읽기 진행률 표시
- 웹툰 연습용 간단 스케치/콘티 뷰어 및 로케 사진-소설 장면 연결 기능
