"use client";

import { ImagePlus, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CategoryInfo } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function CategoryEntryForm({ category }: { category: CategoryInfo }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [place, setPlace] = useState("");
  const [caption, setCaption] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supportsImage =
    category.slug === "location" || category.slug === "webtoon";

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setImageFile(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) {
      setError("제목을 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: category.slug,
          title: title.trim(),
          content,
          bookTitle: category.slug === "review" ? bookTitle.trim() || null : null,
          bookAuthor:
            category.slug === "review" ? bookAuthor.trim() || null : null,
          tags,
          status: "published",
        }),
      });

      const data = (await res.json()) as {
        entry?: { id: number };
        error?: string;
      };

      if (!res.ok || !data.entry) {
        setError(data.error ?? "저장에 실패했습니다.");
        setSubmitting(false);
        return;
      }

      if (imageFile) {
        const formData = new FormData();
        formData.append("file", imageFile);
        formData.append("entryId", String(data.entry.id));
        if (place.trim()) formData.append("place", place.trim());
        if (caption.trim()) formData.append("caption", caption.trim());

        const imgRes = await fetch("/api/images", {
          method: "POST",
          body: formData,
        });
        if (!imgRes.ok) {
          const imgErr = (await imgRes.json()) as { error?: string };
          setError(
            imgErr.error ??
              "글은 저장되었지만 이미지 업로드에 실패했습니다. 상세 페이지에서 다시 올려주세요."
          );
          setSubmitting(false);
          return;
        }
      }

      router.push(`/${category.slug}/${data.entry.id}`);
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
      setSubmitting(false);
    }
  }

  return (
    <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="title" className="font-semibold">
              제목 *
            </Label>
            <Input
              id="title"
              name="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="제목을 입력하세요"
              className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
            />
          </div>

          {category.slug === "review" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="bookTitle" className="font-semibold">
                  책 제목
                </Label>
                <Input
                  id="bookTitle"
                  name="bookTitle"
                  type="text"
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  placeholder="읽은 책의 제목"
                  className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bookAuthor" className="font-semibold">
                  저자
                </Label>
                <Input
                  id="bookAuthor"
                  name="bookAuthor"
                  type="text"
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  placeholder="작가 이름"
                  className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
                />
              </div>
            </div>
          )}

          {supportsImage && (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="space-y-1.5">
                <Label htmlFor="image" className="font-semibold">
                  {category.slug === "location"
                    ? "로케 사진 업로드 (10MB 이하)"
                    : "그림·콘티 이미지 업로드 (10MB 이하)"}
                </Label>
                <Input
                  id="image"
                  name="image"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="h-auto rounded-xl border-dashed bg-white px-3.5 py-3 text-sm file:mr-4 file:h-auto file:rounded-lg file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700"
                />
              </div>

              {previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="업로드 미리보기"
                  className="max-h-56 w-full rounded-xl object-contain border border-slate-200 bg-white"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {category.slug === "location" && (
                  <div className="space-y-1">
                    <Label htmlFor="place" className="text-xs font-semibold">
                      촬영 장소 / 출처
                    </Label>
                    <Input
                      id="place"
                      type="text"
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      placeholder="예: 강릉 정동진역, 책 p.42"
                      className="h-10 rounded-xl bg-white text-base sm:text-sm"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor="caption" className="text-xs font-semibold">
                    사진 메모
                  </Label>
                  <Input
                    id="caption"
                    type="text"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="장면 분위기나 참고할 점"
                    className="h-10 rounded-xl bg-white text-base sm:text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="content" className="font-semibold">
              내용
            </Label>
            <Textarea
              id="content"
              name="content"
              rows={10}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="자유롭게 이야기를 적어보세요..."
              className="min-h-56 rounded-xl bg-slate-50/70 px-3.5 py-3 text-base leading-relaxed"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tags" className="font-semibold">
              태그
            </Label>
            <Input
              id="tags"
              name="tags"
              type="text"
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="쉼표(,)로 구분 예: 판타지, 세계관, 기차역"
              className="h-11 rounded-xl bg-slate-50/70 px-3.5 text-base sm:text-sm"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2">
            <Link
              href={`/${category.slug}`}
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
              className="w-full sm:w-auto min-h-11 rounded-xl bg-indigo-600 px-5 py-2.5 h-auto font-semibold text-white hover:bg-indigo-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>저장 중...</span>
                </>
              ) : (
                <>
                  {imageFile ? (
                    <ImagePlus className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>저장하기</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
