import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({
    category: category.slug,
  }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#e5dccf] pb-5">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-2xl ${category.accentBg} ${category.accentBorder}`}
          >
            {category.emoji}
          </span>
          <div>
            <h1 className="text-2xl font-bold text-[#231f1b]">
              {category.label}
            </h1>
            <p className="mt-1 text-sm text-[#6f655a]">{category.description}</p>
          </div>
        </div>

        <Link
          href={`/${category.slug}/new`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b85d19] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#9f4f13] transition-colors"
        >
          <span>+</span>
          <span>새 기록</span>
        </Link>
      </div>

      <div className="rounded-2xl border border-dashed border-[#d8cbb9] bg-white/80 p-10 text-center">
        <p className="text-3xl">{category.emoji}</p>
        <h2 className="mt-3 text-base font-semibold text-[#231f1b]">
          첫 번째 {category.label} 기록을 남겨보세요
        </h2>
        <p className="mt-1 text-sm text-[#7c7065]">
          현재 화면 골격 단계입니다. DB 연동이 완료되면 이곳에 목록이 표시됩니다.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href={`/${category.slug}/new`}
            className="rounded-xl border border-[#d8cbb9] bg-[#faf7f2] px-4 py-2 text-sm font-medium text-[#3c342d] hover:bg-[#efe6d8] transition-colors"
          >
            작성 화면 미리보기
          </Link>
          <Link
            href={`/${category.slug}/sample-1`}
            className="rounded-xl border border-transparent px-4 py-2 text-sm font-medium text-[#7c7065] hover:text-[#231f1b] transition-colors"
          >
            상세 화면 미리보기
          </Link>
        </div>
      </div>
    </div>
  );
}
