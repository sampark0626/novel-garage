"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReaderEpisodeView } from "@/components/ReaderEpisodeView";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DEMO_EPISODES, DEMO_NOVEL, type DemoEpisode } from "@/lib/demo-data";
import { getImageUrl, type EntryDTO, type NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ReadEpisodeClient({
  slug,
  episodeNumber,
}: {
  slug: string;
  episodeNumber: number;
}) {
  const [novelTitle, setNovelTitle] = useState<string>("");
  const [novelAuthorName, setNovelAuthorName] = useState<string | null>(null);
  const [episodeCoverUrl, setEpisodeCoverUrl] = useState<string | null>(null);
  const [episodeView, setEpisodeView] = useState<DemoEpisode | null>(null);
  const [totalEpisodes, setTotalEpisodes] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [emptyErr, setEmptyErr] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`/api/novels?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as {
          novel?: NovelDTO;
          episodes?: EntryDTO[];
        };
        if (!active) return;

        if (res.ok && data.novel) {
          const published = (data.episodes ?? []).filter(
            (ep) => ep.status === "published"
          );
          if (published.length === 0) {
            setEmptyErr("아직 공개된 회차가 없습니다.");
            setNovelTitle(data.novel.title);
            setNovelAuthorName(data.novel.authorName ?? null);
          } else {
            const matched =
              published.find((ep) => ep.episode === episodeNumber) ??
              published[0];
            const paragraphs = matched.content
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean);
            setNovelTitle(data.novel.title);
            setNovelAuthorName(data.novel.authorName ?? null);
            setEpisodeCoverUrl(getImageUrl(matched.coverBlobKey));
            setTotalEpisodes(published.length);

            void fetch("/api/ip/read-log", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                novelId: data.novel.id,
                entryId: matched.id,
                episodeNumber: matched.episode ?? episodeNumber,
              }),
            }).catch(() => {
              // Ignore silent read-log failure
            });
            setEpisodeView({
              episode: matched.episode ?? 1,
              title: matched.title,
              publishedAt: new Date(matched.updatedAt).toLocaleDateString(
                "ko-KR"
              ),
              wordCount: matched.wordCount,
              hearts: 0,
              paragraphs:
                paragraphs.length > 0
                  ? paragraphs
                  : ["(본문 내용이 아직 없습니다.)"],
              authorNote:
                matched.authorNote ?? "읽어주셔서 감사합니다! 다음 화도 기대해 주세요.",
              comments: [],
            });
          }
        } else if (slug === "sample-novel") {
          const matchedDemo =
            DEMO_EPISODES.find((ep) => ep.episode === episodeNumber) ??
            DEMO_EPISODES[0];
          setNovelTitle(DEMO_NOVEL.title);
          setTotalEpisodes(DEMO_EPISODES.length);
          setEpisodeView(matchedDemo);
        } else {
          setEmptyErr("작품을 찾을 수 없습니다.");
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        if (slug === "sample-novel") {
          const matchedDemo =
            DEMO_EPISODES.find((ep) => ep.episode === episodeNumber) ??
            DEMO_EPISODES[0];
          setNovelTitle(DEMO_NOVEL.title);
          setTotalEpisodes(DEMO_EPISODES.length);
          setEpisodeView(matchedDemo);
        } else {
          setEmptyErr("회차를 불러오지 못했습니다.");
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, episodeNumber]);

  if (loading) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-sm text-slate-500">
          회차를 불러오는 중입니다...
        </CardContent>
      </Card>
    );
  }

  if (emptyErr || !episodeView) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            {emptyErr ?? "회차를 찾을 수 없습니다."}
          </p>
          <Link
            href={`/read/${slug}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-xl"
            )}
          >
            ← 작품 목차로 돌아가기
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <ReaderEpisodeView
      slug={slug}
      novelTitle={novelTitle}
      authorName={novelAuthorName}
      coverUrl={episodeCoverUrl}
      episode={episodeView}
      totalEpisodes={totalEpisodes}
    />
  );
}
