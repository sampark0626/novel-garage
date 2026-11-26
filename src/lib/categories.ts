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
    accentBg: "bg-indigo-50/80",
    accentBorder: "border-indigo-200/80",
    accentText: "text-indigo-950",
    iconBg: "bg-indigo-500",
    badgeClass: "bg-indigo-100 text-indigo-700",
    hoverBorder: "hover:border-indigo-300",
    sampleCount: "1편 · 3화",
  },
  {
    slug: "idea",
    label: "아이디어·메모",
    emoji: "💡",
    description: "떠오른 설정·대사·짧은 문장 조각을 한곳에 모아요",
    accentBg: "bg-amber-50/80",
    accentBorder: "border-amber-200/80",
    accentText: "text-amber-950",
    iconBg: "bg-amber-400",
    badgeClass: "bg-amber-100 text-amber-800",
    hoverBorder: "hover:border-amber-300",
    sampleCount: "예시 9개",
  },
  {
    slug: "location",
    label: "로케 사진",
    emoji: "📷",
    description: "여행길·책 속에서 발견한 장면 사진 모음",
    accentBg: "bg-sky-50/80",
    accentBorder: "border-sky-200/80",
    accentText: "text-sky-950",
    iconBg: "bg-sky-500",
    badgeClass: "bg-sky-100 text-sky-700",
    hoverBorder: "hover:border-sky-300",
    sampleCount: "예시 3장",
  },
  {
    slug: "webtoon",
    label: "웹툰 연습",
    emoji: "🎨",
    description: "캐릭터 스케치·콘티 연습 보관함",
    accentBg: "bg-rose-50/80",
    accentBorder: "border-rose-200/80",
    accentText: "text-rose-950",
    iconBg: "bg-rose-500",
    badgeClass: "bg-rose-100 text-rose-700",
    hoverBorder: "hover:border-rose-300",
    sampleCount: "예시 2장",
  },
  {
    slug: "review",
    label: "독후감",
    emoji: "📚",
    description: "읽은 책에서 얻은 감상과 영감 기록",
    accentBg: "bg-violet-50/80",
    accentBorder: "border-violet-200/80",
    accentText: "text-violet-950",
    iconBg: "bg-violet-500",
    badgeClass: "bg-violet-100 text-violet-700",
    hoverBorder: "hover:border-violet-300",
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
