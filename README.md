# Novel Garage (나의 창작 창고)

소설가를 꿈꾸는 아들이 PC에서 장편 시리즈 소설을 집필하고, 창작의 모든 재료를 차곡차곡 모으며, 완성한 회차를 친구들에게 링크로 공유할 수 있는 개인 창작 공간입니다.

- 📖 **연재 소설**: 장편 시리즈 책장, PC 2분할 집필실(본문 + 전체 창고 참고 서랍에서 아이디어·메모·로케 사진·독후감·웹툰 연습 바로 불러오기), 친구 공유용 읽기 뷰어 (`/read/[slug]`)
- 💡 **아이디어·메모**: 떠오른 설정·캐릭터·플롯·짧은 문장과 대사 조각 통합 기록
- 📷 **로케 사진**: 여행지나 책 속에서 발견한 장면 사진 스크랩
- 🎨 **웹툰 연습**: 그림·콘티 연습 기록
- 📚 **독후감**: 읽은 책에 대한 감상과 영감

---

## 폴더 구조

```text
novel-garage/
├── components.json               # shadcn/ui 설정
├── CLAUDE.md                     # Claude Code / AI 에이전트용 UI·개발 컨벤션
├── netlify.toml                  # Netlify 빌드 및 배포 설정
├── drizzle.config.ts             # Drizzle Kit (Netlify DB 마이그레이션 출력 경로 지정)
├── netlify/database/migrations/  # PostgreSQL 스키마 마이그레이션 SQL
├── docs/
│   └── ROADMAP.md                # 단계별 개발 로드맵
└── src/
    ├── app/
    │   ├── layout.tsx            # 루트 레이아웃 (한글, 폰트, 검색엔진 비노출 메타)
    │   ├── robots.ts             # 검색엔진 크롤링 차단 (Disallow: /)
    │   ├── (studio)/             # 작가 전용 작업실 (사이드바 포함)
    │   │   ├── page.tsx          # 홈 (소개, 5개 창작 서랍, 최근 기록)
    │   │   ├── novel/            # 장편 책장, 작품 생성, 회차 관리, PC 2분할 집필실
    │   │   ├── manuscript/       # 원고지 변환실 (공모전 응모용 원고지 미리보기·매수 계산·인쇄)
    │   │   └── [category]/       # 나머지 4개 카테고리 목록 / 새 기록 / 상세 화면 (기존 /memo는 /idea로 이동)
    │   ├── read/                 # 친구 공유 전용 독자 뷰어 (작업실 메뉴 제외)
    │   │   └── [slug]/           # 작품 표지·목차 및 회차 읽기 페이지
    │   └── api/                  # novels, entries, images API 라우트 스텁
    ├── components/
    │   ├── ui/                   # shadcn/ui 기본 컴포넌트
    │   ├── manuscript/           # 원고지 시트(SVG)·뷰어·분량 요약 컴포넌트
    │   └── GarageNav.tsx         # 데스크톱 사이드바 / 모바일 상단 네비게이션
    ├── db/
    │   ├── schema.ts             # novels, entries, images 테이블 정의
    │   └── index.ts              # Drizzle + Netlify Database 클라이언트
    └── lib/
        ├── categories.ts         # 5개 카테고리 메타 정보
        ├── blobs.ts              # Netlify Blobs 이미지 스토어 헬퍼
        ├── manuscript.ts         # 원고지 쓰는 법에 따른 칸 배치·매수 계산 엔진
        └── utils.ts              # cn() 등 공통 유틸리티
```

---

## 로컬 실행 방법

### 1) UI 화면만 먼저 확인하기
```bash
npm install
npm run dev
```
브라우저에서 `http://localhost:3000`으로 접속하면 작업실 메뉴와 장편 집필실(`/novel/sample-novel/write`), 친구 공유 뷰어(`/read/sample-novel`) 골격을 확인할 수 있습니다.

### 2) Netlify DB + Blobs까지 로컬에서 실행하기
Netlify 로컬 개발 환경(`netlify dev`)을 사용하려면 Netlify CLI가 필요합니다.
```bash
npm install -g netlify-cli
netlify dev
```
로컬 데이터베이스에 마이그레이션을 적용하려면:
```bash
netlify database migrations apply
```

---

## Google 로그인 & 친구 승인 관리 (Netlify Identity)

배포된 Netlify 사이트에서는 `@netlify/identity`를 통해 Google 로그인 및 웹앱 내 친구 승인 흐름이 동작합니다. (로컬 `http://localhost:3000`에서는 UI 개발을 위해 로그인 없이 미리보기로 동작합니다.)

- **환경 변수 (Netlify 대시보드 → `Environment variables`)**:
  - `AUTHOR_EMAILS`: 작가/보호자 Gmail 목록 (쉼표 `,`로 구분해 여러 개 입력 가능, 예: `dad@gmail.com,son@gmail.com`) → `author` 역할 부여 (작업실 + 친구 승인 + 독자 서재 전체 접근)
  - `ALLOWED_READER_EMAILS` *(선택)*: 사전 자동 승인할 친구 Gmail 목록. 비워 두어도 친구가 Google 로그인을 하면 `pending`(승인 대기) 상태가 되며, 작가가 웹앱의 `/members`(친구 승인 관리) 메뉴에서 1클릭으로 승인할 수 있습니다.
- **Netlify 대시보드 설정**:
  1. **Identity** 탭에서 **Enable Identity** 클릭
  2. **Registration → External providers**에서 **Google** 활성화
  3. 환경 변수(`AUTHOR_EMAILS`) 변경 시에는 **재배포(redeploy)**해야 서버 함수에 반영됩니다. 또한 기존 사용자의 역할(승인) 변경은 **다음 로그인 또는 세션 새로고침(승인 확인하기)** 시 적용됩니다.

---

## Netlify 배포 안내 (추후 진행)

> ⚠️ **안내**: Netlify Database는 Credit 기반 요금제(Credit-based plan)에서 사용할 수 있으며, 활성 데이터베이스는 컴퓨트·트래픽에 따라 크레딧이 소모됩니다.

1. Netlify 로그인 및 프로젝트 연결:
   ```bash
   netlify login
   netlify init
   ```
2. 프리뷰 배포로 먼저 확인 (권장):
   ```bash
   netlify deploy
   ```
3. 이상이 없으면 프로덕션 배포:
   ```bash
   netlify deploy --prod
   ```
   배포 시 `netlify/database/migrations/`의 SQL 파일이 자동으로 적용됩니다.
