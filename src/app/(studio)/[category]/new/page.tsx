import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryEntryForm } from "@/components/CategoryEntryForm";
import { Separator } from "@/components/ui/separator";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";

export function generateStaticParams() {
  return CATEGORIES.filter((category) => category.slug !== "novel").map(
    (category) => ({
      category: category.slug,
    })
  );
}

export default async function NewCategoryEntryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category || category.slug === "novel") {
    notFound();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{category.emoji}</span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              새 {category.label} 기록
            </h1>
            <p className="text-xs text-slate-500">{category.description}</p>
          </div>
        </div>
        <Link
          href={`/${category.slug}`}
          className="text-sm font-medium text-slate-500 hover:text-slate-900 shrink-0"
        >
          ← 목록으로
        </Link>
      </div>

      <Separator />

      <CategoryEntryForm category={category} />
    </div>
  );
}
