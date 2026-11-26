"use client";

import {
  ArrowLeft,
  Eye,
  EyeOff,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CopyShareLinkButton } from "@/components/CopyShareLinkButton";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { getImageUrl, type EntryDTO, type NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  { value: "ongoing", label: "연재중" },
  { value: "completed", label: "완결" },
  { value: "hiatus", label: "휴재" },
] as const;

export function NovelManageClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [novel, setNovel] = useState<NovelDTO | null>(null);
  const [episodes, setEpisodes] = useState<EntryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadNovel = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/novels?slug=${encodeURIComponent(slug)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        novel?: NovelDTO;
        episodes?: EntryDTO[];
        error?: string;
      };
      if (!res.ok || !data.novel) {
        setError(data.error ?? "작품을 찾을 수 없습니다.");
        setNovel(null);
        setEpisodes([]);
      } else {
        setNovel(data.novel);
        setEpisodes(data.episodes ?? []);
      }
    } catch {
      setError("작품 정보를 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    fetch(`/api/novels?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json()) as {
          novel?: NovelDTO;
          episodes?: EntryDTO[];
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !data.novel) {
          setError(data.error ?? "작품을 찾을 수 없습니다.");
        } else {
          setNovel(data.novel);
          setEpisodes(data.episodes ?? []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("작품 정보를 불러오지 못했습니다.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  async function handleStatusChange(nextStatus: string) {
    if (!novel) return;
    const res = await fetch(`/api/novels/${novel.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = (await res.json()) as { novel: NovelDTO };
      setNovel(data.novel);
    }
  }

  async function handleDeleteNovel() {
    if (!novel) return;
    if (
      !window.confirm(
        `"${novel.title}" 작품과 모든 연재 회차를 삭제할까요? 되돌릴 수 없습니다.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/novels/${novel.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/novel");
      router.refresh();
    }
  }

  async function handleToggleEpisodeStatus(ep: EntryDTO) {
    setBusyId(ep.id);
    const nextStatus = ep.status === "published" ? "draft" : "published";
    try {
      const res = await fetch(`/api/entries/${ep.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        await loadNovel();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteEpisode(ep: EntryDTO) {
    if (!window.confirm(`"${ep.title}" 회차를 삭제할까요?`)) {
      return;
    }
    setBusyId(ep.id);
    try {
      const res = await fetch(`/api/entries/${ep.id}`, { method: "DELETE" });
      if (res.ok) {
        await loadNovel();
      }
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-sm text-slate-500">
          작품 정보를 불러오는 중입니다...
        </CardContent>
      </Card>
    );
  }

  if (error || !novel) {
    return (
      <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-center space-y-4">
          <p className="text-base font-bold text-slate-900">
            {error ?? "작품을 찾을 수 없습니다."}
          </p>
          <p className="text-xs text-slate-500">
            아직 등록되지 않은 작품이거나 주소가 잘못되었습니다.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href="/novel"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "rounded-xl"
              )}
            >
              내 소설 책장으로
            </Link>
            <Link
              href="/novel/new"
              className={cn(
                buttonVariants({ size: "default" }),
                "rounded-xl bg-indigo-600 text-white"
              )}
            >
              + 새 작품 만들기
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  const coverUrl = getImageUrl(novel.coverBlobKey);
  const nextEpisodeNum = episodes.length + 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex items-start gap-4">
          {coverUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt={`${novel.title} 표지`}
              className="h-24 w-17 shrink-0 rounded-xl object-cover border border-slate-200 shadow-xs"
            />
          )}
          <div className="space-y-1.5">
            <Link
              href="/novel"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>내 소설 책장</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                {novel.title}
              </h1>
              {novel.genre && <Badge variant="outline">{novel.genre}</Badge>}
            </div>
            <p className="text-xs text-slate-600 max-w-xl">
              {novel.synopsis || "소개글이 없습니다."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href={`/read/${novel.slug}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-10 rounded-xl bg-white px-4 h-auto"
            )}
          >
            <Eye className="h-4 w-4" />
            <span>친구 공유 화면</span>
          </Link>
          <Link
            href={`/novel/${novel.slug}/write`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-10 rounded-xl bg-indigo-600 px-4 py-2 h-auto font-semibold text-white hover:bg-indigo-700"
            )}
          >
            <Plus className="h-4 w-4" />
            <span>{nextEpisodeNum}화 쓰기</span>
          </Link>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold">
              🔗 친구 공유 링크
            </CardTitle>
            <CardDescription className="text-xs">
              이 주소를 친구에게 보내면 Google 로그인 + 실명 승인 후 바로 읽을 수
              있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-2">
            <Input
              readOnly
              value={`/read/${novel.slug}`}
              className="h-10 rounded-xl bg-slate-50 font-mono text-sm"
            />
            <CopyShareLinkButton
              path={`/read/${novel.slug}`}
              className="min-h-10 h-10 shrink-0"
            />
          </CardContent>
        </Card>

        <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold">연재 상태 설정</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => void handleStatusChange(opt.value)}
                  className={cn(
                    "min-h-8 rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
                    novel.status === opt.value
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleDeleteNovel()}
              className="w-full justify-start text-xs text-rose-600 hover:bg-rose-50 rounded-xl"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>이 작품 삭제하기</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold">연재 회차 목록</CardTitle>
            <CardDescription className="text-xs">
              임시저장(`draft`)은 본인만 보이고, `친구 공개` 회차만 친구들에게
              보입니다.
            </CardDescription>
          </div>
          <Badge variant="outline">{episodes.length}화</Badge>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {episodes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700">
                아직 작성된 회차가 없습니다.
              </p>
              <Link
                href={`/novel/${novel.slug}/write`}
                className={cn(
                  buttonVariants({ size: "default" }),
                  "rounded-xl bg-indigo-600 text-white"
                )}
              >
                ✍️ 1화 쓰러 가기
              </Link>
            </div>
          ) : (
            episodes.map((ep, index) => {
              const epNum = ep.episode ?? index + 1;
              const isPublished = ep.status === "published";
              return (
                <div
                  key={ep.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-indigo-100 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                        {epNum}화
                      </span>
                      <Badge
                        className={
                          isPublished
                            ? "bg-emerald-100 text-emerald-700 text-[10px]"
                            : "bg-amber-100 text-amber-800 text-[10px]"
                        }
                      >
                        {isPublished ? "친구 공개" : "임시저장"}
                      </Badge>
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {ep.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {ep.wordCount.toLocaleString()}자 ·{" "}
                      {new Date(ep.updatedAt).toLocaleDateString("ko-KR")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busyId === ep.id}
                      onClick={() => void handleToggleEpisodeStatus(ep)}
                      className="min-h-9 rounded-xl bg-white text-xs"
                    >
                      {isPublished ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>비공개로</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          <span>친구 공개</span>
                        </>
                      )}
                    </Button>
                    <Link
                      href={`/novel/${novel.slug}/write?edit=${ep.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "min-h-9 rounded-xl bg-white text-xs"
                      )}
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      <span>수정</span>
                    </Link>
                    {isPublished && (
                      <Link
                        href={`/read/${novel.slug}/${epNum}`}
                        className={cn(
                          buttonVariants({ variant: "ghost", size: "sm" }),
                          "min-h-9 rounded-xl text-xs text-indigo-700"
                        )}
                      >
                        읽기
                      </Link>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busyId === ep.id}
                      onClick={() => void handleDeleteEpisode(ep)}
                      className="min-h-9 rounded-xl text-xs text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
