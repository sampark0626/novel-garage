import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-2xl",
              category.accentBg,
              category.accentBorder
            )}
          >
            {category.emoji}
          </span>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {category.label}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {category.description}
            </p>
          </div>
        </div>

        <Link
          href={`/${category.slug}/new`}
          className={cn(
            buttonVariants({ size: "lg" }),
            "rounded-xl px-4 py-2.5 h-auto font-semibold shadow-sm"
          )}
        >
          <span>+</span>
          <span>새 기록</span>
        </Link>
      </div>

      <Separator />

      <Card className="rounded-2xl border border-dashed border-border bg-card/80 ring-0">
        <CardContent className="p-10 text-center">
          <p className="text-3xl">{category.emoji}</p>
          <h2 className="mt-3 text-base font-semibold text-foreground">
            첫 번째 {category.label} 기록을 남겨보세요
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            현재 화면 골격 단계입니다. DB 연동이 완료되면 이곳에 목록이
            표시됩니다.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href={`/${category.slug}/new`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "rounded-xl bg-background px-4 py-2 h-auto"
              )}
            >
              작성 화면 미리보기
            </Link>
            <Link
              href={`/${category.slug}/sample-1`}
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "rounded-xl px-4 py-2 h-auto text-muted-foreground"
              )}
            >
              상세 화면 미리보기
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
