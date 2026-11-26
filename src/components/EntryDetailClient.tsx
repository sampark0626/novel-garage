"use client";

import {
  ArrowLeft,
  BookOpen,
  ImagePlus,
  Loader2,
  MapPin,
  PenLine,
  Save,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { CategoryInfo } from "@/lib/categories";
import { getImageUrl, type EntryDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function EntryDetailClient({
  category,
  entryId,
}: {
  category: CategoryInfo;
  entryId: string;
}) {
  const router = useRouter();
  const [entry, setEntry] = useState<EntryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [extraFile, setExtraFile] = useState<File | null>(null);
  const [extraPlace, setExtraPlace] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchEntryData = useCallback(async (): Promise<{
    entry?: EntryDTO;
    error?: string;
  }> => {
    try {
      const res = await fetch(`/api/entries/${encodeURIComponent(entryId)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as { entry?: EntryDTO; error?: string };
      if (!res.ok || !data.entry) {
        return { error: data.error ?? "기록을 찾을 수 없습니다." };
      }
      return { entry: data.entry };
    } catch {
      return { error: "기록을 불러오지 못했습니다." };
    }
  }, [entryId]);

  const applyLoadedEntry = useCallback((loaded: EntryDTO) => {
    setEntry(loaded);
    setTitle(loaded.title);
    setContent(loaded.content);
    setBookTitle(loaded.bookTitle ?? "");
    setBookAuthor(loaded.bookAuthor ?? "");
    setTagsRaw(loaded.tags.join(", "));
  }, []);

  const loadEntry = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await fetchEntryData();
    if (result.entry) {
      applyLoadedEntry(result.entry);
    } else {
      setError(result.error ?? "기록을 찾을 수 없습니다.");
    }
    setLoading(false);
  }, [applyLoadedEntry, fetchEntryData]);

  useEffect(() => {
    let active = true;
    fetchEntryData().then((result) => {
      if (!active) return;
      if (result.entry) {
        applyLoadedEntry(result.entry);
      } else {
        setError(result.error ?? "기록을 찾을 수 없습니다.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [applyLoadedEntry, fetchEntryData]);

  async function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!entry || !title.trim()) return;
    setSaving(true);
    setError(null);

    const tags = tagsRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const res = await fetch(`/api/entries/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content,
          bookTitle:
            category.slug === "review" ? bookTitle.trim() || null : undefined,
          bookAuthor:
            category.slug === "review" ? bookAuthor.trim() || null : undefined,
          tags,
        }),
      });
      const data = (await res.json()) as { entry?: EntryDTO; error?: string };
      if (!res.ok || !data.entry) {
        setError(data.error ?? "수정에 실패했습니다.");
        setSaving(false);
        return;
      }

      if (extraFile) {
        const formData = new FormData();
        formData.append("file", extraFile);
        formData.append("entryId", String(entry.id));
        if (extraPlace.trim()) formData.append("place", extraPlace.trim());
        await fetch("/api/images", { method: "POST", body: formData });
        setExtraFile(null);
        setExtraPlace("");
      }

      setEditing(false);
      await loadEntry();
    } catch {
      setError("수정 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!entry) return;
    if (!window.confirm(`"${entry.title}" 기록을 삭제할까요?`)) return;
    const res = await fetch(`/api/entries/${entry.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push(`/${category.slug}`);
      router.refresh();
    }
  }

  if (loading) {
    return (
      <Card className="max-w-2xl rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-sm text-slate-500">
          기록을 불러오는 중입니다...
        </CardContent>
      </Card>
    );
  }

  if (error && !entry) {
    return (
      <Card className="max-w-2xl rounded-3xl border border-slate-200 bg-white ring-0">
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-bold text-slate-900">{error}</p>
          <Link
            href={`/${category.slug}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-xl"
            )}
          >
            ← {category.label} 목록으로
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!entry) return null;

  const supportsImage =
    category.slug === "location" || category.slug === "webtoon";

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/${category.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>
            {category.emoji} {category.label} 목록
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setEditing((v) => !v)}
            className="min-h-9 rounded-xl bg-white"
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>{editing ? "수정 취소" : "수정"}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleDelete()}
            className="min-h-9 rounded-xl text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>삭제</span>
          </Button>
        </div>
      </div>

      <Separator />

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {editing ? (
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardContent className="p-6">
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="edit-title" className="font-semibold">
                  제목
                </Label>
                <Input
                  id="edit-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-11 rounded-xl text-base sm:text-sm"
                />
              </div>

              {category.slug === "review" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="edit-book" className="text-xs font-semibold">
                      책 제목
                    </Label>
                    <Input
                      id="edit-book"
                      value={bookTitle}
                      onChange={(e) => setBookTitle(e.target.value)}
                      className="h-10 rounded-xl text-base sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label
                      htmlFor="edit-author"
                      className="text-xs font-semibold"
                    >
                      저자
                    </Label>
                    <Input
                      id="edit-author"
                      value={bookAuthor}
                      onChange={(e) => setBookAuthor(e.target.value)}
                      className="h-10 rounded-xl text-base sm:text-sm"
                    />
                  </div>
                </div>
              )}

              {supportsImage && (
                <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <Label htmlFor="extra-img" className="text-xs font-semibold">
                    이미지 추가 업로드 (선택)
                  </Label>
                  <Input
                    id="extra-img"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setExtraFile(e.target.files?.[0] ?? null)}
                    className="h-auto rounded-xl border-dashed bg-white py-2.5 text-sm"
                  />
                  {category.slug === "location" && (
                    <Input
                      type="text"
                      value={extraPlace}
                      onChange={(e) => setExtraPlace(e.target.value)}
                      placeholder="촬영 장소 / 출처"
                      className="h-10 rounded-xl bg-white text-base sm:text-sm"
                    />
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="edit-content" className="font-semibold">
                  내용
                </Label>
                <Textarea
                  id="edit-content"
                  rows={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-52 rounded-xl text-base leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-tags" className="font-semibold">
                  태그 (쉼표 구분)
                </Label>
                <Input
                  id="edit-tags"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  className="h-10 rounded-xl text-base sm:text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="submit"
                  disabled={saving}
                  className="min-h-10 rounded-xl bg-indigo-600 text-white px-5 font-semibold"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : extraFile ? (
                    <ImagePlus className="h-4 w-4" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>수정 저장</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm overflow-hidden">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  category.badgeClass
                )}
              >
                {category.emoji} {category.label}
              </span>
              <span className="text-xs text-slate-400">
                {new Date(entry.updatedAt).toLocaleDateString("ko-KR")}
              </span>
            </div>
            <CardTitle className="text-2xl font-bold text-slate-900">
              {entry.title}
            </CardTitle>
            {entry.bookTitle && (
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-700">
                <BookOpen className="h-4 w-4" />
                <span>
                  {entry.bookTitle}
                  {entry.bookAuthor ? ` · ${entry.bookAuthor}` : ""}
                </span>
              </p>
            )}
          </CardHeader>

          <CardContent className="space-y-6">
            {entry.images && entry.images.length > 0 && (
              <div className="space-y-3">
                {entry.images.map((img) => {
                  const url = getImageUrl(img.blobKey);
                  if (!url) return null;
                  return (
                    <figure
                      key={img.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={img.caption ?? entry.title}
                        className="max-h-[480px] w-full object-contain bg-white"
                      />
                      {(img.place || img.caption) && (
                        <figcaption className="px-4 py-2.5 text-xs text-slate-600 space-y-0.5">
                          {img.place && (
                            <p className="inline-flex items-center gap-1 font-semibold text-sky-700">
                              <MapPin className="h-3.5 w-3.5" />
                              <span>{img.place}</span>
                            </p>
                          )}
                          {img.caption && <p>{img.caption}</p>}
                        </figcaption>
                      )}
                    </figure>
                  );
                })}
              </div>
            )}

            <div className="prose-novel whitespace-pre-line text-base leading-relaxed text-slate-800">
              {entry.content || "(작성된 본문이 없습니다.)"}
            </div>

            {entry.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                {entry.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="rounded-lg text-xs"
                  >
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
