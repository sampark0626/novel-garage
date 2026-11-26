# Novel Garage (나의 창작 창고)

소설가를 꿈꾸는 아들이 자신의 소설을 연재하고, 창작의 모든 재료를 차곡차곡 모을 수 있는 개인 창작 공간입니다.

- 📖 **연재 소설**: 회차별로 연재하는 나만의 소설
- 💡 **창작 아이디어**: 떠오른 설정·캐릭터·플롯 기록
- 📷 **로케 사진**: 여행지나 책 속에서 발견한 장면 사진 스크랩
- 📝 **메모**: 짧은 문장과 생각의 조각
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
    │   ├── layout.tsx            # 공통 레이아웃 및 카테고리 네비게이션
    │   ├── page.tsx              # 홈 (소개, 6개 창작 서랍, 최근 기록)
    │   ├── [category]/           # 카테고리별 목록 / 새 기록 / 상세 화면
    │   └── api/                  # entries, images API 라우트 스텁
    ├── components/
    │   ├── ui/                   # shadcn/ui 기본 컴포넌트
    │   └── GarageNav.tsx         # 데스크톱 사이드바 / 모바일 상단 네비게이션
    ├── db/
    │   ├── schema.ts             # entries, images 테이블 정의
    │   └── index.ts              # Drizzle + Netlify Database 클라이언트
    └── lib/
        ├── categories.ts         # 6개 카테고리 메타 정보
        ├── blobs.ts              # Netlify Blobs 이미지 스토어 헬퍼
        └── utils.ts              # cn() 등 공통 유틸리티
```

---

## 로컬 실행 방법

### 1) UI 화면만 먼저 확인하기
```bash
npm install
npm run dev
```
브라우저에서 `http://localhost:3000`으로 접속하면 메뉴와 화면 골격을 확인할 수 있습니다.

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
