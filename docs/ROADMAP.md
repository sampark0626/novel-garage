# Novel Garage 개발 로드맵

## Phase 1: 프로젝트 스캐폴딩 & 장편 연재·인증·모바일 UI (완료)
- Next.js 16 (App Router, TypeScript, Tailwind CSS) + shadcn/ui 기반 크리에이터 스튜디오 UI 구성
- 작업실 `(studio)`과 친구 공유 독자 서재 `/read` 레이아웃 분리 및 검색엔진 비노출(`robots.ts`, `noindex`) 설정
- Netlify Identity 기반 Google 로그인 + 실명 제출·작가 실명 확정(`/members`) + 댓글 실명 고정 적용
- 모바일 뷰포트, `Noto Serif KR` 명조/고딕, `Aa 보기 설정`, 독서 진행률 바, 모바일 하단 엄지 바 구현
- Netlify Database(`@netlify/database` + Drizzle ORM) 및 Netlify Blobs(`@netlify/blobs`) 연동 및 프로덕션 호스팅(`https://junovel.netlify.app`)

## Phase 2: CRUD & 장편 집필·창고 사진 업로드 연동 (완료)
- 작품 생성(`/novel/new`), 책장(`/novel`), 회차 관리(`/novel/[slug]`), PC 2분할 집필실(`/novel/[slug]/write`)과 DB/Blobs API 실제 연동
- 집필실 우측 **창고 참고 서랍** 실시간 DB 연동(아이디어·로케 사진·메모 검색 및 이전 화 줄거리 확인)
- 5개 창고 서랍(`idea`, `location`, `memo`, `webtoon`, `review`) 작성·목록·검색·상세·수정·삭제 및 Netlify Blobs 이미지 업로드 구현
- 독자 뷰어(`/read/[slug]`, `/read/[slug]/[episode]`) 실제 발행 회차 연동 및 `sample-novel` 예시 폴백 지원

## Phase 3: 친구 응원 댓글 & 좋아요 DB 영구 저장 (다음 단계)
- 회차별 친구 응원 한마디(확정 실명 댓글) 및 하트(❤️) 반응 DB 테이블 추가 및 저장 연동
- 작가의 댓글 관리/숨김 기능 및 새 회차·새 댓글 알림

## Phase 4: 창작 도구 고도화
- 웹툰 연습용 간단 스케치/콘티 뷰어 및 로케 사진-소설 장면 연결 기능
- 다크/세피아 작업실 모드 및 소설 EPUB/PDF 내보내기
