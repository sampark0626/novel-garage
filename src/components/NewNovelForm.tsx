"use client";

import { ImagePlus, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function NewNovelForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [slug, setSlug] = useState("");
  const [genre, setGenre] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [coverStylePrompt, setCoverStylePrompt] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [generatedCoverBlobKey, setGeneratedCoverBlobKey] = useState<
    string | null
  >(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [generatingCover, setGeneratingCover] = useState(false);
  const [coverMessage, setCoverMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setCoverFile(file);
    setGeneratedCoverBlobKey(null);
    setCoverMessage(null);
    if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setCoverPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  async function handleGenerateNovelCover() {
    if (!title.trim()) {
      setError("전체 표지를 자동 생성하려면 먼저 작품 제목을 입력해 주세요.");
      return;
    }

    setGeneratingCover(true);
    setError(null);
    setCoverMessage(null);
    try {
      const res = await fetch("/api/covers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "novel",
          title: title.trim(),
          authorName: authorName.trim() || null,
          genre: genre.trim() || null,
          synopsis: synopsis.trim(),
          styleNote: coverStylePrompt.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        blobKey?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.blobKey || !data.url) {
        setError(data.error ?? "전체 표지 자동 생성에 실패했습니다.");
        return;
      }

      if (coverPreviewUrl && coverPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(coverPreviewUrl);
      }
      setCoverFile(null);
      setGeneratedCoverBlobKey(data.blobKey);
      setCoverPreviewUrl(data.url);
      setCoverMessage("작품 설명을 바탕으로 전체 표지를 완성했습니다.");
    } catch {
      setError("표지 생성 중 네트워크 오류가 발생했습니다.");
    } finally {
      setGeneratingCover(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) {
      setError("작품 제목을 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let coverBlobKey: string | null = generatedCoverBlobKey;
      if (coverFile) {
        const formData = new FormData();
        formData.append("file", coverFile);
        formData.append("purpose", "cover");
        const uploadRes = await fetch("/api/images", {
          method: "POST",
          body: formData,
        });
        const uploadData = (await uploadRes.json()) as {
          blobKey?: string;
          error?: string;
        };
        if (!uploadRes.ok) {
          setError(uploadData.error ?? "표지 이미지 업로드에 실패했습니다.");
          setSubmitting(false);
          return;
        }
        coverBlobKey = uploadData.blobKey ?? null;
      }

      const res = await fetch("/api/novels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          authorName: authorName.trim() || null,
          slug: slug.trim() || undefined,
          genre: genre.trim() || null,
          synopsis: synopsis.trim(),
          coverBlobKey,
          coverStylePrompt: coverStylePrompt.trim() || null,
          visibility: "unlisted",
          status: "ongoing",
        }),
      });

      const data = (await res.json()) as {
        novel?: { slug: string };
        error?: string;
      };

      if (!res.ok || !data.novel) {
        setError(data.error ?? "작품 생성에 실패했습니다.");
        setSubmitting(false);
        return;
      }

      router.push(`/novel/${data.novel.slug}`);
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해 주세요.");
      setSubmitting(false);
    }
  }

  return (
    <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="title" className="font-semibold">
              작품 제목 *
            </Label>
            <Input
              id="title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 은하철도의 작은 정비소"
              className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="authorName" className="font-semibold">
              작가명 (예명 · 선택)
            </Label>
            <Input
              id="authorName"
              name="authorName"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="예: 별빛기차, 푸른잉크 (비워 두면 예명 없이 표시 · 언제든 수정 가능)"
              className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
            />
            <p className="text-[11px] text-slate-500">
              친구들에게 공개되는 작품 표지와 회차 화면에 지은이로 표시됩니다.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="slug" className="font-semibold">
                공유 링크 주소 (선택)
              </Label>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-mono text-slate-500 shrink-0">
                  /read/
                </span>
                <Input
                  id="slug"
                  name="slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="비워두면 자동 생성"
                  className="h-11 rounded-xl bg-slate-50/70 px-3 font-mono text-base sm:text-sm"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                영문 소문자·숫자·하이픈(-) 사용. 비워 두면 짧은 주소가 자동
                생성됩니다.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="genre" className="font-semibold">
                장르
              </Label>
              <Input
                id="genre"
                name="genre"
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="예: 판타지, SF, 추리, 성장물"
                className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="synopsis" className="font-semibold">
              작품 소개 (줄거리)
            </Label>
            <Textarea
              id="synopsis"
              name="synopsis"
              rows={4}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="친구들에게 보여줄 작품 소개글을 적어보세요..."
              className="min-h-28 rounded-xl bg-slate-50/70 px-3.5 py-3 text-base sm:text-sm leading-relaxed"
            />
          </div>

          <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <Label htmlFor="cover" className="font-semibold text-stone-900">
                  전체 표지 이미지 (AI 자동 생성 또는 직접 업로드)
                </Label>
                <p className="text-[13px] text-stone-600 mt-0.5">
                  작품 설명(줄거리)을 바탕으로 전체 표지를 그리면, 이후 각 회차
                  표지도 같은 화풍으로 맞춰집니다.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                disabled={generatingCover || submitting}
                onClick={() => void handleGenerateNovelCover()}
                className="shrink-0 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
              >
                {generatingCover ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>표지 그리는 중...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>설명 기반 표지 자동 생성</span>
                  </>
                )}
              </Button>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="coverStylePrompt" className="text-[13px] font-medium text-stone-700">
                표지 화풍·분위기 메모 (선택 · 회차별 표지에도 이어집니다)
              </Label>
              <Input
                id="coverStylePrompt"
                name="coverStylePrompt"
                type="text"
                value={coverStylePrompt}
                onChange={(e) => setCoverStylePrompt(e.target.value)}
                placeholder="예: 따뜻한 수채화와 잉크 펜화, 푸른 밤하늘과 금빛 별빛 분위기"
                className="h-10 rounded-xl bg-white px-3.5 text-sm"
              />
            </div>

            <Input
              id="cover"
              name="cover"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="h-auto rounded-xl border-dashed bg-white px-3.5 py-2.5 text-sm file:mr-4 file:h-auto file:rounded-lg file:bg-[#ebf0f5] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1e3a5f]"
            />

            {coverPreviewUrl && (
              <div className="flex items-center gap-4 rounded-xl border border-stone-200 bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverPreviewUrl}
                  alt="표지 미리보기"
                  className="h-28 w-21 shrink-0 rounded-lg object-cover border border-stone-200"
                />
                <div className="text-[13px] text-stone-600 space-y-1">
                  <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                    <ImagePlus className="h-4 w-4 text-[#1e3a5f]" />
                    <span>
                      {generatedCoverBlobKey
                        ? "AI 전체 표지 준비됨"
                        : "표지 이미지 선택됨"}
                    </span>
                  </p>
                  <p>{coverMessage ?? coverFile?.name ?? "작품 저장 시 함께 적용됩니다."}</p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-stone-900">
                공유 범위 설정
              </span>
              <span className="text-[13px] font-semibold text-[#1e3a5f]">
                실명 승인 친구 전용
              </span>
            </div>
            <p className="text-[13px] leading-relaxed text-stone-600">
              검색엔진에는 노출되지 않으며, Google 로그인 후 작가가 실명
              승인한 친구만 공유 링크를 통해 읽을 수 있습니다.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2">
            <Link
              href="/novel"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "w-full sm:w-auto min-h-11 rounded-xl px-4 py-2.5 h-auto"
              )}
            >
              취소
            </Link>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto min-h-11 rounded-xl bg-[#1e3a5f] px-5 py-2.5 h-auto font-semibold text-white hover:bg-[#162c49]"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>만드는 중...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>작품 만들기</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
