# Novel Garage 개발 로드맵

## Phase 1: 프로젝트 스캐폴딩 & 화면 골격 (완료)
- Next.js (App Router, TypeScript, Tailwind CSS) 기반 프로젝트 구성
- 6개 창작 카테고리(`novel`, `idea`, `location`, `memo`, `webtoon`, `review`) 라우팅 및 네비게이션 구축
- Netlify Database(`@netlify/database` + Drizzle ORM) 및 Netlify Blobs(`@netlify/blobs`) 연동 준비
- 초기 DB 스키마(`entries`, `images`) 및 마이그레이션 파일 생성
- API 라우트 스텁(`/api/entries`, `/api/images`) 준비

## Phase 2: CRUD & 이미지 업로드 구현 (다음 단계)
- 작성 폼(`/new`)과 `/api/entries`, `/api/images` 실제 연동
- Markdown 에디터 및 미리보기 지원
- 로케 사진·웹툰 연습 이미지 업로드(Netlify Blobs) 및 갤러리 뷰
- 글 수정/삭제, 임시저장(`draft`) / 발행(`published`) 전환, 태그 필터 및 검색

## Phase 3: 인증 및 권한 분리 (Netlify Identity)
- 작성자(아들) 전용 로그인 및 글쓰기/수정/삭제 보호
- 가족/초대 손님용 읽기 모드 분리

## Phase 4: 독자 경험 & 창작 도구 고도화
- 공개 연재 소설 전용 뷰어(회차 이동, 다크/세피아 읽기 모드, 응원 댓글)
- 웹툰 연습용 간단 스케치/콘티 캔버스 또는 회차별 컷 뷰어
- 작품(연재) 단위 묶어보기 및 로케 사진-소설 장면 연결 기능
