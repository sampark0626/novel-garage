import { Suspense } from "react";
import { ReaderEpisodeView } from "@/components/ReaderEpisodeView";
import { Card, CardContent } from "@/components/ui/card";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";

async function ReadEpisodeContent({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}) {
  const { slug, episode } = await params;
  const parsed = Number.parseInt(episode, 10);
  const matched =
    DEMO_EPISODES.find((ep) => ep.episode === parsed) ?? DEMO_EPISODES[0];

  return (
    <ReaderEpisodeView
      slug={slug}
      novelTitle={DEMO_NOVEL.title}
      episode={matched}
      totalEpisodes={DEMO_EPISODES.length}
    />
  );
}

export default function ReadEpisodePage({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
          <CardContent className="p-8 text-sm text-slate-500">
            회차를 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <ReadEpisodeContent params={params} />
    </Suspense>
  );
}
