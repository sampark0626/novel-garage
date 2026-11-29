export type CategorySlug =
  | "novel"
  | "idea"
  | "location"
  | "webtoon"
  | "review";

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  emoji: string;
  description: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  iconBg: string;
  badgeClass: string;
  hoverBorder: string;
  sampleCount: string;
}

export const CATEGORIES: readonly CategoryInfo[] = [
  {
    slug: "novel",
    label: "소설 집필실",
    emoji: "📖",
    description: "장편 시리즈를 만들고 회차별로 연재해요",
    accentBg: "bg-white",
    accentBorder: "border-stone-200",
    accentText: "text-stone-900",
    iconBg: "bg-[#1e3a5f]",
    badgeClass: "bg-[#ebf0f5] text-[#1e3a5f]",
    hoverBorder: "hover:border-[#1e3a5f]/45",
    sampleCount: "1편 · 3화",
  },
  {
    slug: "idea",
    label: "아이디어·메모",
    emoji: "💡",
    description: "떠오른 설정·대사·짧은 문장 조각을 한곳에 모아요",
    accentBg: "bg-white",
    accentBorder: "border-stone-200",
    accentText: "text-stone-900",
    iconBg: "bg-stone-800",
    badgeClass: "bg-stone-100 text-stone-700",
    hoverBorder: "hover:border-[#1e3a5f]/45",
    sampleCount: "예시 9개",
  },
  {
    slug: "location",
    label: "로케 사진",
    emoji: "📷",
    description: "여행길·책 속에서 발견한 장면 사진 모음",
    accentBg: "bg-white",
    accentBorder: "border-stone-200",
    accentText: "text-stone-900",
    iconBg: "bg-stone-700",
    badgeClass: "bg-stone-100 text-stone-700",
    hoverBorder: "hover:border-[#1e3a5f]/45",
    sampleCount: "예시 3장",
  },
  {
    slug: "webtoon",
    label: "웹툰 연습",
    emoji: "🎨",
    description: "캐릭터 스케치·콘티 연습 보관함",
    accentBg: "bg-white",
    accentBorder: "border-stone-200",
    accentText: "text-stone-900",
    iconBg: "bg-stone-700",
    badgeClass: "bg-stone-100 text-stone-700",
    hoverBorder: "hover:border-[#1e3a5f]/45",
    sampleCount: "예시 2장",
  },
  {
    slug: "review",
    label: "독후감",
    emoji: "📚",
    description: "읽은 책에서 얻은 감상과 영감 기록",
    accentBg: "bg-white",
    accentBorder: "border-stone-200",
    accentText: "text-stone-900",
    iconBg: "bg-stone-800",
    badgeClass: "bg-stone-100 text-stone-700",
    hoverBorder: "hover:border-[#1e3a5f]/45",
    sampleCount: "예시 2편",
  },
] as const;

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  const normalized = slug === "memo" ? "idea" : slug;
  return CATEGORIES.find((c) => c.slug === normalized);
}

export function isValidCategory(slug: string): slug is CategorySlug {
  return CATEGORIES.some((c) => c.slug === slug);
}
