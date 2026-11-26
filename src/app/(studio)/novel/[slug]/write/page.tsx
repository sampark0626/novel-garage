import { Suspense } from "react";
import { NovelWriterWorkspace } from "@/components/NovelWriterWorkspace";
import { Card, CardContent } from "@/components/ui/card";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";

async function NovelWriterContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <NovelWriterWorkspace
      slug={slug}
      novelTitle={DEMO_NOVEL.title}
      nextEpisode={DEMO_EPISODES.length + 1}
    />
  );
}

export default function NovelWriterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
          <CardContent className="p-8 text-sm text-slate-500">
            PC 장편 집필실을 여는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <NovelWriterContent params={params} />
    </Suspense>
  );
}
