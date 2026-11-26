import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EntryDetailClient } from "@/components/EntryDetailClient";
import { Card, CardContent } from "@/components/ui/card";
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

  return <EntryDetailClient category={category} entryId={id} />;
}

export default function EntryDetailPage({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="max-w-2xl rounded-3xl border border-slate-200 bg-white ring-0">
          <CardContent className="p-8 text-sm text-slate-500">
            기록을 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <EntryDetailContent params={params} />
    </Suspense>
  );
}
