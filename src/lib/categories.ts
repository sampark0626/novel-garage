export type CategorySlug =
  | "novel"
  | "idea"
  | "location"
  | "memo"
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
}

export const CATEGORIES: readonly CategoryInfo[] = [
  {
    slug: "novel",
    label: "연재 소설",
    emoji: "📖",
    description: "회차별로 연재하는 내 소설",
    accentBg: "bg-amber-50",
    accentBorder: "border-amber-200",
    accentText: "text-amber-900",
  },
  {
    slug: "idea",
    label: "창작 아이디어",
    emoji: "💡",
    description: "떠오른 설정·캐릭터·플롯",
    accentBg: "bg-yellow-50",
    accentBorder: "border-yellow-200",
    accentText: "text-yellow-900",
  },
  {
    slug: "location",
    label: "로케 사진",
    emoji: "📷",
    description: "여행·책 속 장면 사진",
    accentBg: "bg-sky-50",
    accentBorder: "border-sky-200",
    accentText: "text-sky-900",
  },
  {
    slug: "memo",
    label: "메모",
    emoji: "📝",
    description: "짧은 생각과 기록",
    accentBg: "bg-stone-100",
    accentBorder: "border-stone-300",
    accentText: "text-stone-900",
  },
  {
    slug: "webtoon",
    label: "웹툰 연습",
    emoji: "🎨",
    description: "그림·콘티 연습장",
    accentBg: "bg-rose-50",
    accentBorder: "border-rose-200",
    accentText: "text-rose-900",
  },
  {
    slug: "review",
    label: "독후감",
    emoji: "📚",
    description: "읽은 책 감상",
    accentBg: "bg-emerald-50",
    accentBorder: "border-emerald-200",
    accentText: "text-emerald-900",
  },
] as const;

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function isValidCategory(slug: string): slug is CategorySlug {
  return CATEGORIES.some((c) => c.slug === slug);
}
