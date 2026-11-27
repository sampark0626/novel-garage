"use client";

import { Eye, PenLine, Settings2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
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
            className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-sm overflow-hidden flex flex-col"
          >
            <CardHeader className="pb-3 flex-1">
              <div className="flex items-start gap-4">
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt={`${novel.title} 표지`}
                    className="h-36 w-26 shrink-0 rounded-2xl object-cover border border-slate-200 shadow-sm"
                  />
                ) : (
                  <div className="relative flex h-36 w-26 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-3 text-white shadow-md shadow-indigo-200/70">
                    <span className="text-[10px] font-semibold text-indigo-100">
                      {STATUS_LABELS[novel.status] ?? "연재중"}
                    </span>
                    <div>
                      <p className="text-xs font-bold leading-snug line-clamp-3">
                        {novel.title}
                      </p>
                      <p className="mt-1 text-[10px] text-indigo-100 truncate">
                        {novel.authorName ? `${novel.authorName} · ` : ""}
                        {totalEps}화
                      </p>
                    </div>
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge className="bg-indigo-100 text-indigo-700">
                      {STATUS_LABELS[novel.status] ?? novel.status}
                    </Badge>
                    {novel.genre && (
                      <Badge variant="outline">{novel.genre}</Badge>
                    )}
                    <Badge variant="secondary">
                      공개 {publishedEps} / 전체 {totalEps}화
                    </Badge>
                  </div>
                  <CardTitle className="text-lg font-bold text-slate-900">
                    {novel.title}
                  </CardTitle>
                  {novel.authorName && (
                    <p className="text-xs font-semibold text-indigo-700">
                      ✍️ 지은이 · {novel.authorName}
                    </p>
                  )}
                  <CardDescription className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                    {novel.synopsis || "작품 소개글이 아직 없습니다."}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-1 pb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>공유 주소</span>
              <code className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 truncate max-w-full">
                /read/{novel.slug}
              </code>
            </CardContent>

            <CardFooter className="flex flex-wrap gap-2 bg-slate-50/80 border-t border-slate-100">
              <Link
                href={`/novel/${novel.slug}/write`}
                className={cn(
                  buttonVariants({ size: "sm" }),
                  "min-h-9 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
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
                  "min-h-9 rounded-xl text-indigo-700 hover:bg-indigo-50"
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>친구 공유 화면</span>
              </Link>
            </CardFooter>
          </Card>
        );
      })}

      <Card className="rounded-3xl border border-dashed border-slate-300 bg-white/70 ring-0 flex flex-col justify-center">
        <CardContent className="p-8 text-center space-y-3">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Sparkles className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {novels.length === 0
                ? "첫 장편 소설을 만들어 보세요!"
                : "새 장편 시리즈를 하나 더 시작해 볼까요?"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              작품을 만들면 나만의 공유 링크(`/read/...`)가 생기고, 회차별로
              차곡차곡 연재할 수 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Link
              href="/novel/new"
              className={cn(
                buttonVariants({ size: "default" }),
                "min-h-10 rounded-xl bg-indigo-600 text-white px-4 font-semibold"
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
