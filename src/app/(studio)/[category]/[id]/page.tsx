import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getCategoryBySlug } from "@/lib/categories";

async function EntryDetailContent({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  const { category: slug, id } = await params;
  const category = getCategoryBySlug(slug);

  if (!category || category.slug === "novel") {
    notFound();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{category.emoji}</span>
          <span>{category.label}</span>
          <span>/</span>
          <span className="font-mono text-xs">#{id}</span>
        </div>
        <Link
          href={`/${category.slug}`}
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          ← 목록으로
        </Link>
      </div>

      <Separator />

      <Card className="rounded-2xl border border-border bg-card p-2 sm:p-4 ring-0 shadow-sm">
        <CardHeader>
          <Badge variant="secondary">상세 페이지 골격</Badge>
          <CardTitle className="mt-2 text-2xl font-bold">
            기록 상세 보기 (#{id})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">
            데이터베이스 연동이 완료되면 이 화면에서{" "}
            <strong className="text-foreground">{category.label}</strong> 기록의
            본문, 태그, 첨부 이미지 등을 읽고 수정할 수 있습니다.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function EntryDetailPlaceholderPage({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="max-w-2xl rounded-2xl border border-border bg-card ring-0">
          <CardContent className="p-8 text-sm text-muted-foreground">
            기록을 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <EntryDetailContent params={params} />
    </Suspense>
  );
}
