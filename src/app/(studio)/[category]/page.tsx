import { Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryListClient } from "@/components/CategoryListClient";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return CATEGORIES.filter((category) => category.slug !== "novel").map(
    (category) => ({
      category: category.slug,
    })
  );
}

export default async function CategoryPage({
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl text-white shadow-xs",
              category.iconBg
            )}
          >
            {category.emoji}
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {category.label}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {category.description}
            </p>
          </div>
        </div>

        <Link
          href={`/${category.slug}/new`}
          className={cn(
            buttonVariants({ size: "lg" }),
            "min-h-11 rounded-xl bg-indigo-600 px-4 py-2.5 h-auto font-semibold text-white shadow-sm hover:bg-indigo-700"
          )}
        >
          <Plus className="h-4 w-4" />
          <span>새 기록</span>
        </Link>
      </div>

      <Separator />

      <CategoryListClient category={category} />
    </div>
  );
}
