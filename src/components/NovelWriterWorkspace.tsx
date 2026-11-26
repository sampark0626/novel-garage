"use client";

import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  PanelRightClose,
  PanelRightOpen,
  PenLine,
  Save,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { DEMO_EPISODES, DEMO_GARAGE_NOTES } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

type DrawerTab = "idea" | "location" | "memo" | "prev";

interface NovelWriterWorkspaceProps {
  slug: string;
  novelTitle: string;
  nextEpisode: number;
}

const DRAWER_TABS: readonly { id: DrawerTab; label: string; emoji: string }[] = [
  { id: "idea", label: "아이디어", emoji: "💡" },
  { id: "location", label: "로케 사진", emoji: "📷" },
  { id: "memo", label: "메모", emoji: "📝" },
  { id: "prev", label: "이전 화", emoji: "📖" },
];

export function NovelWriterWorkspace({
  slug,
  novelTitle,
  nextEpisode,
}: NovelWriterWorkspaceProps) {
  const storageKey = `novel-garage-draft-${slug}`;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [authorNote, setAuthorNote] = useState("");
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [focusMode, setFocusMode] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>("idea");
  const [drawerQuery, setDrawerQuery] = useState("");
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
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
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  const charCountWithSpaces = content.length;
  const charCountNoSpaces = useMemo(
    () => content.replace(/\s+/g, "").length,
    [content]
  );

  const filteredNotes = useMemo(() => {
    if (activeTab === "prev") return [];
    const q = drawerQuery.trim().toLowerCase();
    return DEMO_GARAGE_NOTES.filter((note) => {
      if (note.category !== activeTab) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.summary.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeTab, drawerQuery]);

  const prevEpisode = DEMO_EPISODES[DEMO_EPISODES.length - 1];

  function handleSaveDraft() {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ title, content, authorNote, savedAt: Date.now() })
      );
      setSavedMessage("방금 브라우저에 임시저장됨");
      window.setTimeout(() => setSavedMessage(null), 3000);
    } catch {
      setSavedMessage("임시저장에 실패했습니다");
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
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Link
              href={`/novel/${slug}`}
              className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-indigo-600 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{novelTitle}</span>
            </Link>
            <span className="text-slate-300">/</span>
            <Badge className="bg-indigo-100 text-indigo-700 font-semibold">
              제 {nextEpisode}화 집필 중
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
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode("write")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                mode === "write"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>집필</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                mode === "preview"
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>독자 미리보기</span>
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
                <PanelRightOpen className="h-4 w-4 text-indigo-600" />
                <span>참고 서랍 열기</span>
              </>
            ) : (
              <>
                <PanelRightClose className="h-4 w-4 text-slate-500" />
                <span>집중 모드</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSaveDraft}
            className="rounded-xl min-h-10 h-10 bg-white font-semibold"
          >
            <Save className="h-4 w-4 text-indigo-600" />
            <span>임시저장</span>
          </Button>

          <Button
            type="button"
            size="sm"
            disabled
            className="rounded-xl min-h-10 h-10 font-semibold"
            title="Phase 2 DB 연동 후 활성화됩니다"
          >
            <span>친구 공개 발행 (DB 연동 예정)</span>
          </Button>
        </div>
      </div>

      <div className="lg:hidden">
        <a
          href="#writer-reference-drawer"
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 min-h-10 text-xs font-semibold text-indigo-700"
        >
          <span>🧰</span>
          <span>창고 참고 서랍(아이디어·로케·이전 화) 바로 보기 ↓</span>
        </a>
      </div>

      <div
        className={cn(
          "flex flex-col gap-6 items-start",
          !focusMode && "lg:flex-row"
        )}
      >
        <Card className="w-full min-w-0 flex-1 rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
          <CardContent className="p-6 sm:p-8 space-y-5">
            {mode === "write" ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="episode-title" className="text-xs font-semibold text-slate-500">
                    제 {nextEpisode}화 소제목
                  </Label>
                  <Input
                    id="episode-title"
                    name="title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={`예: 제${nextEpisode}화. 보름달 밤의 마지막 열차`}
                    className="h-12 rounded-xl border-slate-200 bg-slate-50/70 px-4 text-lg font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">
                      빠른 입력:
                    </span>
                    <button
                      type="button"
                      onClick={() => insertSnippet("\n\n***\n\n")}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
                    >
                      장면 전환 ✦ ✦ ✦
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("「」")}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
                    >
                      대사 「 」
                    </button>
                    <button
                      type="button"
                      onClick={() => insertSnippet("( )")}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition-colors"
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
                    className="min-h-20 rounded-xl border-slate-200 bg-indigo-50/30 px-3.5 py-2.5 text-base sm:text-sm"
                  />
                </div>
              </>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-indigo-600">
                      {novelTitle} · 제 {nextEpisode}화 (미리보기)
                    </p>
                    <h2 className="mt-1 text-2xl font-bold text-slate-900">
                      {title.trim() || `제${nextEpisode}화 제목을 입력해 주세요`}
                    </h2>
                  </div>
                  <Badge variant="secondary">독자 뷰 시뮬레이션</Badge>
                </div>

                <div className="space-y-5 min-h-[340px] text-[17px] leading-8 text-slate-800">
                  {previewParagraphs.length === 0 ? (
                    <p className="text-sm text-slate-400 py-16 text-center">
                      아직 작성된 본문이 없습니다. &apos;집필&apos; 탭에서 이야기를
                      적어보세요.
                    </p>
                  ) : (
                    previewParagraphs.map((para, idx) =>
                      para === "***" ? (
                        <p
                          key={idx}
                          className="py-3 text-center text-sm tracking-[0.5em] text-indigo-400"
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
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-1">
                    <p className="text-xs font-bold text-indigo-900">
                      ✍️ 작가의 말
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
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                    <span>🧰</span>
                    <span>창고 참고 서랍</span>
                  </CardTitle>
                  <Badge className="bg-amber-100 text-amber-800 text-[10px]">
                    예시 자료
                  </Badge>
                </div>
                <CardDescription className="text-xs leading-relaxed text-slate-500">
                  집필 화면을 나가지 않고 설정·로케 사진·이전 회차 내용을 바로
                  확인하세요.
                </CardDescription>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="search"
                    value={drawerQuery}
                    onChange={(e) => setDrawerQuery(e.target.value)}
                    placeholder="캐릭터·장소·메모 검색..."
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
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all",
                          active
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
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
                  <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>제 {prevEpisode.episode}화 줄거리 확인</span>
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {prevEpisode.publishedAt}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {prevEpisode.title}
                    </p>
                    <div className="space-y-2 text-xs leading-relaxed text-slate-600">
                      {prevEpisode.paragraphs.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                  </div>
                ) : filteredNotes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                    검색 조건에 맞는 창고 자료가 없습니다.
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const expanded = selectedNoteId === note.id;
                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() =>
                          setSelectedNoteId(expanded ? null : note.id)
                        }
                        className={cn(
                          "w-full text-left rounded-2xl border p-3.5 transition-all",
                          expanded
                            ? "border-indigo-300 bg-indigo-50/40 shadow-xs"
                            : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900">
                            {note.title}
                          </p>
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {note.summary}
                        </p>
                        {expanded && (
                          <div className="mt-2.5 pt-2.5 border-t border-indigo-100 space-y-1.5">
                            {note.place && (
                              <p className="text-[11px] font-semibold text-sky-700">
                                📍 촬영 장소: {note.place}
                              </p>
                            )}
                            <p className="text-xs leading-relaxed text-slate-700">
                              {note.detail}
                            </p>
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1">
                          {note.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 border border-slate-200/70"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })
                )}

                <Separator className="my-2" />

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>전체 서랍으로 이동:</span>
                  <div className="flex gap-2 font-semibold">
                    <Link href="/idea" className="hover:text-indigo-600">
                      아이디어
                    </Link>
                    <Link href="/location" className="hover:text-sky-600">
                      로케
                    </Link>
                    <Link href="/memo" className="hover:text-emerald-600">
                      메모
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>
        )}
      </div>
    </div>
  );
}
