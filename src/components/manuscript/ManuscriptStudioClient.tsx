"use client";

import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Grid3x3,
  Loader2,
  NotebookPen,
  RotateCcw,
  X,
} from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  MANUSCRIPT_INKS,
  MANUSCRIPT_TYPEFACES,
  type ManuscriptInk,
  type ManuscriptTypeface,
} from "@/components/manuscript/ManuscriptSheet";
import { ManuscriptSummary } from "@/components/manuscript/ManuscriptSummary";
import { ManuscriptViewer } from "@/components/manuscript/ManuscriptViewer";
import { SegmentedControl } from "@/components/manuscript/SegmentedControl";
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
import { Textarea } from "@/components/ui/textarea";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";
import {
  layoutManuscript,
  MANUSCRIPT_FORMATS,
  MANUSCRIPT_RULES,
  PAGE_TARGET_PRESETS,
  AROUND_TOLERANCE,
  CONTEST_TARGET_PRESETS,
  type ManuscriptFormatId,
  type PageTarget,
} from "@/lib/manuscript";
import {
  clearManuscriptImport,
  peekManuscriptImport,
} from "@/lib/manuscript-handoff";
import type { EntryDTO, NovelDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "novel-garage-manuscript-v1";

const presetChipClass =
  "rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[12px] font-medium text-stone-700 hover:border-[#1e3a5f] hover:text-[#1e3a5f] transition-colors tabular-nums";
const presetChipActiveClass =
  "border-[#1e3a5f] bg-[#ebf0f5] text-[#1e3a5f] font-semibold";

interface StudioState {
  title: string;
  affiliation: string;
  author: string;
  body: string;
  formatId: ManuscriptFormatId;
  showHeader: boolean;
  keepBlankLines: boolean;
  typeface: ManuscriptTypeface;
  ink: ManuscriptInk;
  targetMin: string;
  targetMax: string;
  targetUnit: ManuscriptFormatId;
}

const DEFAULT_STATE: StudioState = {
  title: "",
  affiliation: "",
  author: "",
  body: "",
  formatId: "200",
  showHeader: true,
  keepBlankLines: false,
  typeface: "serif",
  ink: "navy",
  targetMin: "",
  targetMax: "",
  targetUnit: "200",
};

function restoreState(raw: unknown): StudioState {
  if (!raw || typeof raw !== "object") return DEFAULT_STATE;
  const v = raw as Record<string, unknown>;
  const str = (key: keyof StudioState) =>
    typeof v[key] === "string" ? (v[key] as string) : (DEFAULT_STATE[key] as string);
  const bool = (key: keyof StudioState) =>
    typeof v[key] === "boolean" ? (v[key] as boolean) : (DEFAULT_STATE[key] as boolean);
  const formatOf = (key: keyof StudioState): ManuscriptFormatId =>
    v[key] === "400" ? "400" : "200";

  return {
    title: str("title"),
    affiliation: str("affiliation"),
    author: str("author"),
    body: str("body"),
    formatId: formatOf("formatId"),
    showHeader: bool("showHeader"),
    keepBlankLines: bool("keepBlankLines"),
    typeface: v.typeface === "hand" ? "hand" : "serif",
    ink: v.ink === "vermilion" ? "vermilion" : "navy",
    targetMin: str("targetMin"),
    targetMax: str("targetMax"),
    targetUnit: formatOf("targetUnit"),
  };
}

function readInitialState(): { state: StudioState; notice: string | null } {
  if (typeof window === "undefined") {
    return { state: DEFAULT_STATE, notice: null };
  }

  let state = DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = restoreState(JSON.parse(raw));
  } catch {
    // 손상된 저장본은 무시합니다.
  }

  const imported = peekManuscriptImport();
  if (imported) {
    return {
      state: {
        ...state,
        title: imported.title,
        author: imported.author ?? state.author,
        body: imported.body,
      },
      notice: `집필실에서 ‘${imported.label}’ 원고를 가져왔어요.`,
    };
  }

  return { state, notice: null };
}

