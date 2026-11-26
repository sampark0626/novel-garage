import { Suspense } from "react";
import { ReadEpisodeClient } from "@/components/ReadEpisodeClient";
import { Card, CardContent } from "@/components/ui/card";

async function ReadEpisodeContent({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}) {
  const { slug, episode } = await params;
  const parsed = Number.parseInt(episode, 10);
  const episodeNumber = Number.isInteger(parsed) && parsed > 0 ? parsed : 1;

  return <ReadEpisodeClient slug={slug} episodeNumber={episodeNumber} />;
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
