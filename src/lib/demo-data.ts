import type { CategorySlug } from "./categories";

export interface DemoComment {
  id: string;
  nickname: string;
  message: string;
  createdAt: string;
}

export interface DemoEpisode {
  episode: number;
  title: string;
  publishedAt: string;
  wordCount: number;
  hearts: number;
  paragraphs: string[];
  authorNote: string;
  comments: DemoComment[];
}

export interface DemoGarageNote {
  id: string;
  category: Extract<CategorySlug, "idea" | "location" | "memo">;
  title: string;
  summary: string;
  detail: string;
  tags: string[];
  place?: string;
}

export interface DemoFeedItem {
  id: string;
  category: CategorySlug;
  title: string;
  excerpt: string;
  href: string;
  updatedAt: string;
  tags: string[];
}

export const DEMO_NOVEL = {
  slug: "sample-novel",
  title: "은하철도의 작은 정비소",
  subtitle: "별빛 노선 제4정비창의 비밀",
  genre: "판타지 · 어드벤처",
  statusLabel: "연재중",
  coverTag: "장편 시리즈 1부",
  synopsis:
    "밤하늘의 궤도를 달리는 낡은 증기기관차들이 마지막으로 들르는 외딴 정비소. 견습 정비사 하루가 멈춰 버린 별빛 시계를 고치면서, 사라진 기관장 할아버지의 항해 일지가 깨어난다.",
  totalHearts: 14,
} as const;

export const DEMO_EPISODES: readonly DemoEpisode[] = [
  {
    episode: 1,
    title: "멈춰 있던 시계가 다시 돌기 시작했다",
    publishedAt: "2026.11.20",
    wordCount: 1480,
    hearts: 6,
    paragraphs: [
      "밤 열한 시가 조금 넘었을 때, 낡은 플랫폼 끝자락의 시계탑에서 오래된 태엽이 풀리는 소리가 났다. 마을 사람들은 모두 그 시계가 십 년 전에 이미 망가졌다고 믿고 있었다.",
      "하루는 작업복 주머니에서 황동 스패너를 꺼내 쥔 채 조심스럽게 철제 사다리를 올랐다. 발끝에 닿는 차가운 금속 위로 은빛 먼지가 눈처럼 내려앉아 있었다.",
      "***",
      "시계 문자판 뒤쪽의 작은 틈을 열자, 그 안에는 톱니바퀴 대신 푸른빛을 띤 유리 구슬 하나가 천천히 회전하고 있었다. 구슬 표면에는 작고 선명한 노선도가 새겨져 있었다.",
      "\"이건…… 할아버지가 말하던 별빛 노선이야.\"",
      "그 순간, 텅 비어 있던 4번 선로 저편에서 묵직한 증기 경적 소리가 밤공기를 가르며 울려 퍼졌다.",
    ],
    authorNote:
      "첫 화를 읽어줘서 고마워! 지난주에 기차역 사진을 보면서 떠올린 장면을 첫 화로 써 봤어.",
    comments: [
      {
        id: "c1-1",
        nickname: "민준",
        message: "오 첫 화 분위기 완전 좋다! 4번 선로에서 뭐가 나오는 건지 궁금해!",
        createdAt: "11.20",
      },
      {
        id: "c1-2",
        nickname: "서연",
        message: "푸른 유리 구슬 설정 너무 멋있어 👍 2화도 빨리 올려줘!",
        createdAt: "11.21",
      },
    ],
  },
  {
    episode: 2,
    title: "4번 선로에 도착한 모래시계 열차",
    publishedAt: "2026.11.23",
    wordCount: 1820,
    hearts: 5,
    paragraphs: [
      "안개 사이로 모습을 드러낸 열차는 일반 객차가 아니었다. 기관차 옆면마다 커다란 놋쇠 모래시계가 매달려 있었고, 모래는 아래가 아니라 위쪽을 향해 거꾸로 떨어지고 있었다.",
      "\"정비소 아이인가? 시간이 다 되기 전에 압력 밸브를 손봐야 해.\"",
      "기관실에서 고글을 밀어 올리며 내려온 사람은 키가 작은 여우 귀 모자를 쓴 차장이었다. 그의 손에는 낡은 노선표와 반짝이는 은화 세 닢이 들려 있었다.",
      "***",
      "하루는 손전등을 입에 물고 기관차 하부로 들어갔다. 배관 이음새마다 별의 재가 굳어 붙어 있었지만, 스패너를 한 바퀴 돌리자 마치 잠에서 깨어나듯 맑은 종소리가 울렸다.",
    ],
    authorNote:
      "모래가 거꾸로 흐르는 열차 아이디어는 독후감 쓰다가 메모해 둔 설정을 꺼내 썼어요.",
    comments: [
      {
        id: "c2-1",
        nickname: "지호",
        message: "모래가 거꾸로 떨어지는 열차 진짜 상상 잘 된다 ㅋㅋㅋ 다음 화 기대!",
        createdAt: "11.24",
      },
    ],
  },
  {
    episode: 3,
    title: "은빛 노선도와 사라진 기관장의 열쇠",
    publishedAt: "2026.11.25",
    wordCount: 2050,
    hearts: 3,
    paragraphs: [
      "수리를 마친 기관차가 다시 증기를 뿜어내자, 차장은 고맙다는 인사와 함께 묵직한 황동 열쇠 하나를 하루의 손바닥 위에 올려놓았다.",
      "\"이 열쇠의 짝을 찾고 싶다면, 다음 보름달이 뜨는 밤 마지막 열차에 타면 돼.\"",
      "열쇠 손잡이 안쪽에는 낯익은 필체로 '제4정비창 · 1998'이라는 글자가 작게 파여 있었다. 할아버지가 작업실 서랍에 늘 숨겨 두던 그 글씨체였다.",
    ],
    authorNote:
      "이제 본격적으로 열차를 타고 떠나는 4화부터가 진짜 시작이야!",
    comments: [
      {
        id: "c3-1",
        nickname: "민준",
        message: "할아버지 열쇠 떡밥 회수 기대된다! 4화 언제 나와?",
        createdAt: "11.25",
      },
    ],
  },
] as const;

