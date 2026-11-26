import { Suspense } from "react";
import { ReadNovelOverviewClient } from "@/components/ReadNovelOverviewClient";
import { Card, CardContent } from "@/components/ui/card";

async function ReadNovelOverviewContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ReadNovelOverviewClient slug={slug} />;
}

export default function ReadNovelOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
          <CardContent className="p-8 text-sm text-slate-500">
            작품 정보를 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <ReadNovelOverviewContent params={params} />
    </Suspense>
  );
}
