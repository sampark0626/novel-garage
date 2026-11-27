"use client";

import { ImagePlus, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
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
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setCoverFile(file);
    if (coverPreviewUrl) {
      URL.revokeObjectURL(coverPreviewUrl);
    }
    setCoverPreviewUrl(file ? URL.createObjectURL(file) : null);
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
      let coverBlobKey: string | null = null;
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

          <div className="space-y-2">
            <Label htmlFor="cover" className="font-semibold">
              표지 이미지 (선택 · 10MB 이하)
            </Label>
            <Input
              id="cover"
              name="cover"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="h-auto rounded-xl border-dashed bg-slate-50/70 px-3.5 py-3 text-sm file:mr-4 file:h-auto file:rounded-lg file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700"
            />
            {coverPreviewUrl && (
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverPreviewUrl}
                  alt="표지 미리보기"
                  className="h-20 w-14 rounded-lg object-cover border border-slate-200"
                />
                <div className="text-xs text-slate-600 space-y-0.5">
                  <p className="font-semibold text-slate-900 flex items-center gap-1">
                    <ImagePlus className="h-3.5 w-3.5 text-indigo-600" />
                    <span>표지 이미지 선택됨</span>
                  </p>
                  <p>{coverFile?.name}</p>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">
                공유 범위 설정
              </span>
              <Badge className="bg-indigo-100 text-indigo-700">
                실명 승인 친구 전용
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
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
              className="w-full sm:w-auto min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 h-auto font-semibold text-white shadow-sm shadow-indigo-200"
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
