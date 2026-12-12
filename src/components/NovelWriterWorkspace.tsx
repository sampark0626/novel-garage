"use client";

import {
  ArrowDownToLine,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  Grid3x3,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Pin,
  PinOff,
  Plus,
  Save,
  Search,
  Sparkles,
  X,
  ZoomIn,
} from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ManuscriptSummary } from "@/components/manuscript/ManuscriptSummary";
import { ManuscriptViewer } from "@/components/manuscript/ManuscriptViewer";
import { SegmentedControl } from "@/components/manuscript/SegmentedControl";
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
import { getCategoryBySlug } from "@/lib/categories";
import {
  getPageCount,
  layoutManuscript,
  MANUSCRIPT_FORMATS,
  type ManuscriptFormatId,
} from "@/lib/manuscript";
import { stashManuscriptImport } from "@/lib/manuscript-handoff";
import { getImageUrl, type EntryDTO, type NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type DrawerTab = "all" | "idea" | "location" | "review" | "webtoon" | "prev";

interface NovelWriterWorkspaceProps {
  slug: string;
  fallbackTitle: string;
}

interface ZoomedImageState {
  url: string;
  title: string;
  place?: string | null;
  caption?: string | null;
  snippet: string;
}

const DRAWER_TABS: readonly { id: DrawerTab; label: string; emoji: string }[] = [
  { id: "all", label: "전체", emoji: "🗂️" },
  { id: "idea", label: "아이디어·메모", emoji: "💡" },
  { id: "location", label: "로케 사진", emoji: "📷" },
  { id: "review", label: "독후감", emoji: "📚" },
  { id: "webtoon", label: "웹툰 연습", emoji: "🎨" },
  { id: "prev", label: "이전 화", emoji: "📖" },
];

function buildInsertSnippet(note: EntryDTO): string {
  const firstImg = note.images?.[0];
  const body = note.content.trim();
  const normalizedCategory = note.category === "memo" ? "idea" : note.category;

  if (normalizedCategory === "review") {
    const bookMeta = [note.bookTitle, note.bookAuthor]
      .filter(Boolean)
      .join(" · ");
    const header = bookMeta
      ? `[독후감 참고: ${note.title} (${bookMeta})]`
      : `[독후감 참고: ${note.title}]`;
    return body ? `\n${header}\n${body}\n` : `\n${header}\n`;
  }

  if (normalizedCategory === "location" || normalizedCategory === "webtoon") {
    const placeSuffix = firstImg?.place ? ` · ${firstImg.place}` : "";
    const label = normalizedCategory === "location" ? "로케 참고" : "웹툰 참고";
    const header = `[${label}: ${note.title}${placeSuffix}]`;
    const details = [body, firstImg?.caption?.trim()].filter(Boolean).join("\n");
    return details ? `\n${header}\n${details}\n` : `\n${header}\n`;
  }

  const header = `[참고: ${note.title}]`;
  return body ? `\n${header}\n${body}\n` : `\n${header}\n`;
}

export function NovelWriterWorkspace({
  slug,
  fallbackTitle,
}: NovelWriterWorkspaceProps) {
  const storageKey = `novel-garage-draft-${slug}`;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [novel, setNovel] = useState<NovelDTO | null>(null);
  const [episodes, setEpisodes] = useState<EntryDTO[]>([]);
  const [loadingNovel, setLoadingNovel] = useState(true);
  const [novelLoadError, setNovelLoadError] = useState<string | null>(null);

  const [episodeCoverBlobKey, setEpisodeCoverBlobKey] = useState<string | null>(
    null
  );
  const [generatingEpCover, setGeneratingEpCover] = useState(false);
  const [epCoverMessage, setEpCoverMessage] = useState<string | null>(null);

  const [savedEntryId, setSavedEntryId] = useState<number | null>(null);
  const [episodeNumber, setEpisodeNumber] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [authorNote, setAuthorNote] = useState("");

  const [editingPenName, setEditingPenName] = useState(false);
  const [penNameInput, setPenNameInput] = useState("");
  const [savingPenName, setSavingPenName] = useState(false);

  const [mode, setMode] = useState<"write" | "preview" | "manuscript">(
    "write"
  );
  const [manuscriptFormat, setManuscriptFormat] =
    useState<ManuscriptFormatId>("200");
  const [focusMode, setFocusMode] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>("all");
  const [drawerQuery, setDrawerQuery] = useState("");
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const [pinnedIds, setPinnedIds] = useState<number[]>([]);
  const [drawerToast, setDrawerToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [zoomedImage, setZoomedImage] = useState<ZoomedImageState | null>(null);

  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickContent, setQuickContent] = useState("");
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  const [garageNotes, setGarageNotes] = useState<EntryDTO[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);

  const [savingAction, setSavingAction] = useState<"draft" | "published" | null>(
    null
  );
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [publishedLink, setPublishedLink] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadWorkspace() {
      const searchParams = new URLSearchParams(window.location.search);
      const editIdRaw = searchParams.get("edit");
      const editId = editIdRaw ? Number(editIdRaw) : null;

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
        if (!active) return;
        if (!res.ok || !data.novel) {
          setNovelLoadError(data.error ?? "작품을 찾을 수 없습니다.");
          setLoadingNovel(false);
        } else {
          setNovel(data.novel);
          setEpisodes(data.episodes ?? []);
          setLoadingNovel(false);
        }
      } catch {
        if (!active) return;
        setNovelLoadError("작품 정보를 불러오지 못했습니다.");
        setLoadingNovel(false);
      }

      if (editId && Number.isInteger(editId) && editId > 0) {
        try {
          const epRes = await fetch(`/api/entries/${editId}`, {
            cache: "no-store",
          });
          const epData = (await epRes.json()) as { entry?: EntryDTO };
          if (!active) return;
          if (epRes.ok && epData.entry) {
            setSavedEntryId(epData.entry.id);
            setEpisodeNumber(epData.entry.episode);
            setTitle(epData.entry.title);
            setContent(epData.entry.content);
            setAuthorNote(epData.entry.authorNote ?? "");
            setEpisodeCoverBlobKey(epData.entry.coverBlobKey ?? null);
            return;
          }
        } catch {
          // Ignore edit fetch failure
        }
      }

      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          title?: string;
          content?: string;
          authorNote?: string;
        };
        if (parsed.title) setTitle(parsed.title);
        if (parsed.content) setContent(parsed.content);
        if (parsed.authorNote) setAuthorNote(parsed.authorNote);
      } catch {
        // Ignore malformed localStorage drafts
      }
    }

    void loadWorkspace();

    return () => {
      active = false;
    };
  }, [slug, storageKey]);

  useEffect(() => {
    let active = true;

    async function loadGarageNotes() {
      try {
        const res = await fetch("/api/entries?scope=garage", {
          cache: "no-store",
        });
        const data = (await res.json()) as { entries?: EntryDTO[] };
        if (!active) return;
        if (res.ok) {
          setGarageNotes(data.entries ?? []);
        }
      } catch {
        // Ignore garage fetch error
      } finally {
        if (active) setNotesLoading(false);
      }
    }

    void loadGarageNotes();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!zoomedImage) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setZoomedImage(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomedImage]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const displayNovelTitle = novel?.title ?? fallbackTitle;
  const displayEpisodeNumber = episodeNumber ?? episodes.length + 1;

  const charCountWithSpaces = content.length;
  const charCountNoSpaces = useMemo(
    () => content.replace(/\s+/g, "").length,
    [content]
  );

  const deferredContent = useDeferredValue(content);
  const manuscriptLayout = useMemo(
    () =>
      layoutManuscript({
        title,
        author: novel?.authorName ?? "",
        body: deferredContent,
      }),
    [title, novel?.authorName, deferredContent]
  );
  const manuscriptPages200 = getPageCount(
    manuscriptLayout,
    MANUSCRIPT_FORMATS["200"]
  ).pages;

  function sendToManuscriptStudio() {
    stashManuscriptImport({
      title: title.trim(),
      author: novel?.authorName ?? null,
      body: content,
      label: `${displayNovelTitle} ${displayEpisodeNumber}화`,
    });
  }

  const filteredNotes = useMemo(() => {
    if (activeTab === "prev") return [];
    const q = drawerQuery.trim().toLowerCase();
    const matched = garageNotes.filter((note) => {
      const normalizedCat = note.category === "memo" ? "idea" : note.category;
      if (activeTab !== "all" && normalizedCat !== activeTab) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q)) ||
        (note.bookTitle?.toLowerCase().includes(q) ?? false) ||
        (note.bookAuthor?.toLowerCase().includes(q) ?? false) ||
        (note.images?.some(
          (img) =>
            (img.place?.toLowerCase().includes(q) ?? false) ||
            (img.caption?.toLowerCase().includes(q) ?? false)
        ) ??
          false)
      );
    });

    if (pinnedIds.length === 0) return matched;
    const pinnedSet = new Set(pinnedIds);
    return [
      ...matched.filter((n) => pinnedSet.has(n.id)),
      ...matched.filter((n) => !pinnedSet.has(n.id)),
    ];
  }, [activeTab, drawerQuery, garageNotes, pinnedIds]);

  const prevEpisode = useMemo(() => {
    if (episodes.length === 0) return null;
    if (savedEntryId !== null) {
      const others = episodes.filter((e) => e.id !== savedEntryId);
      return others[others.length - 1] ?? null;
    }
    return episodes[episodes.length - 1];
  }, [episodes, savedEntryId]);

  async function handleSave(targetStatus: "draft" | "published") {
    setSaveError(null);
    setSavedMessage(null);

    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ title, content, authorNote, savedAt: Date.now() })
      );
    } catch {
      // Ignore storage quota
    }

    if (!novel) {
      setSaveError("먼저 작품을 생성한 뒤 회차를 저장해 주세요.");
      return;
    }

    if (!title.trim()) {
      setSaveError("회차 소제목을 입력해 주세요.");
      return;
    }

    setSavingAction(targetStatus);

    try {
      const isUpdating = savedEntryId !== null;
      const endpoint = isUpdating
        ? `/api/entries/${savedEntryId}`
        : "/api/entries";
      const method = isUpdating ? "PATCH" : "POST";

      const payload = isUpdating
        ? {
            title: title.trim(),
            content,
            authorNote: authorNote.trim() || null,
            coverBlobKey: episodeCoverBlobKey,
            status: targetStatus,
          }
        : {
            category: "novel",
            novelId: novel.id,
            title: title.trim(),
            content,
            series: novel.title,
            authorNote: authorNote.trim() || null,
            coverBlobKey: episodeCoverBlobKey,
            status: targetStatus,
          };

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { entry?: EntryDTO; error?: string };
      if (!res.ok || !data.entry) {
        setSaveError(data.error ?? "회차 저장에 실패했습니다.");
        return;
      }

      setSavedEntryId(data.entry.id);
      setEpisodeNumber(data.entry.episode);

      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // Ignore
      }

      if (targetStatus === "published") {
        const epNum = data.entry.episode ?? displayEpisodeNumber;
        setSavedMessage(`${epNum}화가 친구들에게 공개 발행되었습니다!`);
        setPublishedLink(`/read/${novel.slug}/${epNum}`);
      } else {
        setSavedMessage("임시저장 완료 (본인만 볼 수 있습니다)");
        setPublishedLink(null);
      }
    } catch {
      setSaveError("저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSavingAction(null);
    }
  }

  function showDrawerToast(msg: string) {
    setDrawerToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setDrawerToast(null);
      toastTimerRef.current = null;
    }, 2500);
  }

  function handlePullSnippet(snippet: string) {
    if (mode !== "write") {
      setMode("write");
    }
    insertSnippet(snippet);
    showDrawerToast("창고 내용을 본문에 불러왔어요!");
  }

  function togglePin(noteId: number) {
    setPinnedIds((prev) =>
      prev.includes(noteId)
        ? prev.filter((id) => id !== noteId)
        : [noteId, ...prev]
    );
  }

  async function handleQuickAddSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setQuickError(null);
    if (!quickTitle.trim() && !quickContent.trim()) {
      setQuickError("제목이나 내용 중 하나는 입력해 주세요.");
      return;
    }

    setQuickSaving(true);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: "idea",
          title: quickTitle.trim() || "집필 중 빠른 메모",
          content: quickContent.trim(),
          status: "draft",
          tags: ["집필중메모"],
        }),
      });
      const data = (await res.json()) as { entry?: EntryDTO; error?: string };
      if (!res.ok || !data.entry) {
        setQuickError(data.error ?? "빠른 메모 저장에 실패했습니다.");
        return;
      }

      setGarageNotes((prev) => [data.entry!, ...prev]);
      setQuickTitle("");
      setQuickContent("");
      setShowQuickAdd(false);
      if (activeTab === "prev") {
        setActiveTab("idea");
      }
      showDrawerToast("새 아이디어·메모를 창고에 저장했어요!");
    } catch {
      setQuickError("저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setQuickSaving(false);
    }
  }

  function openPenNameEditor() {
    setPenNameInput(novel?.authorName ?? "");
    setSaveError(null);
    setEditingPenName(true);
  }

  async function handleSavePenName(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!novel) return;
    setSavingPenName(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/novels/${novel.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName: penNameInput.trim() || null }),
      });
      const data = (await res.json()) as { novel?: NovelDTO; error?: string };
      if (!res.ok || !data.novel) {
        setSaveError(data.error ?? "작가명(예명) 저장에 실패했습니다.");
        return;
      }
      setNovel(data.novel);
      setEditingPenName(false);
      setSavedMessage("작가명(예명)이 저장되었습니다!");
    } catch {
      setSaveError("작가명 저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSavingPenName(false);
    }
  }

  async function handleGenerateEpisodeCover() {
    if (!novel) {
      setSaveError("먼저 작품을 생성한 뒤 회차 표지를 만들어 주세요.");
      return;
    }
    if (!title.trim() && !content.trim()) {
      setSaveError("회차 소제목이나 본문 내용을 조금 먼저 적어 주세요.");
      return;
    }

    setGeneratingEpCover(true);
    setSaveError(null);
    setEpCoverMessage(null);
    try {
      const res = await fetch("/api/covers/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "episode",
          novelId: novel.id,
          entryId: savedEntryId ?? undefined,
          episodeNumber: displayEpisodeNumber,
          episodeTitle: title.trim(),
          episodeContent: content,
          authorNote: authorNote.trim() || null,
        }),
      });
      const data = (await res.json()) as {
        blobKey?: string;
        usedNovelCoverReference?: boolean;
        error?: string;
      };
      if (!res.ok || !data.blobKey) {
        setSaveError(data.error ?? "회차 표지 자동 생성에 실패했습니다.");
        return;
      }
      setEpisodeCoverBlobKey(data.blobKey);
      setEpCoverMessage(
        data.usedNovelCoverReference
          ? "전체 표지 화풍에 맞춰 회차 표지를 생성했습니다!"
          : "회차 표지를 생성했습니다!"
      );
    } catch {
      setSaveError("회차 표지 생성 중 네트워크 오류가 발생했습니다.");
    } finally {
      setGeneratingEpCover(false);
    }
  }

  function insertSnippet(snippet: string) {
    const el = textareaRef.current;
    if (!el) {
      setContent((prev) => (prev ? `${prev}\n${snippet}` : snippet));
      return;
    }
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const nextValue =
      content.slice(0, start) + snippet + content.slice(end);
    setContent(nextValue);
    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + snippet.length;
      el.setSelectionRange(cursor, cursor);
    });
  }

  const previewParagraphs = useMemo(() => {
    return content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [content]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge className="bg-slate-900 text-white font-semibold">
              ✍️ 소설 집필실
            </Badge>
            <Link
              href={novel ? `/novel/${novel.slug}` : "/novel"}
              className="inline-flex items-center gap-1 font-medium text-stone-500 hover:text-[#1e3a5f] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{displayNovelTitle}</span>
            </Link>
            <span className="text-stone-300">/</span>
            <Badge className="bg-[#ebf0f5] text-[#1e3a5f] font-semibold">
              {loadingNovel
                ? "불러오는 중..."
                : `제 ${displayEpisodeNumber}화 ${savedEntryId ? "편집" : "집필 중"}`}
            </Badge>
            {savedMessage && (
              <Badge className="bg-emerald-100 text-emerald-700 gap-1">
                <CheckCircle2 className="h-3 w-3" />
                <span>{savedMessage}</span>
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
            <span>
              글자 수:{" "}
              <strong className="text-slate-900">
                {charCountWithSpaces.toLocaleString()}자
              </strong>{" "}
              (공백 제외 {charCountNoSpaces.toLocaleString()}자)
            </span>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => setMode("manuscript")}
              title="원고지 탭에서 미리보기"
              className="hover:text-[#1e3a5f] transition-colors"
            >
              원고지{" "}
              <strong className="text-slate-900 tabular-nums">
                {manuscriptPages200.toLocaleString()}매
              </strong>{" "}
              (200자 기준)
            </button>
            <span className="text-slate-300">|</span>
            {editingPenName ? (
              <form
                onSubmit={handleSavePenName}
                className="inline-flex flex-wrap items-center gap-1.5"
              >
                <span className="font-semibold text-[#1e3a5f]">
                  ✍️ 예명:
                </span>
                <Input
                  type="text"
                  value={penNameInput}
                  onChange={(e) => setPenNameInput(e.target.value)}
                  placeholder="작가명 입력"
                  className="h-7 w-36 rounded-lg bg-stone-50 px-2 text-xs"
                />
                <Button
                  type="submit"
                  size="xs"
                  disabled={savingPenName}
                  className="h-7 rounded-lg bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                >
                  {savingPenName ? "저장..." : "저장"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setEditingPenName(false)}
                  className="h-7 rounded-lg"
                >
                  취소
                </Button>
              </form>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span>
                  ✍️ 작가명(예명):{" "}
                  <strong className="text-stone-900">
                    {novel?.authorName || "미설정"}
                  </strong>
                </span>
                <button
                  type="button"
                  disabled={!novel}
                  onClick={openPenNameEditor}
                  className="rounded-md bg-stone-100 px-2 py-0.5 text-[12px] font-semibold text-[#1e3a5f] hover:bg-[#ebf0f5] disabled:opacity-50 transition-colors"
                >
                  {novel?.authorName ? "예명 수정" : "예명 설정"}
                </button>
              </span>
            )}
            {publishedLink && (
              <Link
                href={publishedLink}
                className="font-semibold text-[#1e3a5f] hover:underline"
              >
                📖 친구 공유 화면에서 방금 쓴 글 보기 →
              </Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 xl:shrink-0">
          <div className="inline-flex rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setMode("write")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "write"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-500 hover:text-stone-900"
              )}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>집필</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "preview"
                  ? "bg-white text-[#1e3a5f] shadow-xs"
                  : "text-stone-500 hover:text-stone-900"
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>독자 미리보기</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("manuscript")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "manuscript"
                  ? "bg-white text-[#1e3a5f] shadow-xs"
                  : "text-stone-500 hover:text-stone-900"
              )}
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              <span>원고지</span>
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFocusMode((v) => !v)}
            className="hidden lg:inline-flex rounded-xl h-9 bg-white"
          >
            {focusMode ? (
              <>
                <PanelRightOpen className="h-4 w-4 text-[#1e3a5f]" />
                <span>참고 서랍 열기</span>
              </>
            ) : (
              <>
                <PanelRightClose className="h-4 w-4 text-stone-500" />
                <span>집중 모드</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={savingAction !== null || loadingNovel || !novel}
            onClick={() => void handleSave("draft")}
            className="rounded-xl min-h-10 h-10 bg-white font-semibold"
          >
            {savingAction === "draft" ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#1e3a5f]" />
            ) : (
              <Save className="h-4 w-4 text-[#1e3a5f]" />
            )}
            <span>임시저장</span>
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={savingAction !== null || loadingNovel || !novel}
            onClick={() => void handleSave("published")}
            className="rounded-xl min-h-10 h-10 bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
          >
            {savingAction === "published" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>친구 공개 발행</span>
          </Button>
        </div>
      </div>

      {novelLoadError && !loadingNovel && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <span>
            아직 DB에 생성되지 않은 작품(`{slug}`)입니다. 먼저 작품을 만든 뒤
            집필해 주세요.
          </span>
          <Link
            href="/novel/new"
            className={cn(
              buttonVariants({ size: "xs" }),
              "rounded-lg bg-amber-600 text-white"
            )}
          >
            새 작품 만들기 →
          </Link>
        </div>
      )}

      {saveError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {saveError}
        </div>
      )}

      <div className="lg:hidden">
        <a
          href="#writer-reference-drawer"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 min-h-10 text-xs font-semibold text-[#1e3a5f]"
        >
          <span>🧰</span>
          <span>창고 참고 서랍(아이디어·로케·독후감·이전 화) 바로 보기 ↓</span>
        </a>
      </div>

      <div
        className={cn(
          "flex flex-col gap-6 items-start",
          !focusMode && "lg:flex-row"
        )}
      >
        <Card className="w-full min-w-0 flex-1 rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardContent className="p-5 sm:p-8 space-y-5">
            {mode === "write" ? (
              <>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="episode-title"
                    className="text-xs font-semibold text-slate-500"
                  >
                    제 {displayEpisodeNumber}화 소제목
                  </Label>
                  <Input
                    id="episode-title"
                    name="title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={`예: 제${displayEpisodeNumber}화. 보름달 밤의 마지막 열차`}
                    className="h-12 rounded-xl border-slate-200 bg-slate-50/70 px-4 text-base sm:text-lg font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>

                <div className="rounded-2xl border border-stone-200 bg-stone-50/60 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-bold text-stone-900">
                        제 {displayEpisodeNumber}화 표지 일러스트
                      </p>
                      <p className="text-[12px] text-stone-600">
                        {novel?.coverBlobKey
                          ? "전체 표지의 화풍과 분위기를 유지한 채 이번 화 내용에 맞춰 자동 생성합니다."
                          : "소제목과 본문 장면을 바탕으로 회차 표지를 그립니다. 작품 관리에서 전체 표지를 먼저 만들면 시리즈 통일감이 높아집니다."}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {episodeCoverBlobKey && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={generatingEpCover}
                          onClick={() => {
                            setEpisodeCoverBlobKey(null);
                            setEpCoverMessage(null);
                          }}
                          className="rounded-xl text-xs text-stone-500 hover:text-rose-600"
                        >
                          표지 제거
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        disabled={generatingEpCover || loadingNovel || !novel}
                        onClick={() => void handleGenerateEpisodeCover()}
                        className="rounded-xl bg-[#1e3a5f] text-white text-xs font-semibold hover:bg-[#162c49]"
                      >
                        {generatingEpCover ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>표지 그리는 중...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>
                              {episodeCoverBlobKey
                                ? "회차 표지 다시 생성"
                                : "본문으로 회차 표지 생성"}
                            </span>
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {epCoverMessage && (
                    <p className="text-[12px] font-semibold text-emerald-700">
                      {epCoverMessage}
                    </p>
                  )}

                  {episodeCoverBlobKey && (
                    <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getImageUrl(episodeCoverBlobKey) ?? ""}
                        alt={`제 ${displayEpisodeNumber}화 표지`}
                        className="w-full max-h-64 aspect-video object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">
                      빠른 입력:
                    </span>
                    <button
                      type="button"
                      onClick={() => insertSnippet("\n\n***\n\n")}
                      className="rounded-lg bg-white border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-[#1e3a5f] hover:text-[#1e3a5f] transition-colors"
                    >
                      장면 전환 ✦ ✦ ✦
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("「」")}
                      className="rounded-lg bg-white border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-[#1e3a5f] hover:text-[#1e3a5f] transition-colors"
                    >
                      대사 「 」
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("( )")}
                      className="rounded-lg bg-white border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-700 hover:border-[#1e3a5f] hover:text-[#1e3a5f] transition-colors"
                    >
                      속마음 ( )
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    엔터 두 번으로 문단 나누기
                  </span>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="episode-content" className="sr-only">
                    소설 본문
                  </Label>
                  <Textarea
                    ref={textareaRef}
                    id="episode-content"
                    name="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={18}
                    placeholder="편안한 마음으로 다음 장면을 이어 써 보세요. 오른쪽 참고 서랍에서 캐릭터 설정이나 로케 사진 메모를 보며 쓸 수 있어요!"
                    className="min-h-[460px] rounded-2xl border-slate-200 bg-slate-50/40 px-5 py-4 text-[16px] leading-8 text-slate-800 placeholder:text-slate-400"
                  />
                </div>

                <Separator />

                <div className="space-y-1.5">
                  <Label
                    htmlFor="author-note"
                    className="text-xs font-semibold text-slate-600"
                  >
                    ✍️ 작가의 말 (친구들에게 남기는 한마디)
                  </Label>
                  <Textarea
                    id="author-note"
                    name="authorNote"
                    value={authorNote}
                    onChange={(e) => setAuthorNote(e.target.value)}
                    rows={3}
                    placeholder="예: 이번 화는 지난주 여행에서 찍은 기차역 사진을 떠올리며 썼어요!"
                    className="min-h-20 rounded-xl border-stone-200 bg-stone-50/60 px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
              </>
            ) : mode === "manuscript" ? (
              <div className="@container space-y-4">
                {/* 참고 서랍이 열리면 에디터 열이 좁아지므로 화면 폭이 아니라 열 폭 기준으로 배치합니다. */}
                <div className="flex flex-col gap-3 border-b border-stone-200 pb-4 @xl:flex-row @xl:items-end @xl:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1e3a5f]">
                      {displayNovelTitle} · 제 {displayEpisodeNumber}화
                      (원고지 미리보기)
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-bold text-stone-900">
                      원고지로 몇 매일까?
                    </h2>
                    <p className="mt-1 text-[13px] text-stone-500">
                      공모전에 낼 때처럼 원고지 쓰는 법에 맞춰 한 칸씩 옮겨 본
                      모습입니다.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <SegmentedControl
                      ariaLabel="원고지 종류"
                      value={manuscriptFormat}
                      onChange={setManuscriptFormat}
                      options={[
                        { value: "200", label: "200자" },
                        { value: "400", label: "400자" },
                      ]}
                    />
                    <Link
                      href="/manuscript"
                      onClick={sendToManuscriptStudio}
                      className={cn(
                        buttonVariants({ size: "sm" }),
                        "h-9 rounded-xl bg-[#1e3a5f] px-3 text-xs font-semibold text-white hover:bg-[#162c49]"
                      )}
                    >
                      <Grid3x3 className="h-3.5 w-3.5" />
                      <span>원고지 변환실에서 설정·인쇄</span>
                    </Link>
                  </div>
                </div>

                <ManuscriptSummary
                  layout={manuscriptLayout}
                  formatId={manuscriptFormat}
                />
                <ManuscriptViewer
                  lines={manuscriptLayout.lines}
                  format={MANUSCRIPT_FORMATS[manuscriptFormat]}
                  ink="navy"
                  typeface="serif"
                  footerTitle={title.trim() || undefined}
                />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#1e3a5f]">
                      {displayNovelTitle}
                      {novel?.authorName ? ` · 지은이 ${novel.authorName}` : ""} ·
                      제 {displayEpisodeNumber}화 (미리보기)
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-bold text-stone-900">
                      {title.trim() ||
                        `제${displayEpisodeNumber}화 제목을 입력해 주세요`}
                    </h2>
                  </div>
                  <Badge variant="secondary">독자 뷰 시뮬레이션</Badge>
                </div>

                {episodeCoverBlobKey && (
                  <figure>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getImageUrl(episodeCoverBlobKey) ?? ""}
                      alt={`제 ${displayEpisodeNumber}화 표지`}
                      className="w-full aspect-video rounded-xl object-cover border border-stone-200"
                    />
                  </figure>
                )}

                <div className="prose-novel font-serif space-y-5 min-h-[340px] text-[17px] leading-8 text-stone-800">
                  {previewParagraphs.length === 0 ? (
                    <p className="text-sm text-stone-400 py-16 text-center">
                      아직 작성된 본문이 없습니다. &apos;집필&apos; 탭에서
                      이야기를 적어보세요.
                    </p>
                  ) : (
                    previewParagraphs.map((para, idx) =>
                      para === "***" ? (
                        <p
                          key={idx}
                          className="py-3 text-center text-sm tracking-[0.5em] text-[#1e3a5f]/70"
                        >
                          ✦ ✦ ✦
                        </p>
                      ) : (
                        <p key={idx} className="whitespace-pre-line">
                          {para}
                        </p>
                      )
                    )
                  )}
                </div>

                {authorNote.trim() && (
                  <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-1">
                    <p className="text-xs font-bold text-[#1e3a5f]">
                      ✍️{" "}
                      {novel?.authorName
                        ? `${novel.authorName} 작가의 말`
                        : "작가의 말"}
                    </p>
                    <p className="text-sm leading-relaxed text-slate-700">
                      {authorNote}
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {!focusMode && (
          <aside
            id="writer-reference-drawer"
            className="w-full lg:w-[340px] lg:shrink-0 lg:sticky lg:top-6 space-y-4 scroll-mt-20"
          >
            <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
              <CardHeader className="pb-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                    <span>🧰</span>
                    <span>창고 참고 서랍</span>
                  </CardTitle>
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickAdd((v) => !v);
                      setQuickError(null);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold transition-colors",
                      showQuickAdd
                        ? "bg-stone-200 text-stone-700"
                        : "bg-[#ebf0f5] text-[#1e3a5f] hover:bg-stone-200"
                    )}
                  >
                    {showQuickAdd ? (
                      <>
                        <X className="h-3 w-3" />
                        <span>닫기</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3 w-3" />
                        <span>빠른 메모</span>
                      </>
                    )}
                  </button>
                </div>
                <CardDescription className="text-xs leading-relaxed text-slate-500">
                  아이디어·메모·로케 사진·독후감·웹툰 연습을 보면서 필요한 내용을
                  바로 본문으로 불러오세요.
                </CardDescription>

                {drawerToast && (
                  <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>{drawerToast}</span>
                  </div>
                )}

                {showQuickAdd && (
                  <form
                    onSubmit={handleQuickAddSubmit}
                    className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 space-y-2"
                  >
                    <p className="text-[11px] font-bold text-amber-950">
                      💡 새 아이디어·메모 바로 저장
                    </p>
                    <Input
                      type="text"
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      placeholder="제목 (예: 3화 복선 메모)"
                      className="h-8 rounded-lg bg-white text-xs"
                    />
                    <Textarea
                      value={quickContent}
                      onChange={(e) => setQuickContent(e.target.value)}
                      rows={3}
                      placeholder="집필 중 떠오른 설정이나 대사를 적어두세요..."
                      className="min-h-16 rounded-lg bg-white text-xs"
                    />
                    {quickError && (
                      <p className="text-[11px] font-medium text-rose-600">
                        {quickError}
                      </p>
                    )}
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="submit"
                        size="xs"
                        disabled={quickSaving}
                        className="rounded-lg bg-amber-500 text-white hover:bg-amber-600"
                      >
                        {quickSaving ? "저장 중..." : "창고에 저장"}
                      </Button>
                    </div>
                  </form>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="search"
                    value={drawerQuery}
                    onChange={(e) => setDrawerQuery(e.target.value)}
                    placeholder="캐릭터·장소·책제목·태그 검색..."
                    className="h-10 rounded-xl bg-slate-50 pl-8 text-base sm:text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {DRAWER_TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setSelectedNoteId(null);
                        }}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
                          active
                            ? "bg-[#1e3a5f] text-white"
                            : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                        )}
                      >
                        <span>{tab.emoji}</span>
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </CardHeader>

              <CardContent className="space-y-2.5 pt-0">
                {activeTab === "prev" ? (
                  prevEpisode ? (
                    <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-2.5 max-h-96 overflow-y-auto">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1e3a5f]">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            제 {prevEpisode.episode ?? "?"}화 내용 확인
                          </span>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(prevEpisode.updatedAt).toLocaleDateString(
                            "ko-KR"
                          )}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        {prevEpisode.title}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                        {prevEpisode.content}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                      아직 이전 회차가 없습니다.
                    </div>
                  )
                ) : notesLoading ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    창고 자료를 불러오는 중...
                  </p>
                ) : filteredNotes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 space-y-2">
                    <p>
                      {drawerQuery.trim()
                        ? "검색어와 일치하는 자료가 없습니다."
                        : "등록된 창고 자료가 아직 없습니다."}
                    </p>
                    <Link
                      href={
                        activeTab === "all" ? "/idea/new" : `/${activeTab}/new`
                      }
                      className="inline-block font-semibold text-[#1e3a5f] hover:underline"
                    >
                      + 새{" "}
                      {activeTab === "all"
                        ? "아이디어·메모"
                        : DRAWER_TABS.find((t) => t.id === activeTab)?.label}{" "}
                      추가하기
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
                    {filteredNotes.map((note) => {
                      const expanded = selectedNoteId === note.id;
                      const isPinned = pinnedIds.includes(note.id);
                      const firstImg = note.images?.[0];
                      const imgUrl = getImageUrl(firstImg?.blobKey);
                      const cat = getCategoryBySlug(note.category);
                      const normalizedCat =
                        note.category === "memo" ? "idea" : note.category;

                      return (
                        <div
                          key={note.id}
                          className={cn(
                            "rounded-2xl border p-3.5 transition-colors space-y-2",
                            isPinned
                              ? "border-amber-300 bg-amber-50/40"
                              : expanded
                                ? "border-[#1e3a5f]/50 bg-[#ebf0f5]/40"
                                : "border-stone-200 bg-stone-50/50 hover:border-stone-300 hover:bg-white"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedNoteId(expanded ? null : note.id)
                              }
                              className="flex-1 text-left space-y-1"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                {cat && (
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                      cat.badgeClass
                                    )}
                                  >
                                    <span>{cat.emoji}</span>
                                    <span>{cat.label}</span>
                                  </span>
                                )}
                                {isPinned && (
                                  <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                    고정됨
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-slate-900">
                                {note.title}
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => togglePin(note.id)}
                              title={isPinned ? "고정 해제" : "상단에 고정"}
                              aria-label={isPinned ? "고정 해제" : "상단에 고정"}
                              className={cn(
                                "rounded-lg p-1.5 text-xs transition-colors shrink-0",
                                isPinned
                                  ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                                  : "text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                              )}
                            >
                              {isPinned ? (
                                <PinOff className="h-3.5 w-3.5" />
                              ) : (
                                <Pin className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          {imgUrl && (
                            <div className="relative group">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={imgUrl}
                                alt={note.title}
                                onClick={() =>
                                  setZoomedImage({
                                    url: imgUrl,
                                    title: note.title,
                                    place: firstImg?.place,
                                    caption: firstImg?.caption,
                                    snippet: buildInsertSnippet(note),
                                  })
                                }
                                className="h-28 w-full cursor-zoom-in rounded-xl object-cover border border-slate-200"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setZoomedImage({
                                    url: imgUrl,
                                    title: note.title,
                                    place: firstImg?.place,
                                    caption: firstImg?.caption,
                                    snippet: buildInsertSnippet(note),
                                  })
                                }
                                className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-1 text-[10px] font-semibold text-white hover:bg-slate-900 transition-colors"
                              >
                                <ZoomIn className="h-3 w-3" />
                                <span>크게 보기</span>
                              </button>
                            </div>
                          )}

                          {normalizedCat === "review" &&
                            (note.bookTitle || note.bookAuthor) && (
                              <p className="text-[11px] font-semibold text-purple-700">
                                📖 {note.bookTitle || "도서"}
                                {note.bookAuthor ? ` · ${note.bookAuthor}` : ""}
                              </p>
                            )}

                          {firstImg?.place && (
                            <p className="text-[11px] font-semibold text-sky-700">
                              📍 장소: {firstImg.place}
                            </p>
                          )}

                          {note.content && (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedNoteId(expanded ? null : note.id)
                              }
                              className="w-full text-left"
                            >
                              <p
                                className={cn(
                                  "text-xs leading-relaxed text-slate-600 whitespace-pre-line",
                                  !expanded && "line-clamp-3"
                                )}
                              >
                                {note.content}
                              </p>
                            </button>
                          )}

                          {expanded && firstImg?.caption && (
                            <p className="text-[11px] text-slate-500 bg-white/80 rounded-lg px-2.5 py-1.5 border border-slate-200/70">
                              💬 {firstImg.caption}
                            </p>
                          )}

                          {note.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {note.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-200/70"
                                >
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                            <button
                              type="button"
                              onClick={() =>
                                handlePullSnippet(buildInsertSnippet(note))
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#ebf0f5] px-2.5 py-1 text-[12px] font-semibold text-[#1e3a5f] hover:bg-stone-200 transition-colors"
                            >
                              <ArrowDownToLine className="h-3 w-3" />
                              <span>본문에 불러오기</span>
                            </button>

                            <Link
                              href={`/${normalizedCat}/${note.id}`}
                              className="text-[12px] font-medium text-stone-500 hover:text-[#1e3a5f] transition-colors"
                            >
                              상세 열기 →
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <Separator className="my-2" />

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="shrink-0">서랍 이동:</span>
                  <div className="flex flex-wrap justify-end gap-2 font-semibold">
                    <Link href="/idea" className="hover:text-amber-700">
                      아이디어·메모
                    </Link>
                    <Link href="/location" className="hover:text-sky-600">
                      로케
                    </Link>
                    <Link href="/review" className="hover:text-purple-600">
                      독후감
                    </Link>
                    <Link href="/webtoon" className="hover:text-rose-600">
                      웹툰
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>
        )}
      </div>

      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImage.title}
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {zoomedImage.title}
                </h3>
                {zoomedImage.place && (
                  <p className="text-xs font-medium text-sky-700">
                    📍 {zoomedImage.place}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center max-h-[65vh] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={zoomedImage.url}
                alt={zoomedImage.title}
                className="max-h-[65vh] w-auto object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-slate-50">
              <p className="text-xs text-slate-600">
                {zoomedImage.caption || "집필 참고용 이미지입니다."}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    handlePullSnippet(zoomedImage.snippet);
                    setZoomedImage(null);
                  }}
                  className="rounded-xl bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                >
                  <ArrowDownToLine className="h-3.5 w-3.5" />
                  <span>설명을 본문에 불러오기</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setZoomedImage(null)}
                  className="rounded-xl bg-white"
                >
                  닫기
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
