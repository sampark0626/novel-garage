"use client";

import {
  ArrowRight,
  BookOpen,
  Eye,
  Image as ImageIcon,
  Layers,
  PenLine,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";
import { getImageUrl, type EntryDTO, type NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function HomeDashboardClient() {
  const [novels, setNovels] = useState<NovelDTO[]>([]);
  const [entries, setEntries] = useState<EntryDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/novels", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { novels: [] }))
        .catch(() => ({ novels: [] })),
      fetch("/api/entries", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { entries: [] }))
        .catch(() => ({ entries: [] })),
    ]).then(([novelRes, entryRes]) => {
      if (!active) return;
      setNovels((novelRes as { novels?: NovelDTO[] }).novels ?? []);
      setEntries((entryRes as { entries?: EntryDTO[] }).entries ?? []);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const primaryNovel = novels[0] ?? null;
  const totalEpisodes = useMemo(
    () => entries.filter((e) => e.category === "novel").length,
    [entries]
  );
  const garageMaterials = useMemo(
    () => entries.filter((e) => e.category !== "novel").length,
    [entries]
  );
  const totalImages = useMemo(
    () =>
      entries.reduce((sum, e) => sum + (e.images?.length ?? 0), 0),
    [entries]
  );

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      const normalized = e.category === "memo" ? "idea" : e.category;
      map.set(normalized, (map.get(normalized) ?? 0) + 1);
    }
    return map;
  }, [entries]);

  const recentFeed = useMemo(() => entries.slice(0, 6), [entries]);
  const novelById = useMemo(() => {
    const map = new Map<number, NovelDTO>();
    for (const n of novels) map.set(n.id, n);
    return map;
  }, [novels]);

  const stats = [
    {
      label: "연재 중인 작품",
      value: loading ? "-" : `${novels.length}편`,
      icon: BookOpen,
      iconBg: "bg-indigo-100 text-indigo-600",
    },
    {
      label: "작성한 회차",
      value: loading ? "-" : `${totalEpisodes}화`,
      icon: PenLine,
      iconBg: "bg-sky-100 text-sky-600",
    },
    {
      label: "창고 재료",
      value: loading ? "-" : `${garageMaterials}개`,
      icon: Layers,
      iconBg: "bg-amber-100 text-amber-600",
    },
    {
      label: "올린 사진·그림",
      value: loading ? "-" : `${totalImages}장`,
      icon: ImageIcon,
      iconBg: "bg-rose-100 text-rose-600",
    },
  ] as const;

  const primaryCoverUrl = getImageUrl(primaryNovel?.coverBlobKey);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-rose-50 p-6 sm:p-8 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-studio-dots opacity-45"
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-center">
          <div className="space-y-4">
            <Badge className="rounded-full bg-white/90 text-indigo-700 border border-indigo-200 px-3 py-1 text-xs font-semibold shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              <span>CREATOR STUDIO · 오늘의 집필</span>
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              오늘도 새로운 장면을 조립해 볼까요?
            </h1>
            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
              떠오른 문장, 여행길 로케 사진, 그림 연습과 독서 기록을 한곳에
              모아 나만의 장편 소설로 완성하고 친구들에게 들려주세요.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href={
                  primaryNovel
                    ? `/novel/${primaryNovel.slug}/write`
                    : "/novel/new"
                }
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "flex-1 sm:flex-none justify-center min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 h-auto font-semibold text-white shadow-sm shadow-indigo-200 hover:opacity-95"
                )}
              >
                <PenLine className="h-4 w-4" />
                <span>
                  {primaryNovel ? "이어서 쓰기" : "첫 소설 시작하기"}
                </span>
              </Link>
              <Link
                href="/novel/new"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "flex-1 sm:flex-none justify-center min-h-11 rounded-xl bg-white/95 border-slate-200 px-4 py-2.5 h-auto font-semibold text-slate-800 hover:bg-white"
                )}
              >
                <span>📖 새 작품 만들기</span>
              </Link>
              <Link
                href={
                  primaryNovel
                    ? `/read/${primaryNovel.slug}`
                    : "/read/sample-novel"
                }
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "w-full sm:w-auto justify-center min-h-11 rounded-xl px-4 py-2.5 h-auto font-semibold text-indigo-700 hover:bg-indigo-50/80"
                )}
              >
                <Eye className="h-4 w-4" />
                <span>
                  {primaryNovel ? "친구 공유 화면" : "예시 독자 화면"}
                </span>
              </Link>
            </div>
          </div>

          {primaryNovel ? (
            <Link
              href={`/novel/${primaryNovel.slug}`}
              className="group block rounded-2xl border border-indigo-200/80 bg-white/95 p-4 shadow-md shadow-indigo-100/60 transition-all hover:-translate-y-0.5 hover:shadow-lg"
            >
              {primaryCoverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={primaryCoverUrl}
                  alt={primaryNovel.title}
                  className="h-32 w-full rounded-xl object-cover border border-slate-100"
                />
              ) : (
                <div className="relative flex h-32 flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-4 text-white">
                  <div className="flex items-center justify-between text-[11px] font-medium text-white/90">
                    <span>대표 연재작</span>
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                      {primaryNovel.totalEpisodes ?? 0}화
                    </span>
                  </div>
                  <div>
                    {primaryNovel.genre && (
                      <p className="text-[11px] text-indigo-100">
                        {primaryNovel.genre}
                      </p>
                    )}
                    <p className="mt-0.5 text-base font-bold leading-snug truncate">
                      {primaryNovel.title}
                    </p>
                  </div>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 truncate">
                  {primaryNovel.title}
                </span>
                <span className="font-semibold text-indigo-600 shrink-0">
                  관리 →
                </span>
              </div>
            </Link>
          ) : (
            <Link
              href="/novel/new"
              className="group block rounded-2xl border border-dashed border-indigo-300 bg-white/90 p-5 text-center space-y-2 hover:border-indigo-400 transition-all"
            >
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-2xl">
                📘
              </span>
              <p className="text-sm font-bold text-slate-900">
                첫 장편 작품을 만들어 보세요
              </p>
              <p className="text-xs text-slate-500">
                작품을 만들면 이곳에 대표 책 카드가 표시됩니다.
              </p>
            </Link>
          )}
        </div>
      </section>

      <section
        aria-label="스튜디오 현황"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="rounded-2xl border border-slate-200/80 bg-white ring-0 shadow-xs"
            >
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {stat.value}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    stat.iconBg
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2
              id="categories-heading"
              className="text-lg font-bold text-slate-900"
            >
              창고 서랍 둘러보기
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              소설 연재부터 아이디어, 로케 사진, 웹툰 연습까지 한곳에 모아보세요.
            </p>
          </div>
          <Badge variant="secondary" className="rounded-full">
            5개 창작 공간
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => {
            const count =
              category.slug === "novel"
                ? novels.length
                : (countByCategory.get(category.slug) ?? 0);
            const countText =
              category.slug === "novel"
                ? `${count}편 · ${totalEpisodes}화`
                : `${count}개`;

            return (
              <Link
                key={category.slug}
                href={`/${category.slug}`}
                className="group"
              >
                <Card
                  className={cn(
                    "h-full rounded-2xl border ring-0 transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md",
                    category.accentBg,
                    category.accentBorder,
                    category.hoverBorder
                  )}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-xl text-xl text-white shadow-xs",
                          category.iconBg
                        )}
                      >
                        {category.emoji}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          category.badgeClass
                        )}
                      >
                        {loading ? "..." : countText}
                      </span>
                    </div>
                    <CardTitle
                      className={cn("mt-3 text-base font-bold", category.accentText)}
                    >
                      {category.label}
                    </CardTitle>
                    <CardDescription className="text-slate-600 leading-relaxed">
                      {category.description}
                    </CardDescription>
                    <div className="pt-2 flex items-center gap-1 text-xs font-semibold text-slate-500 group-hover:text-slate-900 transition-colors">
                      <span>서랍 열기</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="recent-heading"
              className="text-lg font-bold text-slate-900"
            >
              최근 창작 기록
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              최근에 저장하거나 발행한 글·사진·메모가 순서대로 모입니다.
            </p>
          </div>
          <Badge variant="outline" className="rounded-full bg-white text-slate-600">
            {recentFeed.length}건
          </Badge>
        </div>

        {loading ? (
          <Card className="rounded-2xl border border-slate-200 bg-white/70 ring-0">
            <CardContent className="p-8 text-center text-xs text-slate-400">
              최근 기록을 불러오는 중입니다...
            </CardContent>
          </Card>
        ) : recentFeed.length === 0 ? (
          <Card className="rounded-2xl border border-dashed border-slate-300 bg-white/70 ring-0">
            <CardContent className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                아직 저장된 창작 기록이 없습니다.
              </p>
              <p className="text-xs text-slate-500">
                위 창고 서랍이나 `새 작품 만들기`를 눌러 첫 이야기를 시작해
                보세요!
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentFeed.map((item) => {
              const normalizedCat =
                item.category === "memo" ? "idea" : item.category;
              const cat = getCategoryBySlug(normalizedCat);
              const matchedNovel =
                item.novelId !== null ? novelById.get(item.novelId) : undefined;
              const href =
                normalizedCat === "novel" && matchedNovel
                  ? `/novel/${matchedNovel.slug}`
                  : `/${normalizedCat}/${item.id}`;

              return (
                <Link key={item.id} href={href} className="group">
                  <Card className="h-full rounded-2xl border border-slate-200/80 bg-white ring-0 transition-all group-hover:border-indigo-200 group-hover:shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        {cat && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              cat.badgeClass
                            )}
                          >
                            <span>{cat.emoji}</span>
                            <span>{cat.label}</span>
                          </span>
                        )}
                        <span className="text-[11px] text-slate-400">
                          {new Date(item.updatedAt).toLocaleDateString("ko-KR")}
                        </span>
                      </div>
                      <CardTitle className="mt-2 text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                        {item.category === "novel" && item.episode
                          ? `${item.episode}화 · ${item.title}`
                          : item.title}
                      </CardTitle>
                      <CardDescription className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                        {item.content || "(내용 없음)"}
                      </CardDescription>
                    </CardHeader>
                    {item.tags.length > 0 && (
                      <CardContent className="pt-0 flex flex-wrap gap-1.5">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            #{tag}
                          </span>
                        ))}
                      </CardContent>
                    )}
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
