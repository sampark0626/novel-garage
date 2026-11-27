"use client";

import { ArrowRight, BookOpen, Heart, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyShareLinkButton } from "@/components/CopyShareLinkButton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
      <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-sm text-slate-500">
          작품 정보를 불러오는 중입니다...
        </CardContent>
      </Card>
    );
  }

  if (notFoundErr || (!novel && !useDemo)) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">
            작품을 찾을 수 없습니다
          </p>
          <p className="text-xs text-slate-500">
            공유 주소가 맞는지 다시 확인하거나 작가에게 새 링크를 요청해 주세요.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (useDemo) {
    const latestEpisode = DEMO_EPISODES[DEMO_EPISODES.length - 1];
    return (
      <div className="space-y-6 sm:space-y-8">
        <Card className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-sm overflow-hidden">
          <CardContent className="p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start">
              <div className="relative mx-auto sm:mx-0 flex h-48 w-34 sm:h-52 sm:w-36 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-4 text-white shadow-lg shadow-indigo-200/80">
                <div className="relative pl-1 flex items-center justify-between text-[10px] font-semibold text-indigo-100">
                  <span>{DEMO_NOVEL.coverTag}</span>
                  <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                </div>
                <div className="relative pl-1 space-y-1">
                  <p className="text-[10px] text-sky-100">{DEMO_NOVEL.genre}</p>
                  <p className="text-base font-bold leading-snug">
                    {DEMO_NOVEL.title}
                  </p>
                </div>
              </div>

              <div className="space-y-4 flex-1 min-w-0 w-full text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                  <Badge className="bg-indigo-100 text-indigo-700 font-semibold">
                    {DEMO_NOVEL.statusLabel}
                  </Badge>
                  <Badge variant="outline">{DEMO_NOVEL.genre}</Badge>
                  <Badge variant="secondary">예시 작품 · {DEMO_EPISODES.length}화</Badge>
                  <Badge className="bg-rose-50 text-rose-600 border border-rose-200/70 gap-1">
                    <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                    <span>{DEMO_NOVEL.totalHearts}</span>
                  </Badge>
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    {DEMO_NOVEL.title}
                  </h1>
                  <p className="mt-1 text-xs font-medium text-indigo-600">
                    {DEMO_NOVEL.subtitle}
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-slate-600">
                  {DEMO_NOVEL.synopsis}
                </p>
                <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-1">
                  <Link
                    href={`/read/${slug}/1`}
                    className={cn(
                      buttonVariants({ size: "lg" }),
                      "min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 h-auto font-semibold text-white"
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
          </CardContent>
        </Card>

        <Separator />

        <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900">
                회차 목차
              </CardTitle>
              <CardDescription className="text-xs text-slate-500 mt-0.5">
                예시 작품의 회차 목록입니다.
              </CardDescription>
            </div>
            <Badge variant="outline" className="rounded-full shrink-0">
              {DEMO_EPISODES.length}개 회차
            </Badge>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {DEMO_EPISODES.map((ep) => (
              <Link
                key={ep.episode}
                href={`/read/${slug}/${ep.episode}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 px-4 py-3.5 min-h-14 transition-all hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-indigo-100 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 shrink-0">
                      제 {ep.episode}화
                    </span>
                    <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2 sm:truncate">
                      {ep.title}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>{ep.publishedAt}</span>
                    <span>{ep.wordCount.toLocaleString()}자</span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 shrink-0 text-xs font-semibold text-indigo-600">
                  <span>읽기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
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
      <Card className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-sm overflow-hidden">
        <CardContent className="p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={`${realNovel.title} 표지`}
                className="mx-auto sm:mx-0 h-48 w-34 sm:h-52 sm:w-36 shrink-0 rounded-2xl object-cover border border-slate-200 shadow-lg"
              />
            ) : (
              <div className="relative mx-auto sm:mx-0 flex h-48 w-34 sm:h-52 sm:w-36 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-4 text-white shadow-lg shadow-indigo-200/80">
                <div className="relative pl-1 flex items-center justify-between text-[10px] font-semibold text-indigo-100">
                  <span>{STATUS_LABELS[realNovel.status] ?? "연재중"}</span>
                  <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                </div>
                <div className="relative pl-1 space-y-1">
                  {realNovel.genre && (
                    <p className="text-[10px] text-sky-100">{realNovel.genre}</p>
                  )}
                  <p className="text-base font-bold leading-snug line-clamp-3">
                    {realNovel.title}
                  </p>
                  {realNovel.authorName && (
                    <p className="text-[11px] font-medium text-indigo-100 truncate">
                      ✍️ {realNovel.authorName}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-4 flex-1 min-w-0 w-full text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                <Badge className="bg-indigo-100 text-indigo-700 font-semibold">
                  {STATUS_LABELS[realNovel.status] ?? realNovel.status}
                </Badge>
                {realNovel.genre && (
                  <Badge variant="outline">{realNovel.genre}</Badge>
                )}
                <Badge variant="secondary">총 {episodes.length}화</Badge>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {realNovel.title}
              </h1>

              {realNovel.authorName && (
                <p className="text-sm font-semibold text-indigo-700">
                  ✍️ 지은이 · {realNovel.authorName}
                </p>
              )}

              <p className="text-sm leading-relaxed text-slate-600">
                {realNovel.synopsis || "작품 소개글이 곧 추가됩니다."}
              </p>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-1">
                {episodes.length > 0 && (
                  <>
                    <Link
                      href={`/read/${slug}/${firstEpisodeNum}`}
                      className={cn(
                        buttonVariants({ size: "lg" }),
                        "min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 h-auto font-semibold text-white"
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
        </CardContent>
      </Card>

      <Separator />

      <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg font-bold text-slate-900">
              회차 목차
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              작가가 공개 발행한 회차가 순서대로 표시됩니다.
            </CardDescription>
          </div>
          <Badge variant="outline" className="rounded-full shrink-0">
            {episodes.length}개 회차
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {episodes.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              작가가 곧 첫 번째 회차를 발행할 예정입니다 ✨
            </p>
          ) : (
            episodes.map((ep, index) => {
              const epNum = ep.episode ?? index + 1;
              return (
                <Link
                  key={ep.id}
                  href={`/read/${slug}/${epNum}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 px-4 py-3.5 min-h-14 transition-all hover:border-indigo-200 hover:bg-indigo-50/40"
                >
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-indigo-100 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 shrink-0">
                        제 {epNum}화
                      </span>
                      <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2 sm:truncate">
                        {ep.title}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span>
                        {new Date(ep.updatedAt).toLocaleDateString("ko-KR")}
                      </span>
                      <span>{ep.wordCount.toLocaleString()}자</span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 shrink-0 text-xs font-semibold text-indigo-600">
                    <span>읽기</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