export const DEMO_GARAGE_NOTES: readonly DemoGarageNote[] = [
  {
    id: "idea-1",
    category: "idea",
    title: "주인공 '하루' 캐릭터 시트",
    summary: "14살 견습 정비사. 왼쪽 주머니에 항상 할아버지의 황동 스패너를 넣고 다님.",
    detail: "기계 소리를 들으면 고장 난 부위를 직감으로 알아채지만, 사람 앞에서는 수줍음이 많다. 좋아하는 간식은 따뜻한 코코아.",
    tags: ["주인공", "캐릭터", "정비사"],
  },
  {
    id: "idea-2",
    category: "idea",
    title: "별빛 노선 세계관 규칙 3가지",
    summary: "은하철도는 승객의 '기억 무게'만큼 석탄 대신 별가루를 연료로 사용한다.",
    detail: "1) 시간이 거꾸로 흐르는 열차는 정차 시간 10분을 넘기면 안 된다. 2) 열쇠가 없는 승객은 종착역에서 내릴 수 없다. 3) 정비소는 밤 11시에만 열린다.",
    tags: ["세계관", "설정", "은하철도"],
  },
  {
    id: "loc-1",
    category: "location",
    title: "정동진 새벽 기차역 플랫폼",
    summary: "안개 낀 새벽 철길과 노란 가로등 색감이 1화 오프닝 장면과 딱 어울림.",
    detail: "겨울 방학 여행 때 찍은 사진 참고. 바닷바람 소리 때문에 낡은 표지판이 삐걱거리는 디테일을 묘사에 넣기.",
    tags: ["로케사진", "기차역", "새벽"],
    place: "강원도 강릉시 정동진역",
  },
  {
    id: "loc-2",
    category: "location",
    title: "오래된 철도 박물관 증기기관차",
    summary: "검은 철판 리벳과 붉은 바퀴 축, 압력 계기판 클로즈업 자료.",
    detail: "기관차 하부를 수리하는 2화 장면에서 구리 파이프와 증기 밸브 묘사에 참고.",
    tags: ["증기기관차", "소품", "참고사진"],
    place: "의왕 철도박물관",
  },
  {
    id: "memo-1",
    category: "memo",
    title: "밤 기차 소리 표현 메모",
    summary: "\"멀리서 들리는 경적은 마치 커다란 고래가 밤하늘을 향해 인사하는 것 같았다.\"",
    detail: "긴장감이 올라갈 때는 짧은 문장으로 끊고, 풍경을 보여줄 때는 소리/냄새 감각을 하나씩 섞어 쓰자.",
    tags: ["문장메모", "비유"],
  },
  {
    id: "memo-2",
    category: "memo",
    title: "4화에서 꼭 넣을 떡밥 체크",
    summary: "할아버지의 항해 일지 첫 페이지에 적힌 좌표가 '안드로메다 정거장'이라는 사실.",
    detail: "차장이 모자를 벗었을 때 귀 뒤에 작은 나침반 문신이 보인다는 단서도 살짝 비추기.",
    tags: ["플롯", "복선"],
  },
] as const;

export const DEMO_RECENT_FEED: readonly DemoFeedItem[] = [
  {
    id: "feed-1",
    category: "novel",
    title: "3화 · 은빛 노선도와 사라진 기관장의 열쇠",
    excerpt: "열쇠 손잡이 안쪽에는 낯익은 필체로 '제4정비창 · 1998'이라는 글자가 파여 있었다.",
    href: "/novel/sample-novel",
    updatedAt: "방금 전 예시",
    tags: ["은하철도의 작은 정비소", "2,050자"],
  },
  {
    id: "feed-2",
    category: "idea",
    title: "별빛 노선 세계관 규칙 3가지",
    excerpt: "은하철도는 승객의 기억 무게만큼 석탄 대신 별가루를 연료로 사용한다.",
    href: "/idea",
    updatedAt: "2일 전 예시",
    tags: ["세계관", "설정"],
  },
  {
    id: "feed-3",
    category: "location",
    title: "정동진 새벽 기차역 플랫폼",
    excerpt: "안개 낀 새벽 철길과 노란 가로등 색감을 1화 오프닝 장면 묘사에 반영함.",
    href: "/location",
    updatedAt: "4일 전 예시",
    tags: ["강릉", "기차역"],
  },
  {
    id: "feed-4",
    category: "webtoon",
    title: "하루 작업복 & 고글 러프 스케치",
    excerpt: "스패너를 어깨에 걸친 포즈 3종 연습과 기차 창문 구도 콘티.",
    href: "/webtoon",
    updatedAt: "5일 전 예시",
    tags: ["캐릭터시트", "콘티"],
  },
] as const;
