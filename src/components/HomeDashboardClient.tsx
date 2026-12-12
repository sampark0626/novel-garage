"use client";

import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Camera,
  Eye,
  Grid3x3,
  Lightbulb,
  Palette,
  PenLine,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { getCategoryBySlug } from "@/lib/categories";
import type { EntryDTO, NovelDTO } from "@/lib/types";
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
    () => entries.reduce((sum, e) => sum + (e.images?.length ?? 0), 0),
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

  const drawerRooms = [
    {
      href: "/idea",
      title: "아이디어·메모",
      description: "떠오른 설정, 캐릭터, 대사 조각을 모아둡니다.",
      count: `${countByCategory.get("idea") ?? 0}개`,
      icon: Lightbulb,
    },
    {
      href: "/location",
      title: "로케 사진",
      description: "장면의 배경이 될 공간과 풍경 사진을 모읍니다.",
      count: `${countByCategory.get("location") ?? 0}개`,
      icon: Camera,
    },
    {
      href: "/webtoon",
      title: "웹툰 연습",
      description: "캐릭터 스케치와 콘티 연습 기록을 보관합니다.",
      count: `${countByCategory.get("webtoon") ?? 0}개`,
      icon: Palette,
    },
    {
      href: "/review",
      title: "독후감",
      description: "읽은 책에서 얻은 감상과 영감을 정리합니다.",
      count: `${countByCategory.get("review") ?? 0}편`,
      icon: BookMarked,
    },
  ] as const;

  return (
    <div className="space-y-10">
      <section className="border-b border-stone-200 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 items-center">
          <div className="space-y-4">
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
              준선이의 소설 집필실
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-stone-600">
              장편 소설을 집필하고 아이디어·로케 사진·웹툰 연습·독후감을 한곳에서
              꺼내 쓰는 창작 공간입니다.
            </p>
            <p className="text-[13px] font-medium text-stone-500 tabular-nums">
              {loading
                ? "집필실 기록을 불러오는 중..."
                : `연재 작품 ${novels.length}편 · 회차 ${totalEpisodes}화 · 창고 자료 ${garageMaterials}개 · 사진·그림 ${totalImages}장`}
            </p>
            <div className="pt-1">
              <Link
                href={
                  primaryNovel
                    ? `/novel/${primaryNovel.slug}/write`
                    : "/novel/new"
                }
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-11 rounded-xl bg-[#1e3a5f] px-5 py-2.5 h-auto text-sm font-semibold text-white hover:bg-[#162c49] transition-colors duration-200"
                )}
              >
                <PenLine className="h-4 w-4" />
                <span>
                  {primaryNovel
                    ? `${primaryNovel.title} 이어서 쓰기`
                    : "첫 소설 시작하기"}
                </span>
              </Link>
            </div>
          </div>

          <div className="hidden sm:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/studio-desk-sketch.png"
              alt="준선이의 소설 집필실 책상 스케치"
              className="w-full max-w-md mx-auto aspect-video object-contain mix-blend-multiply"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="rooms-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2
              id="rooms-heading"
              className="font-serif text-xl font-bold tracking-tight text-stone-900"
            >
              집필실 공간 들어가기
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              원하는 공간으로 바로 이동해 집필하거나 창고 재료를 정리하세요.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link
            href="/novel"
            className="group rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#1e3a5f]/50 transition-colors duration-200"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ebf0f5] text-[#1e3a5f]">
                  <BookOpen className="h-4.5 w-4.5" />
                </span>
                <span className="text-[13px] font-semibold text-stone-500 tabular-nums">
                  {loading ? "-" : `${novels.length}편 · ${totalEpisodes}화`}
                </span>
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                  소설 집필실
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  {primaryNovel
                    ? `${primaryNovel.title}${primaryNovel.authorName ? ` · 지은이 ${primaryNovel.authorName}` : ""}`
                    : "새 장편 시리즈를 만들고 회차를 연재합니다."}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[13px] font-semibold text-[#1e3a5f]">
              <span>책장 열기</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </div>
          </Link>

          {drawerRooms.map((room) => {
            const Icon = room.icon;
            return (
              <Link
                key={room.href}
                href={room.href}
                className="group rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#1e3a5f]/50 transition-colors duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-700 group-hover:bg-[#ebf0f5] group-hover:text-[#1e3a5f] transition-colors">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="text-[13px] font-semibold text-stone-500 tabular-nums">
                      {loading ? "-" : room.count}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                      {room.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-stone-600">
                      {room.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[13px] font-semibold text-stone-700 group-hover:text-[#1e3a5f] transition-colors">
                  <span>들어가기</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}

          <div className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                  <Eye className="h-4.5 w-4.5" />
                </span>
                <span className="text-[13px] font-semibold text-stone-500">
                  공유·관리
                </span>
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">
                  독자 서재 · 친구 승인
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  친구에게 보이는 독자 서재를 확인하거나 새 친구를 승인합니다.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[13px] font-semibold">
              <Link
                href="/read"
                className="inline-flex items-center gap-1 text-[#1e3a5f] hover:underline"
              >
                <span>독자 서재</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/members"
                className="inline-flex items-center gap-1 text-stone-600 hover:text-stone-900 hover:underline"
              >
                <span>친구 승인 관리</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <Link
            href="/manuscript"
            className="group sm:col-span-2 lg:col-span-3 rounded-2xl border border-stone-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#1e3a5f]/50 transition-colors duration-200"
          >
            <div className="flex items-start gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white">
                <Grid3x3 className="h-4.5 w-4.5" />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-stone-500">
                  문학상 · 공모전 준비
                </p>
                <h3 className="text-base font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                  원고지 변환실
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600">
                  응모할 글을 원고지 쓰는 법에 맞춰 옮기고, 200자·400자 원고지
                  몇 매인지 미리 확인한 뒤 인쇄하거나 PDF로 저장합니다.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#1e3a5f]">
              <span>원고지로 바꾸기</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </div>
          </Link>
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2
              id="recent-heading"
              className="font-serif text-xl font-bold tracking-tight text-stone-900"
            >
              최근 기록
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              최근에 작성하거나 저장한 글·사진·메모 목록입니다.
            </p>
          </div>
          <span className="text-[13px] font-medium text-stone-500 tabular-nums">
            {recentFeed.length}건
          </span>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
            최근 기록을 불러오는 중입니다...
          </div>
        ) : recentFeed.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center space-y-2">
            <p className="text-base font-semibold text-stone-900">
              아직 저장된 창작 기록이 없습니다
            </p>
            <p className="text-sm text-stone-600">
              위 공간에서 첫 작품이나 아이디어·메모를 남겨 보세요.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white overflow-hidden">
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
                <Link
                  key={item.id}
                  href={href}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 hover:bg-stone-50/80 transition-colors duration-150"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                      <span className="font-semibold text-[#1e3a5f]">
                        {cat?.label ?? normalizedCat}
                      </span>
                      <span className="text-stone-300">·</span>
                      <span className="font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors truncate">
                        {item.category === "novel" && item.episode
                          ? `${item.episode}화 · ${item.title}`
                          : item.title}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600 line-clamp-1">
                      {item.content || "(내용 없음)"}
                    </p>
                  </div>
                  <span className="shrink-0 text-[13px] text-stone-500 tabular-nums">
                    {new Date(item.updatedAt).toLocaleDateString("ko-KR")}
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
