"use client";

import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  PenLine,
  Plus,
  ShieldCheck,
  Sparkles,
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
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

  const [editingMeta, setEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editAuthorName, setEditAuthorName] = useState("");
  const [editGenre, setEditGenre] = useState("");
  const [editSynopsis, setEditSynopsis] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaMessage, setMetaMessage] = useState<string | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [coverStyleDraft, setCoverStyleDraft] = useState<string | null>(null);
  const [generatingNovelCover, setGeneratingNovelCover] = useState(false);
  const [generatingEpisodeId, setGeneratingEpisodeId] = useState<number | null>(
    null
  );
  const [coverMessage, setCoverMessage] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);

  const [readLogs, setReadLogs] = useState<
    Array<{
      id: number;
      episodeNumber: number | null;
      episodeTitle: string;
      readerName: string;
      email: string | null;
      viewedAt: string;
    }>
  >([]);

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
          void fetch(
            `/api/ip/read-log?novelId=${data.novel.id}&limit=15`,
            { cache: "no-store" }
          )
            .then((r) => (r.ok ? r.json() : { logs: [] }))
            .then((logData: { logs?: typeof readLogs }) => {
              if (active && Array.isArray(logData.logs)) {
                setReadLogs(logData.logs);
              }
            })
            .catch(() => {
              // Ignore read log fetch errors
            });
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

  function openMetaEditor() {
    if (!novel) return;
    setEditTitle(novel.title);
    setEditAuthorName(novel.authorName ?? "");
    setEditGenre(novel.genre ?? "");
    setEditSynopsis(novel.synopsis ?? "");
    setMetaError(null);
    setMetaMessage(null);
    setEditingMeta(true);
  }

  async function handleSaveMeta(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!novel) return;
    if (!editTitle.trim()) {
      setMetaError("작품 제목은 비워 둘 수 없습니다.");
      return;
    }

    setSavingMeta(true);
    setMetaError(null);
    setMetaMessage(null);
    try {
      const res = await fetch(`/api/novels/${novel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          authorName: editAuthorName.trim() || null,
          genre: editGenre.trim() || null,
          synopsis: editSynopsis.trim(),
        }),
      });
      const data = (await res.json()) as { novel?: NovelDTO; error?: string };
      if (!res.ok || !data.novel) {
        setMetaError(data.error ?? "작품 정보 저장에 실패했습니다.");
        return;
      }
      setNovel(data.novel);
      setEditingMeta(false);
      setMetaMessage("작품 정보와 작가명(예명)이 저장되었습니다.");
    } catch {
      setMetaError("저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSavingMeta(false);
    }
  }

  async function handleGenerateNovelCover() {
    if (!novel) return;
    setGeneratingNovelCover(true);
    setCoverError(null);
    setCoverMessage(null);
    try {
      const styleNote = (coverStyleDraft ?? novel.coverStylePrompt ?? "").trim();
      const res = await fetch("/api/covers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "novel",
          novelId: novel.id,
          title: novel.title,
          authorName: novel.authorName,
          genre: novel.genre,
          synopsis: novel.synopsis,
          styleNote: styleNote || null,
        }),
      });
      const data = (await res.json()) as {
        novel?: NovelDTO | null;
        error?: string;
      };
      if (!res.ok || !data.novel) {
        setCoverError(data.error ?? "전체 표지 자동 생성에 실패했습니다.");
        return;
      }
      setNovel(data.novel);
      setCoverStyleDraft(data.novel.coverStylePrompt ?? "");
      setCoverMessage("지은이 설명을 바탕으로 전체 표지를 생성했습니다!");
    } catch {
      setCoverError("표지 생성 중 네트워크 오류가 발생했습니다.");
    } finally {
      setGeneratingNovelCover(false);
    }
  }

  async function handleGenerateEpisodeCover(ep: EntryDTO, epNum: number) {
    if (!novel) return;
    setGeneratingEpisodeId(ep.id);
    setCoverError(null);
    setCoverMessage(null);
    try {
      const res = await fetch("/api/covers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "episode",
          novelId: novel.id,
          entryId: ep.id,
          episodeNumber: epNum,
          episodeTitle: ep.title,
          episodeContent: ep.content,
          authorNote: ep.authorNote,
        }),
      });
      const data = (await res.json()) as {
        entry?: EntryDTO | null;
        usedNovelCoverReference?: boolean;
        error?: string;
      };
      if (!res.ok || !data.entry) {
        setCoverError(data.error ?? "회차 표지 자동 생성에 실패했습니다.");
        return;
      }
      setEpisodes((prev) =>
        prev.map((item) => (item.id === ep.id ? data.entry! : item))
      );
      setCoverMessage(
        data.usedNovelCoverReference
          ? `제 ${epNum}화 표지를 전체 표지 화풍에 맞춰 생성했습니다!`
          : `제 ${epNum}화 표지를 생성했습니다!`
      );
    } catch {
      setCoverError("회차 표지 생성 중 네트워크 오류가 발생했습니다.");
    } finally {
      setGeneratingEpisodeId(null);
    }
  }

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
              className="inline-flex items-center gap-1 text-[13px] font-medium text-stone-500 hover:text-[#1e3a5f] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>내 소설 책장</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-stone-900">
                {novel.title}
              </h1>
              {novel.genre && (
                <span className="text-[13px] font-medium text-stone-500">
                  · {novel.genre}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
              <span className="font-semibold text-[#1e3a5f]">
                작가명(예명): {novel.authorName || "미설정"}
              </span>
              <button
                type="button"
                onClick={openMetaEditor}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#1e3a5f] hover:bg-[#ebf0f5] transition-colors"
              >
                예명·정보 수정
              </button>
              {metaMessage && (
                <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{metaMessage}</span>
                </span>
              )}
            </div>
            <p className="text-sm text-stone-600 max-w-xl">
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
              "min-h-10 rounded-xl bg-[#1e3a5f] px-4 py-2 h-auto font-semibold text-white hover:bg-[#162c49]"
            )}
          >
            <Plus className="h-4 w-4" />
            <span>{nextEpisodeNum}화 쓰기</span>
          </Link>
        </div>
      </div>

      <Separator />

      {editingMeta && (
        <Card className="rounded-2xl border border-[#1e3a5f]/30 bg-white ring-0">
          <CardHeader className="pb-3">
            <CardTitle className="font-serif text-base font-bold text-stone-900">
              작품 정보 · 작가명(예명) 수정
            </CardTitle>
            <CardDescription className="text-[13px]">
              작가명(예명)이나 작품 제목·장르·소개를 언제든 고칠 수 있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveMeta} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-title" className="text-[13px] font-semibold">
                    작품 제목 *
                  </Label>
                  <Input
                    id="edit-title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-stone-50 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="edit-author-name"
                    className="text-[13px] font-semibold"
                  >
                    작가명 (예명)
                  </Label>
                  <Input
                    id="edit-author-name"
                    value={editAuthorName}
                    onChange={(e) => setEditAuthorName(e.target.value)}
                    placeholder="예: 별빛기차 (비우면 삭제)"
                    className="h-10 rounded-xl bg-stone-50 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-genre" className="text-[13px] font-semibold">
                    장르
                  </Label>
                  <Input
                    id="edit-genre"
                    value={editGenre}
                    onChange={(e) => setEditGenre(e.target.value)}
                    placeholder="예: 판타지, SF"
                    className="h-10 rounded-xl bg-stone-50 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-synopsis" className="text-[13px] font-semibold">
                  작품 소개 (줄거리)
                </Label>
                <Textarea
                  id="edit-synopsis"
                  value={editSynopsis}
                  onChange={(e) => setEditSynopsis(e.target.value)}
                  rows={3}
                  className="rounded-xl bg-stone-50 text-sm"
                />
              </div>
              {metaError && (
                <p className="text-[13px] font-medium text-rose-600">{metaError}</p>
              )}
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingMeta(false)}
                  className="rounded-xl bg-white"
                >
                  취소
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingMeta}
                  className="rounded-xl bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                >
                  {savingMeta ? "저장 중..." : "저장하기"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-2xl border border-stone-200 bg-white ring-0">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="font-serif text-base font-bold text-stone-900">
                전체 표지 · 시리즈 화풍 설정
              </CardTitle>
              <CardDescription className="text-[13px]">
                지은이의 작품 설명(제목·장르·줄거리)을 바탕으로 전체 표지를 자동
                생성하면, 각 회차 표지도 같은 화풍과 맥락을 이어갑니다.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              disabled={generatingNovelCover}
              onClick={() => void handleGenerateNovelCover()}
              className="shrink-0 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
            >
              {generatingNovelCover ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>전체 표지 그리는 중...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {coverUrl ? "전체 표지 다시 생성" : "설명 기반 전체 표지 생성"}
                  </span>
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={coverUrl}
                alt={`${novel.title} 전체 표지`}
                className="h-36 w-27 shrink-0 rounded-xl object-cover border border-stone-200"
              />
            ) : (
              <div className="flex h-36 w-27 shrink-0 items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 p-2 text-center text-[12px] text-stone-500">
                전체 표지 없음
              </div>
            )}
            <div className="flex-1 w-full space-y-2">
              <Label
                htmlFor="novel-cover-style"
                className="text-[13px] font-semibold text-stone-700"
              >
                표지 화풍·분위기 메모 (선택 · 회차별 표지 기준 스타일)
              </Label>
              <Input
                id="novel-cover-style"
                type="text"
                value={coverStyleDraft ?? novel.coverStylePrompt ?? ""}
                onChange={(e) => setCoverStyleDraft(e.target.value)}
                placeholder="예: 따뜻한 수채화와 펜화, 푸른 밤하늘과 별빛"
                className="h-10 rounded-xl bg-stone-50 text-sm"
              />
              <p className="text-[13px] text-stone-500">
                전체 표지를 먼저 만들어 두면 아래 회차별 표지 생성 시 전체 표지 이미지를 함께 참고해 일관된 시리즈 화풍으로 그려집니다.
              </p>
            </div>
          </div>

          {coverMessage && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{coverMessage}</span>
            </div>
          )}
          {coverError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-700">
              {coverError}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
        <Card className="min-w-0 rounded-2xl border border-stone-200 bg-white ring-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold">
              🔗 친구 공유 링크
            </CardTitle>
            <CardDescription className="text-xs">
              이 주소를 친구에게 보내면 Google 로그인 + 실명 승인 후 바로 읽을 수
              있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <Input
              readOnly
              value={`/read/${novel.slug}`}
              className="h-10 min-w-0 flex-1 rounded-xl bg-stone-50 text-sm"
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
                      ? "bg-[#1e3a5f] text-white"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200"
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
                    "rounded-xl bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                  )}
                >
                  1화 쓰러 가기
                </Link>
            </div>
          ) : (
            episodes.map((ep, index) => {
              const epNum = ep.episode ?? index + 1;
              const isPublished = ep.status === "published";
              const epCoverUrl = getImageUrl(ep.coverBlobKey);
              const isGeneratingThis = generatingEpisodeId === ep.id;
              return (
                <div
                  key={ep.id}
                  className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-stone-50/60 p-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {epCoverUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={epCoverUrl}
                        alt={`${epNum}화 표지`}
                        className="w-28 aspect-video shrink-0 rounded-lg object-cover border border-stone-200"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#ebf0f5] px-2 py-0.5 text-[13px] font-bold text-[#1e3a5f] tabular-nums shrink-0">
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
                        <span className="text-sm font-bold text-stone-900 break-words">
                          {ep.title}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 tabular-nums">
                        {ep.wordCount.toLocaleString()}자 ·{" "}
                        {new Date(ep.updatedAt).toLocaleDateString("ko-KR")}
                        {ep.contentHash
                          ? ` · 지문 ${ep.contentHash.slice(0, 10)}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-200/70">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isGeneratingThis || busyId === ep.id}
                      onClick={() => void handleGenerateEpisodeCover(ep, epNum)}
                      className="min-h-9 rounded-xl bg-white text-xs text-[#1e3a5f]"
                    >
                      {isGeneratingThis ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>표지 생성 중...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>{epCoverUrl ? "표지 다시 생성" : "회차 표지 생성"}</span>
                        </>
                      )}
                    </Button>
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
                          "min-h-9 rounded-xl text-xs text-[#1e3a5f]"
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

      <Card className="rounded-2xl border border-stone-200 bg-white ring-0">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="font-serif text-base font-bold flex items-center gap-2 text-stone-900">
                <ShieldCheck className="h-4 w-4 text-[#1e3a5f]" />
                <span>지적 재산권 보호 · 저작권 증빙 & 열람 기록</span>
              </CardTitle>
              <CardDescription className="text-[13px] mt-0.5">
                회차를 저장·발행할 때마다 SHA-256 해시 지문과 서버 시각이 기록되며,
                독자 화면에는 실명 워터마크·복사 방지·열람 로그가 자동 적용됩니다.
              </CardDescription>
            </div>
            <a
              href={`/api/ip/certificate?novelId=${novel.id}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shrink-0 rounded-xl bg-white font-semibold text-[#1e3a5f]"
              )}
            >
              <Download className="h-3.5 w-3.5" />
              <span>저작권 증빙 백업 (JSON)</span>
            </a>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <p className="text-[13px] font-semibold text-stone-700">
            최근 승인 독자 열람 이력
          </p>
          {readLogs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-[13px] text-stone-500">
              아직 승인된 친구의 회차 열람 기록이 없습니다.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 rounded-xl border border-stone-200 bg-stone-50/50">
              {readLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-[13px]"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-stone-900">
                      {log.readerName}
                    </span>
                    <span className="text-stone-500">
                      {" "}
                      · {log.episodeNumber ? `제 ${log.episodeNumber}화` : ""} (
                      {log.episodeTitle})
                    </span>
                  </div>
                  <span className="text-stone-500 tabular-nums shrink-0">
                    {new Date(log.viewedAt).toLocaleString("ko-KR")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
