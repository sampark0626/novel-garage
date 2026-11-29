"use client";

import { ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";
import { getImageUrl, type NovelDTO } from "@/lib/types";

const STATUS_LABELS: Record<string, string> = {
  ongoing: "연재중",
  completed: "완결",
  hiatus: "휴재",
};

export function ReadLibraryClient() {
  const [novels, setNovels] = useState<NovelDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/novels", { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as { novels?: NovelDTO[] };
        if (!active) return;
        if (res.ok && data.novels) {
          setNovels(data.novels);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8">
      <section className="border-b border-stone-200 pb-7">
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-6 items-center">
          <div className="space-y-2.5">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
              준선이의 독자 서재
            </h1>
            <p className="text-[15px] leading-relaxed text-stone-600">
              읽고 싶은 작품을 골라 편하게 감상하고 응원 한마디를 남겨 주세요.
            </p>
          </div>
          <div className="hidden md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/studio-desk-sketch.png"
              alt="소설 서재 책상 스케치"
              className="w-full max-w-xs ml-auto aspect-video object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-500"
            >
              서재 목록을 불러오는 중입니다...
            </div>
          ))}
        </div>
      ) : novels.length === 0 ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
            <div className="space-y-2">
              <p className="text-[13px] font-semibold text-[#1e3a5f] tabular-nums">
                {DEMO_NOVEL.statusLabel} · {DEMO_NOVEL.genre} · 예시{" "}
                {DEMO_EPISODES.length}화
              </p>
              <h2 className="font-serif text-xl font-bold text-stone-900">
                {DEMO_NOVEL.title}
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 max-w-lg">
                {DEMO_NOVEL.synopsis}
              </p>
            </div>
            <Link
              href="/read/sample-novel"
              className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#1e3a5f] px-5 py-3 text-sm font-semibold text-white hover:bg-[#162c49] transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              <span>예시 작품 읽기</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {novels.map((novel) => {
            const coverUrl = getImageUrl(novel.coverBlobKey);
            const publishedEps = novel.publishedEpisodes ?? 0;

            return (
              <Link
                key={novel.id}
                href={`/read/${novel.slug}`}
                className="group rounded-2xl border border-stone-200 bg-white p-5 flex gap-4 hover:border-[#1e3a5f]/50 transition-colors duration-200"
              >
                {coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverUrl}
                    alt={`${novel.title} 표지`}
                    className="h-32 w-24 shrink-0 rounded-xl object-cover border border-stone-200"
                  />
                ) : (
                  <div className="flex h-32 w-24 shrink-0 flex-col justify-between rounded-xl bg-[#1e3a5f] p-3 text-white">
                    <span className="text-[11px] font-medium text-stone-200">
                      {STATUS_LABELS[novel.status] ?? "연재중"}
                    </span>
                    <div>
                      <p className="font-serif text-sm font-bold leading-snug line-clamp-3">
                        {novel.title}
                      </p>
                      {novel.authorName && (
                        <p className="mt-1 text-[11px] text-stone-200 truncate">
                          {novel.authorName}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="min-w-0 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="text-[13px] font-medium text-stone-500 tabular-nums">
                      {STATUS_LABELS[novel.status] ?? novel.status}
                      {novel.genre ? ` · ${novel.genre}` : ""}
                      {` · 공개 ${publishedEps}화`}
                    </p>
                    <h2 className="font-serif text-lg font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors line-clamp-2">
                      {novel.title}
                    </h2>
                    {novel.authorName && (
                      <p className="text-[13px] font-semibold text-[#1e3a5f]">
                        지은이 · {novel.authorName}
                      </p>
                    )}
                    <p className="text-sm text-stone-600 line-clamp-2 leading-relaxed">
                      {novel.synopsis || "작품 소개글이 곧 추가됩니다."}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1e3a5f]">
                    <span>작품 보기</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
