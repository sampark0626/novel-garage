"use client";

import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyShareLinkButton } from "@/components/CopyShareLinkButton";
import { buttonVariants } from "@/components/ui/button";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";
import { getImageUrl, type EntryDTO, type NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  ongoing: "연재중",
  completed: "완결",
  hiatus: "휴재",
};

export function ReadNovelOverviewClient({ slug }: { slug: string }) {
  const [novel, setNovel] = useState<NovelDTO | null>(null);
  const [episodes, setEpisodes] = useState<EntryDTO[]>([]);
  const [useDemo, setUseDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState(false);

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
          setNovel(data.novel);
          setEpisodes(
            (data.episodes ?? []).filter((e) => e.status === "published")
          );
        } else if (slug === "sample-novel") {
          setUseDemo(true);
        } else {
          setNotFoundErr(true);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        if (slug === "sample-novel") {
          setUseDemo(true);
        } else {
          setNotFoundErr(true);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-sm text-stone-500">
        작품 정보를 불러오는 중입니다...
      </div>
    );
  }

  if (notFoundErr || (!novel && !useDemo)) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-4">
        <p className="text-base font-bold text-stone-900">
          작품을 찾을 수 없습니다
        </p>
        <p className="text-sm text-stone-600">
          공유 주소가 맞는지 다시 확인하거나 독자 서재에서 작품을 골라 보세요.
        </p>
        <Link
          href="/read"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "rounded-xl bg-white"
          )}
        >
          ← 다른 작품 고르기
        </Link>
      </div>
    );
  }

  if (useDemo) {
    const latestEpisode = DEMO_EPISODES[DEMO_EPISODES.length - 1];
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <Link
            href="/read"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-stone-600 hover:text-[#1e3a5f] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>다른 작품 고르기</span>
          </Link>
        </div>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <div className="mx-auto sm:mx-0 flex h-48 w-36 shrink-0 flex-col justify-between rounded-xl bg-[#1e3a5f] p-4 text-white">
              <span className="text-[11px] font-medium text-stone-200">
                {DEMO_NOVEL.coverTag}
              </span>
              <div className="space-y-1">
                <p className="text-[11px] text-stone-300">{DEMO_NOVEL.genre}</p>
                <p className="font-serif text-base font-bold leading-snug">
                  {DEMO_NOVEL.title}
                </p>
              </div>
            </div>

            <div className="space-y-4 flex-1 min-w-0 w-full text-center sm:text-left">
              <p className="text-[13px] font-semibold text-stone-500 tabular-nums">
                {DEMO_NOVEL.statusLabel} · {DEMO_NOVEL.genre} · 예시{" "}
                {DEMO_EPISODES.length}화
              </p>

              <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                  {DEMO_NOVEL.title}
                </h1>
                <p className="mt-1.5 text-sm font-medium text-[#1e3a5f]">
                  {DEMO_NOVEL.subtitle}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-stone-600">
                {DEMO_NOVEL.synopsis}
              </p>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-1">
                <Link
                  href={`/read/${slug}/1`}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "min-h-11 rounded-xl bg-[#1e3a5f] px-5 py-2.5 h-auto font-semibold text-white hover:bg-[#162c49] transition-colors"
                  )}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>1화부터 읽기</span>
                </Link>
                <Link
                  href={`/read/${slug}/${latestEpisode.episode}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "min-h-11 rounded-xl bg-white px-4 py-2.5 h-auto font-semibold"
                  )}
                >
                  <span>최신화 ({latestEpisode.episode}화) 읽기</span>
                </Link>
                <CopyShareLinkButton
                  path={`/read/${slug}`}
                  className="min-h-11 w-full sm:w-auto"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-xl font-bold text-stone-900">
              회차 목차
            </h2>
            <span className="text-[13px] font-medium text-stone-500 tabular-nums">
              {DEMO_EPISODES.length}개 회차
            </span>
          </div>

          <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white overflow-hidden">
            {DEMO_EPISODES.map((ep) => (
              <Link
                key={ep.episode}
                href={`/read/${slug}/${ep.episode}`}
                className="group flex items-center justify-between gap-3 px-5 py-4 min-h-14 hover:bg-stone-50 transition-colors"
              >
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-bold text-[#1e3a5f] tabular-nums shrink-0">
                      제 {ep.episode}화
                    </span>
                    <span className="text-sm font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors line-clamp-2 sm:truncate">
                      {ep.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[13px] text-stone-500 tabular-nums">
                    <span>{ep.publishedAt}</span>
                    <span>{ep.wordCount.toLocaleString()}자</span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 shrink-0 text-[13px] font-semibold text-[#1e3a5f]">
                  <span>읽기</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const realNovel = novel!;
  const coverUrl = getImageUrl(realNovel.coverBlobKey);
  const firstEpisodeNum = episodes[0]?.episode ?? 1;
  const latestEpisodeNum =
    episodes[episodes.length - 1]?.episode ?? episodes.length;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <Link
          href="/read"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-stone-600 hover:text-[#1e3a5f] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>다른 작품 고르기</span>
        </Link>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
          {coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt={`${realNovel.title} 표지`}
              className="mx-auto sm:mx-0 h-48 w-36 shrink-0 rounded-xl object-cover border border-stone-200"
            />
          ) : (
            <div className="mx-auto sm:mx-0 flex h-48 w-36 shrink-0 flex-col justify-between rounded-xl bg-[#1e3a5f] p-4 text-white">
              <span className="text-[11px] font-medium text-stone-200">
                {STATUS_LABELS[realNovel.status] ?? "연재중"}
              </span>
              <div className="space-y-1">
                {realNovel.genre && (
                  <p className="text-[11px] text-stone-300">{realNovel.genre}</p>
                )}
                <p className="font-serif text-base font-bold leading-snug line-clamp-3">
                  {realNovel.title}
                </p>
                {realNovel.authorName && (
                  <p className="text-[11px] font-medium text-stone-200 truncate">
                    {realNovel.authorName}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-4 flex-1 min-w-0 w-full text-center sm:text-left">
            <p className="text-[13px] font-semibold text-stone-500 tabular-nums">
              {STATUS_LABELS[realNovel.status] ?? realNovel.status}
              {realNovel.genre ? ` · ${realNovel.genre}` : ""}
              {` · 총 ${episodes.length}화`}
            </p>

            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
                {realNovel.title}
              </h1>
              {realNovel.authorName && (
                <p className="mt-1.5 text-sm font-semibold text-[#1e3a5f]">
                  지은이 · {realNovel.authorName}
                </p>
              )}
            </div>

            <p className="text-sm leading-relaxed text-stone-600">
              {realNovel.synopsis || "작품 소개글이 곧 추가됩니다."}
            </p>

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-1">
              {episodes.length > 0 && (
                <>
                  <Link
                    href={`/read/${slug}/${firstEpisodeNum}`}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "min-h-11 rounded-xl bg-[#1e3a5f] px-5 py-2.5 h-auto font-semibold text-white hover:bg-[#162c49] transition-colors"
                    )}
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>1화부터 읽기</span>
                  </Link>
                  {episodes.length > 1 && (
                    <Link
                      href={`/read/${slug}/${latestEpisodeNum}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "min-h-11 rounded-xl bg-white px-4 py-2.5 h-auto font-semibold"
                      )}
                    >
                      <span>최신화 ({latestEpisodeNum}화) 읽기</span>
                    </Link>
                  )}
                </>
              )}
              <CopyShareLinkButton
                path={`/read/${slug}`}
                className="min-h-11 w-full sm:w-auto"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-stone-900">
              회차 목차
            </h2>
            <p className="text-[13px] text-stone-500 mt-0.5">
              작가가 공개 발행한 회차가 순서대로 표시됩니다.
            </p>
          </div>
          <span className="text-[13px] font-medium text-stone-500 tabular-nums shrink-0">
            {episodes.length}개 회차
          </span>
        </div>

        {episodes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            작가가 곧 첫 번째 회차를 발행할 예정입니다.
          </p>
        ) : (
          <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white overflow-hidden">
            {episodes.map((ep, index) => {
              const epNum = ep.episode ?? index + 1;
              const epCoverUrl = getImageUrl(ep.coverBlobKey);
              return (
                <Link
                  key={ep.id}
                  href={`/read/${slug}/${epNum}`}
                  className="group flex items-center justify-between gap-3 px-5 py-4 min-h-14 hover:bg-stone-50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {epCoverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={epCoverUrl}
                        alt={`제 ${epNum}화 표지`}
                        className="w-24 sm:w-28 aspect-video shrink-0 rounded-lg object-cover border border-stone-200"
                      />
                    )}
                    <div className="min-w-0 space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-bold text-[#1e3a5f] tabular-nums shrink-0">
                          제 {epNum}화
                        </span>
                        <span className="text-sm font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors line-clamp-2 sm:truncate">
                          {ep.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[13px] text-stone-500 tabular-nums">
                        <span>
                          {new Date(ep.updatedAt).toLocaleDateString("ko-KR")}
                        </span>
                        <span>{ep.wordCount.toLocaleString()}자</span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 shrink-0 text-[13px] font-semibold text-[#1e3a5f]">
                    <span>읽기</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
