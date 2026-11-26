"use client";

import { ArrowRight, BookOpen, MapPin, Search } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import type { CategoryInfo } from "@/lib/categories";
import { getImageUrl, type EntryDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryListClient({ category }: { category: CategoryInfo }) {
  const [entries, setEntries] = useState<EntryDTO[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/entries?category=${category.slug}`, { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as {
          entries?: EntryDTO[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "목록을 불러오지 못했습니다.");
        } else {
          setEntries(data.entries ?? []);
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
  }, [category.slug]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.content.toLowerCase().includes(q) ||
        (e.bookTitle?.toLowerCase().includes(q) ?? false) ||
        (e.bookAuthor?.toLowerCase().includes(q) ?? false) ||
        e.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [entries, query]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <Card
            key={i}
            className="h-40 rounded-2xl border border-slate-200 bg-white/70 ring-0 animate-pulse"
          >
            <CardContent className="p-6 text-xs text-slate-400">
              불러오는 중...
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card className="rounded-2xl border border-rose-200 bg-rose-50 ring-0">
        <CardContent className="p-6 text-sm text-rose-700">{error}</CardContent>
      </Card>
    );
  }

  if (entries.length === 0) {
    return (
      <Card className="rounded-3xl border border-dashed border-slate-300 bg-white/80 ring-0">
        <CardContent className="p-10 text-center space-y-3">
          <p className="text-3xl">{category.emoji}</p>
          <h2 className="text-base font-bold text-slate-900">
            첫 번째 {category.label} 기록을 남겨보세요
          </h2>
          <p className="text-xs text-slate-500">
            소설을 쓰다가 꺼내 볼 수 있도록 떠오른 생각이나 사진, 연습 그림을
            바로 저장해 보세요.
          </p>
          <div className="pt-1">
            <Link
              href={`/${category.slug}/new`}
              className={cn(
                buttonVariants({ size: "default" }),
                "min-h-10 rounded-xl bg-indigo-600 text-white px-5 font-semibold"
              )}
            >
              + 새 {category.label} 쓰기
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="제목, 내용, 태그로 검색..."
          className="h-10 rounded-xl bg-white pl-9 text-base sm:text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-slate-200 bg-white/70 ring-0">
          <CardContent className="p-8 text-center text-xs text-slate-500">
            검색 결과에 맞는 기록이 없습니다.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((entry) => {
            const firstImg = entry.images?.[0];
            const imgUrl = getImageUrl(firstImg?.blobKey);

            return (
              <Link
                key={entry.id}
                href={`/${category.slug}/${entry.id}`}
                className="group"
              >
                <Card className="h-full rounded-2xl border border-slate-200/80 bg-white ring-0 transition-all group-hover:-translate-y-0.5 group-hover:border-indigo-200 group-hover:shadow-md overflow-hidden">
                  {imgUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imgUrl}
                      alt={entry.title}
                      className="h-44 w-full object-cover border-b border-slate-100"
                    />
                  )}
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>
                        {new Date(entry.updatedAt).toLocaleDateString("ko-KR")}
                      </span>
                      <span className="inline-flex items-center gap-1 text-indigo-600 font-semibold">
                        <span>자세히</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <CardTitle className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {entry.title}
                    </CardTitle>
                    {entry.bookTitle && (
                      <p className="inline-flex items-center gap-1 text-xs font-medium text-violet-700">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>
                          {entry.bookTitle}
                          {entry.bookAuthor ? ` · ${entry.bookAuthor}` : ""}
                        </span>
                      </p>
                    )}
                    {firstImg?.place && (
                      <p className="inline-flex items-center gap-1 text-xs font-medium text-sky-700">
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{firstImg.place}</span>
                      </p>
                    )}
                    <CardDescription className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {entry.content || "(내용 없음)"}
                    </CardDescription>
                  </CardHeader>
                  {entry.tags.length > 0 && (
                    <CardContent className="pt-0 flex flex-wrap gap-1.5">
                      {entry.tags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="rounded-lg text-[10px] font-medium"
                        >
                          #{tag}
                        </Badge>
                      ))}
                    </CardContent>
                  )}
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
