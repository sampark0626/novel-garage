"use client";

import { Eye, PenLine, Settings2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getImageUrl, type NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  ongoing: "연재중",
  completed: "완결",
  hiatus: "휴재",
};

export function NovelBookshelfClient() {
  const [novels, setNovels] = useState<NovelDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/novels")
      .then(async (res) => {
        const data = (await res.json()) as {
          novels?: NovelDTO[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "작품 목록을 불러오지 못했습니다.");
        } else {
          setNovels(data.novels ?? []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("네트워크 오류가 발생했습니다.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[1, 2].map((i) => (
          <Card
            key={i}
            className="h-56 rounded-3xl border border-slate-200 bg-white/70 ring-0 animate-pulse"
          >
            <CardContent className="p-6 text-xs text-slate-400">
              책장을 불러오는 중...
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="rounded-3xl border border-rose-200 bg-rose-50 ring-0">
        <CardContent className="p-6 text-sm text-rose-700">{error}</CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {novels.map((novel) => {
        const coverUrl = getImageUrl(novel.coverBlobKey);
        const totalEps = novel.totalEpisodes ?? 0;
        const publishedEps = novel.publishedEpisodes ?? 0;

        return (
          <Card
            key={novel.id}
            className="rounded-2xl border border-stone-200 bg-white ring-0 overflow-hidden flex flex-col"
          >
            <CardHeader className="pb-3 flex-1">
              <div className="flex items-start gap-4">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt={`${novel.title} 표지`}
                    className="h-36 w-26 shrink-0 rounded-xl object-cover border border-stone-200"
                  />
                ) : (
                  <div className="relative flex h-36 w-26 shrink-0 flex-col justify-between overflow-hidden rounded-xl bg-[#1e3a5f] p-3 text-white">
                    <span className="text-[11px] font-medium text-stone-200">
                      {STATUS_LABELS[novel.status] ?? "연재중"}
                    </span>
                    <div>
                      <p className="font-serif text-xs font-bold leading-snug line-clamp-3">
                        {novel.title}
                      </p>
                      <p className="mt-1 text-[11px] text-stone-200 truncate tabular-nums">
                        {novel.authorName ? `${novel.authorName} · ` : ""}
                        {totalEps}화
                      </p>
                    </div>
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-[13px] font-medium text-stone-500 tabular-nums">
                    {STATUS_LABELS[novel.status] ?? novel.status}
                    {novel.genre ? ` · ${novel.genre}` : ""}
                    {` · 공개 ${publishedEps} / 전체 ${totalEps}화`}
                  </p>
                  <CardTitle className="font-serif text-lg font-bold text-stone-900">
                    {novel.title}
                  </CardTitle>
                  {novel.authorName && (
                    <p className="text-[13px] font-semibold text-[#1e3a5f]">
                      지은이 · {novel.authorName}
                    </p>
                  )}
                  <CardDescription className="line-clamp-3 text-sm leading-relaxed text-stone-600">
                    {novel.synopsis || "작품 소개글이 아직 없습니다."}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-1 pb-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-stone-500">
              <span>공유 주소</span>
              <code className="rounded-lg bg-stone-100 px-2 py-0.5 text-[12px] text-stone-700 truncate max-w-full">
                /read/{novel.slug}
              </code>
            </CardContent>

            <CardFooter className="flex flex-wrap gap-2 bg-stone-50/70 border-t border-stone-200/80">
              <Link
                href={`/novel/${novel.slug}/write`}
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "min-h-9 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
                )}
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>{totalEps + 1}화 쓰기</span>
              </Link>
              <Link
                href={`/novel/${novel.slug}`}
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "min-h-9 rounded-xl bg-white"
                )}
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>작품 관리</span>
              </Link>
              <Link
                href={`/read/${novel.slug}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "min-h-9 rounded-xl text-[#1e3a5f] hover:bg-[#ebf0f5]"
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>친구 공유 화면</span>
              </Link>
            </CardFooter>
          </Card>
        );
      })}

      <Card className="rounded-2xl border border-dashed border-stone-300 bg-white ring-0 flex flex-col justify-center">
        <CardContent className="p-8 text-center space-y-3">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#ebf0f5] text-[#1e3a5f]">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-serif text-base font-bold text-stone-900">
              {novels.length === 0
                ? "첫 장편 소설을 만들어 보세요!"
                : "새 장편 시리즈를 하나 더 시작해 볼까요?"}
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-stone-600">
              작품을 만들면 나만의 공유 링크(`/read/...`)가 생기고, 회차별로
              차곡차곡 연재할 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              href="/novel/new"
              className={cn(
                buttonVariants({ size: "default" }),
                "min-h-10 rounded-xl bg-[#1e3a5f] text-white px-4 font-semibold hover:bg-[#162c49]"
              )}
            >
              + 새 작품 만들기
            </Link>
            {novels.length === 0 && (
              <Link
                href="/read/sample-novel"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "min-h-10 rounded-xl bg-white px-4"
                )}
              >
                예시 작품 구경하기
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