function toPageNumber(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function ManuscriptStudioClient() {
  const [initial] = useState(readInitialState);

  const [title, setTitle] = useState(initial.state.title);
  const [affiliation, setAffiliation] = useState(initial.state.affiliation);
  const [author, setAuthor] = useState(initial.state.author);
  const [body, setBody] = useState(initial.state.body);
  const [formatId, setFormatId] = useState(initial.state.formatId);
  const [showHeader, setShowHeader] = useState(initial.state.showHeader);
  const [keepBlankLines, setKeepBlankLines] = useState(
    initial.state.keepBlankLines
  );
  const [typeface, setTypeface] = useState(initial.state.typeface);
  const [ink, setInk] = useState(initial.state.ink);
  const [targetMin, setTargetMin] = useState(initial.state.targetMin);
  const [targetMax, setTargetMax] = useState(initial.state.targetMax);
  const [targetUnit, setTargetUnit] = useState(initial.state.targetUnit);
  const [notice, setNotice] = useState<string | null>(initial.notice);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [novels, setNovels] = useState<NovelDTO[] | null>(null);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [selectedNovel, setSelectedNovel] = useState<NovelDTO | null>(null);
  const [episodes, setEpisodes] = useState<EntryDTO[] | null>(null);
  const [episodesLoading, setEpisodesLoading] = useState(false);

  useEffect(() => {
    clearManuscriptImport();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const snapshot: StudioState = {
        title,
        affiliation,
        author,
        body,
        formatId,
        showHeader,
        keepBlankLines,
        typeface,
        ink,
        targetMin,
        targetMax,
        targetUnit,
      };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // 저장 공간이 부족하면 조용히 넘어갑니다.
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    title,
    affiliation,
    author,
    body,
    formatId,
    showHeader,
    keepBlankLines,
    typeface,
    ink,
    targetMin,
    targetMax,
    targetUnit,
  ]);

  const deferredBody = useDeferredValue(body);
  const layout = useMemo(
    () =>
      layoutManuscript(
        { title, affiliation, author, body: deferredBody },
        { showHeader, keepBlankLines }
      ),
    [title, affiliation, author, deferredBody, showHeader, keepBlankLines]
  );

  // 지금 넣은 기준이 프리셋과 똑같으면 그 이름을 칩 강조·게이지 문구에 씁니다.
  const targetMinNumber = toPageNumber(targetMin);
  const targetMaxNumber = toPageNumber(targetMax);
  const matchesPreset = (preset: { min: number; max: number }) =>
    targetUnit === "200" &&
    targetMinNumber === preset.min &&
    targetMaxNumber === preset.max;
  const activeContest = CONTEST_TARGET_PRESETS.find(matchesPreset) ?? null;
  const targetPresetLabel =
    activeContest?.name ?? PAGE_TARGET_PRESETS.find(matchesPreset)?.label ?? null;

  const target: PageTarget | null = useMemo(() => {
    if (targetMinNumber === null && targetMaxNumber === null) return null;
    return {
      min: targetMinNumber,
      max: targetMaxNumber,
      formatId: targetUnit,
      label: targetPresetLabel,
    };
  }, [targetMinNumber, targetMaxNumber, targetUnit, targetPresetLabel]);

  const applyTargetPreset = (min: number, max: number) => {
    setTargetUnit("200");
    setTargetMin(String(min));
    setTargetMax(String(max));
  };

  const format = MANUSCRIPT_FORMATS[formatId];
  const charsWithSpaces = body.replace(/\r?\n/g, "").length;
  const charsNoSpaces = body.replace(/\s/g, "").length;

  function applyManuscript(next: {
    title: string;
    author?: string | null;
    body: string;
    message: string;
  }) {
    if (
      body.trim() &&
      body.trim() !== next.body.trim() &&
      !window.confirm("지금 입력된 본문을 새 원고로 바꿀까요?")
    ) {
      return;
    }
    setTitle(next.title);
    if (next.author) setAuthor(next.author);
    setBody(next.body);
    setNotice(next.message);
  }

  function loadDemo() {
    const demo = DEMO_EPISODES[0];
    applyManuscript({
      title: demo.title,
      body: demo.paragraphs.join("\n\n"),
      message: `예시 글을 넣었어요 · ${DEMO_NOVEL.title} 1화 (예시 데이터)`,
    });
  }

  async function toggleLibrary() {
    const nextOpen = !libraryOpen;
    setLibraryOpen(nextOpen);
    if (!nextOpen || novels !== null || libraryLoading) return;

    setLibraryLoading(true);
    setLibraryError(null);
    try {
      const res = await fetch("/api/novels", { cache: "no-store" });
      const data = (await res.json()) as { novels?: NovelDTO[]; error?: string };
      if (!res.ok) {
        setLibraryError(data.error ?? "작품 목록을 불러오지 못했습니다.");
      } else {
        setNovels(data.novels ?? []);
      }
    } catch {
      setLibraryError("작품 목록을 불러오지 못했습니다.");
    } finally {
      setLibraryLoading(false);
    }
  }

  async function selectNovel(novel: NovelDTO) {
    setSelectedNovel(novel);
    setEpisodes(null);
    setEpisodesLoading(true);
    setLibraryError(null);
    try {
      const res = await fetch(
        `/api/novels?slug=${encodeURIComponent(novel.slug)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as { episodes?: EntryDTO[]; error?: string };
      if (!res.ok) {
        setLibraryError(data.error ?? "회차를 불러오지 못했습니다.");
      } else {
        setEpisodes(data.episodes ?? []);
      }
    } catch {
      setLibraryError("회차를 불러오지 못했습니다.");
    } finally {
      setEpisodesLoading(false);
    }
  }

  function loadEpisode(novel: NovelDTO, episode: EntryDTO) {
    applyManuscript({
      title: episode.title,
      author: novel.authorName,
      body: episode.content,
      message: `‘${novel.title}’ ${episode.episode ?? ""}화 원고를 불러왔어요.`,
    });
  }

  function loadAllEpisodes(novel: NovelDTO, list: EntryDTO[]) {
    applyManuscript({
      title: novel.title,
      author: novel.authorName,
      body: list
        .map((ep) => ep.content.trim())
        .filter(Boolean)
        .join("\n\n***\n\n"),
      message: `‘${novel.title}’ 전체 ${list.length}개 회차를 이어 붙였어요.`,
    });
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 border-b border-stone-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white">
            <Grid3x3 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-[#1e3a5f]">
              문학상 · 공모전 준비
            </p>
            <h1 className="font-serif text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              원고지 변환실
            </h1>
            <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-stone-600">
              공모전에 낼 글을 원고지 쓰는 법에 맞춰 한 칸씩 옮겨 적고, 몇
              매인지 바로 확인하세요. 완성된 원고지는 인쇄하거나 PDF로 저장할 수
              있어요.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={loadDemo}
            className="h-10 rounded-xl bg-white px-3.5 font-semibold"
          >
            <NotebookPen className="text-[#1e3a5f]" />
            <span>예시 글로 체험하기</span>
          </Button>
          <Button
            type="button"
            onClick={() => void toggleLibrary()}
            aria-expanded={libraryOpen}
            className="h-10 rounded-xl bg-[#1e3a5f] px-3.5 font-semibold text-white hover:bg-[#162c49]"
          >
            <BookOpen />
            <span>내 작품에서 불러오기</span>
            <ChevronDown
              className={cn(
                "transition-transform duration-200",
                libraryOpen && "rotate-180"
              )}
            />
          </Button>
        </div>
      </section>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] font-semibold text-emerald-700">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="안내 닫기"
            className="rounded-lg p-1 text-emerald-700/70 hover:bg-emerald-100 hover:text-emerald-800"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {libraryOpen && (
        <Card className="rounded-2xl border border-stone-200 bg-white ring-0">
          <CardHeader className="pb-1">
            <CardTitle className="flex items-center gap-1.5 text-base font-bold text-stone-900">
              <span>📖</span>
              <span>내 작품에서 원고 불러오기</span>
            </CardTitle>
            <CardDescription className="text-[13px] text-stone-500">
              집필실에 저장한 회차를 골라 원고지로 옮깁니다. 여러 회차를 하나의
              응모작으로 낼 때는 전체 회차를 이어 붙이세요.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {libraryLoading ? (
              <p className="flex items-center gap-2 py-3 text-[13px] text-stone-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#1e3a5f]" />
                책장을 불러오는 중...
              </p>
            ) : libraryError && !novels ? (
              <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-[13px] text-stone-600">
                {libraryError} 아래 본문 칸에 글을 직접 붙여 넣어도 됩니다.
              </p>
            ) : novels && novels.length === 0 ? (
              <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50 px-4 py-3 text-[13px] text-stone-600">
                아직 만든 작품이 없습니다. 본문 칸에 글을 직접 붙여 넣어 보세요.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {(novels ?? []).map((novel) => {
                    const active = selectedNovel?.id === novel.id;
                    return (
                      <button
                        key={novel.id}
                        type="button"
                        onClick={() => void selectNovel(novel)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors",
                          active
                            ? "bg-[#1e3a5f] text-white"
                            : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                        )}
                      >
                        <span className="max-w-48 truncate">{novel.title}</span>
                        <span
                          className={cn(
                            "tabular-nums",
                            active ? "text-white/70" : "text-stone-400"
                          )}
                        >
                          {novel.totalEpisodes ?? 0}화
                        </span>
                      </button>
                    );
                  })}
                </div>

                {selectedNovel &&
                  (episodesLoading ? (
                    <p className="flex items-center gap-2 py-2 text-[13px] text-stone-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1e3a5f]" />
                      회차를 불러오는 중...
                    </p>
                  ) : libraryError ? (
                    <p className="text-[13px] font-medium text-rose-600">
                      {libraryError}
                    </p>
                  ) : episodes && episodes.length === 0 ? (
                    <p className="text-[13px] text-stone-500">
                      이 작품에는 아직 저장된 회차가 없습니다.
                    </p>
                  ) : episodes ? (
                    <div className="overflow-hidden rounded-xl border border-stone-200">
                      <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-3.5 py-2">
                        <span className="text-[12px] font-semibold text-stone-500">
                          {selectedNovel.title} · 회차 {episodes.length}개
                        </span>
                        <button
                          type="button"
                          onClick={() => loadAllEpisodes(selectedNovel, episodes)}
                          className="rounded-lg bg-[#ebf0f5] px-2.5 py-1 text-[12px] font-semibold text-[#1e3a5f] hover:bg-stone-200 transition-colors"
                        >
                          전체 회차 이어 붙이기
                        </button>
                      </div>
                      <ul className="max-h-72 divide-y divide-stone-200 overflow-y-auto">
                        {episodes.map((ep) => (
                          <li
                            key={ep.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-bold text-stone-900">
                                {ep.episode ? `제 ${ep.episode}화 · ` : ""}
                                {ep.title}
                              </p>
                              <p className="text-[12px] text-stone-500 tabular-nums">
                                {ep.content.replace(/\s/g, "").length.toLocaleString()}
                                자 · {ep.status === "published" ? "발행" : "임시저장"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => loadEpisode(selectedNovel, ep)}
                              className="shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[12px] font-semibold text-stone-700 hover:border-[#1e3a5f] hover:text-[#1e3a5f] transition-colors"
                            >
                              불러오기
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null)}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <div className="min-w-0 space-y-5">
          <Card className="rounded-2xl border border-stone-200 bg-white ring-0">
            <CardHeader className="pb-1">
              <CardTitle className="flex items-center gap-1.5 text-base font-bold text-stone-900">
                <span>📝</span>
                <span>응모 원고</span>
              </CardTitle>
              <CardDescription className="text-[13px] text-stone-500">
                한글·워드에서 쓴 글을 그대로 붙여 넣어도 됩니다. 원고지 쓰는 법에
                맞게 칸과 줄이 자동으로 정리돼요.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="manuscript-title"
                  className="text-xs font-semibold text-stone-500"
                >
                  작품 제목
                </Label>
                <Input
                  id="manuscript-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 멈춰 있던 시계가 다시 돌기 시작했다"
                  className="h-11 rounded-xl border-stone-200 bg-stone-50/70 px-3.5 font-serif text-base font-bold text-stone-900 placeholder:font-sans placeholder:font-normal"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="manuscript-affiliation"
                    className="text-xs font-semibold text-stone-500"
                  >
                    소속 (선택)
                  </Label>
                  <Input
                    id="manuscript-affiliation"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    placeholder="예: 새싹초등학교 5학년"
                    className="h-10 rounded-xl border-stone-200 bg-stone-50/70 px-3.5 text-base sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="manuscript-author"
                    className="text-xs font-semibold text-stone-500"
                  >
                    이름 (선택)
                  </Label>
                  <Input
                    id="manuscript-author"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="예: 김준선"
                    className="h-10 rounded-xl border-stone-200 bg-stone-50/70 px-3.5 text-base sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/70 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-stone-800">
                    원고 첫머리에 제목·이름 쓰기
                  </p>
                  <p className="text-[12px] text-stone-500">
                    이름을 가리고 심사하는 공모전은 이름을 빼고 출력하세요.
                  </p>
                </div>
                <SegmentedControl
                  ariaLabel="제목·이름 쓰기"
                  value={showHeader ? "on" : "off"}
                  onChange={(v) => setShowHeader(v === "on")}
                  options={[
                    { value: "on", label: "쓰기" },
                    { value: "off", label: "빼기" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-end justify-between gap-2">
                  <Label
                    htmlFor="manuscript-body"
                    className="text-xs font-semibold text-stone-500"
                  >
                    본문
                  </Label>
                  {body && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm("본문을 모두 지울까요?")) {
                          setBody("");
                          setNotice(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-stone-500 hover:text-rose-600 transition-colors"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>본문 비우기</span>
                    </button>
                  )}
                </div>
                <Textarea
                  id="manuscript-body"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    "응모할 글을 붙여 넣거나 바로 써 보세요.\n\n엔터로 줄을 바꾸면 새 문단이 되고, 원고지에서는 첫 칸을 비워 들여 씁니다. 장면을 나눌 때는 *** 를 한 줄에 쓰세요."
                  }
                  className="h-[440px] min-h-60 resize-y rounded-2xl border-stone-200 bg-stone-50/40 px-4 py-3.5 font-serif text-[15px] leading-7 text-stone-800 placeholder:font-sans placeholder:text-stone-400"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <p className="text-[12px] text-stone-500 tabular-nums">
                    글자 수{" "}
                    <strong className="text-stone-800">
                      {charsWithSpaces.toLocaleString()}자
                    </strong>{" "}
                    (공백 제외 {charsNoSpaces.toLocaleString()}자) · 문단{" "}
                    {layout.stats.paragraphs.toLocaleString()}개
                  </p>
                  <SegmentedControl
                    ariaLabel="빈 줄 처리"
                    value={keepBlankLines ? "keep" : "collapse"}
                    onChange={(v) => setKeepBlankLines(v === "keep")}
                    options={[
                      {
                        value: "collapse",
                        label: "빈 줄 없애기",
                        title: "원고지 규칙대로 문단은 줄 바꿈과 들여쓰기로만 나눕니다.",
                      },
                      {
                        value: "keep",
                        label: "빈 줄 살리기",
                        title: "문단 사이 빈 줄을 원고지에서도 한 줄 비웁니다.",
                      },
                    ]}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-stone-200 bg-white ring-0">
            <CardHeader className="pb-1">
              <CardTitle className="flex items-center gap-1.5 text-base font-bold text-stone-900">
                <span>🏆</span>
                <span>공모 기준 분량</span>
              </CardTitle>
              <CardDescription className="text-[13px] text-stone-500">
                공모 요강에 적힌 분량을 넣으면 지금 원고가 기준에 맞는지 알려 줘요.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-stone-500">
                    기준 원고지
                  </span>
                  <SegmentedControl
                    ariaLabel="공모 기준 원고지"
                    value={targetUnit}
                    onChange={setTargetUnit}
                    options={[
                      { value: "200", label: "200자" },
                      { value: "400", label: "400자" },
                    ]}
                  />
                </div>
                <div className="flex items-end gap-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="target-min"
                      className="text-xs font-semibold text-stone-500"
                    >
                      최소 매수
                    </Label>
                    <Input
                      id="target-min"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={targetMin}
                      onChange={(e) => setTargetMin(e.target.value)}
                      placeholder="70"
                      className="h-10 w-24 rounded-xl border-stone-200 bg-stone-50/70 px-3 text-base tabular-nums sm:text-sm"
                    />
                  </div>
                  <span className="pb-2.5 text-stone-400">~</span>
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="target-max"
                      className="text-xs font-semibold text-stone-500"
                    >
                      최대 매수
                    </Label>
                    <Input
                      id="target-max"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={targetMax}
                      onChange={(e) => setTargetMax(e.target.value)}
                      placeholder="80"
                      className="h-10 w-24 rounded-xl border-stone-200 bg-stone-50/70 px-3 text-base tabular-nums sm:text-sm"
                    />
                  </div>
                </div>
                {(targetMin || targetMax) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTargetMin("");
                      setTargetMax("");
                    }}
                    className="mb-1 rounded-lg text-xs text-stone-500"
                  >
                    기준 지우기
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 text-[12px] font-semibold text-stone-500">
                  공모전 요강:
                </span>
                {CONTEST_TARGET_PRESETS.map((preset) => {
                  const active = activeContest?.id === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      title={`${preset.edition} · ${preset.rule}`}
                      onClick={() => applyTargetPreset(preset.min, preset.max)}
                      className={cn(presetChipClass, active && presetChipActiveClass)}
                    >
                      {preset.name}
                      <span className={cn("mx-1", active ? "text-[#1e3a5f]/60" : "text-stone-400")}>
                        ·
                      </span>
                      {preset.genre} {preset.nominal}매 내외
                    </button>
                  );
                })}
              </div>

              {activeContest && (
                <div className="rounded-xl border border-[#1e3a5f]/15 bg-[#ebf0f5]/60 px-3 py-2.5 text-[12px] leading-relaxed text-stone-600">
                  <p>
                    <span className="font-semibold text-[#1e3a5f]">
                      {activeContest.name}
                    </span>{" "}
                    {activeContest.edition}: {activeContest.rule}
                  </p>
                  <p className="mt-0.5 text-stone-500 tabular-nums">
                    &lsquo;내외&rsquo;는 정해진 범위가 없어 ±
                    {Math.round(AROUND_TOLERANCE * 100)}%(
                    {activeContest.min}~{activeContest.max}매)로 잡았어요. 요강은
                    회차마다 바뀔 수 있으니 응모 전 사계절출판사 공고를 꼭
                    확인하세요.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 text-[12px] font-semibold text-stone-500">
                  자주 보이는 분량 예시:
                </span>
                {PAGE_TARGET_PRESETS.map((preset) => {
                  const active =
                    !activeContest && targetPresetLabel === preset.label;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyTargetPreset(preset.min, preset.max)}
                      className={cn(presetChipClass, active && presetChipActiveClass)}
                    >
                      {preset.label} {preset.min}~{preset.max}매
                    </button>
                  );
                })}
              </div>
              <p className="text-[12px] leading-relaxed text-stone-500">
                예시는 200자 원고지 기준이며 공모전마다 다릅니다. 응모하는 대회의
                요강에 적힌 분량을 꼭 확인하세요.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <ManuscriptSummary layout={layout} formatId={formatId} target={target} />

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-stone-200 bg-white px-3.5 py-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-stone-500">
                원고지
              </span>
              <SegmentedControl
                ariaLabel="원고지 종류"
                value={formatId}
                onChange={setFormatId}
                className="w-full"
                options={[
                  { value: "200", label: "200자", title: "20칸 × 10줄" },
                  { value: "400", label: "400자", title: "20칸 × 20줄" },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-stone-500">
                글씨
              </span>
              <SegmentedControl
                ariaLabel="원고지 글씨체"
                value={typeface}
                onChange={setTypeface}
                className="w-full"
                options={(
                  Object.keys(MANUSCRIPT_TYPEFACES) as ManuscriptTypeface[]
                ).map((key) => ({
                  value: key,
                  label: (
                    <span className={MANUSCRIPT_TYPEFACES[key].previewClass}>
                      {MANUSCRIPT_TYPEFACES[key].label}
                    </span>
                  ),
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-[12px] font-semibold text-stone-500">
                격자 색
              </span>
              <SegmentedControl
                ariaLabel="원고지 격자 색"
                value={ink}
                onChange={setInk}
                className="w-full"
                options={(Object.keys(MANUSCRIPT_INKS) as ManuscriptInk[]).map(
                  (key) => ({
                    value: key,
                    title: MANUSCRIPT_INKS[key].title,
                    label: (
                      <>
                        <span
                          className={cn(
                            "h-2.5 w-2.5 rounded-full",
                            MANUSCRIPT_INKS[key].swatch
                          )}
                        />
                        <span>{MANUSCRIPT_INKS[key].label}</span>
                      </>
                    ),
                  })
                )}
              />
            </div>
          </div>

          <ManuscriptViewer
            lines={layout.lines}
            format={format}
            ink={ink}
            typeface={typeface}
            footerTitle={title.trim() || undefined}
          />

          <details className="group rounded-2xl border border-stone-200 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-[13px] font-bold text-stone-900 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-1.5">
                <span>📏</span>
                <span>이렇게 원고지 쓰는 법을 지켜 옮겨요</span>
              </span>
              <ChevronDown className="h-4 w-4 text-stone-400 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <ol className="space-y-2.5 border-t border-stone-200 px-4 py-3.5">
              {MANUSCRIPT_RULES.map((rule, index) => (
                <li key={rule.title} className="flex gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ebf0f5] text-[11px] font-bold text-[#1e3a5f] tabular-nums">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-stone-900">
                      {rule.title}
                    </p>
                    <p className="text-[12px] leading-relaxed text-stone-600">
                      {rule.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>
    </div>
  );
}
