"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Heart,
  MessageCircleHeart,
  Send,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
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
import type { DemoComment, DemoEpisode } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

type FontFamilyOption = "sans" | "serif";
type FontSizeOption = "sm" | "md" | "lg";
type LineHeightOption = "normal" | "relaxed";
type PaperTheme = "white" | "cream" | "dark";

interface ReaderPrefs {
  fontFamily: FontFamilyOption;
  fontSize: FontSizeOption;
  lineHeight: LineHeightOption;
  paperTheme: PaperTheme;
}

const PREFS_STORAGE_KEY = "novel-garage-reader-prefs";

const DEFAULT_PREFS: ReaderPrefs = {
  fontFamily: "sans",
  fontSize: "md",
  lineHeight: "relaxed",
  paperTheme: "white",
};

interface ReaderEpisodeViewProps {
  slug: string;
  novelTitle: string;
  authorName?: string | null;
  episode: DemoEpisode;
  totalEpisodes: number;
}

const FONT_SIZE_CLASS: Record<FontSizeOption, string> = {
  sm: "text-[15px]",
  md: "text-[17px]",
  lg: "text-[19px]",
};

const LINE_HEIGHT_CLASS: Record<LineHeightOption, string> = {
  normal: "leading-7",
  relaxed: "leading-[1.95]",
};

const PAPER_THEME_CLASS: Record<
  PaperTheme,
  { card: string; title: string; body: string; divider: string; meta: string }
> = {
  white: {
    card: "border-slate-200 bg-white",
    title: "text-slate-900",
    body: "text-slate-800",
    divider: "text-indigo-400",
    meta: "border-slate-100 text-slate-500",
  },
  cream: {
    card: "border-amber-200/80 bg-[#fdf8ee]",
    title: "text-stone-900",
    body: "text-stone-800",
    divider: "text-amber-600/70",
    meta: "border-amber-200/60 text-stone-500",
  },
  dark: {
    card: "border-slate-800 bg-slate-900",
    title: "text-slate-100",
    body: "text-slate-200",
    divider: "text-indigo-400",
    meta: "border-slate-800 text-slate-400",
  },
};

export function ReaderEpisodeView({
  slug,
  novelTitle,
  authorName,
  episode,
  totalEpisodes,
}: ReaderEpisodeViewProps) {
  const { user, isLocalDev } = useAuth();
  const [prefs, setPrefs] = useState<ReaderPrefs>(DEFAULT_PREFS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<DemoComment[]>([...episode.comments]);
  const [cheerMessage, setCheerMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
        setPrefs({
          fontFamily: parsed.fontFamily === "serif" ? "serif" : "sans",
          fontSize:
            parsed.fontSize === "sm" || parsed.fontSize === "lg"
              ? parsed.fontSize
              : "md",
          lineHeight: parsed.lineHeight === "normal" ? "normal" : "relaxed",
          paperTheme:
            parsed.paperTheme === "cream" || parsed.paperTheme === "dark"
              ? parsed.paperTheme
              : "white",
        });
      } catch {
        // Ignore invalid reader preference payload
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    function updateProgress() {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      const ratio = (window.scrollY / docHeight) * 100;
      setScrollProgress(Math.min(100, Math.max(0, ratio)));
    }

    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, []);

  function updatePrefs(patch: Partial<ReaderPrefs>) {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  }

  const theme = PAPER_THEME_CLASS[prefs.paperTheme];
  const prevEp = episode.episode > 1 ? episode.episode - 1 : null;
  const nextEp = episode.episode < totalEpisodes ? episode.episode + 1 : null;
  const heartCount = episode.hearts + (liked ? 1 : 0);

  const verifiedName =
    user?.approvedName ??
    user?.realName ??
    user?.fullName ??
    (isLocalDev ? "작가 (로컬 미리보기)" : "승인된 독자");

  function handleAddComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedMsg = cheerMessage.trim();
    if (!trimmedMsg) return;
    const newComment: DemoComment = {
      id: `local-${Date.now()}`,
      nickname: verifiedName,
      message: trimmedMsg,
      createdAt: "방금",
    };
    setComments((prev) => [newComment, ...prev]);
    setCheerMessage("");
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-40 h-[3px] bg-slate-200/50"
      >
        <div
          className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/read/${slug}`}
            className="inline-flex items-center gap-1.5 min-h-10 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors min-w-0"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">{novelTitle} · 목차</span>
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSettingsOpen((v) => !v)}
            className={cn(
              "min-h-10 rounded-xl bg-white px-3.5 text-xs font-semibold shrink-0",
              settingsOpen && "border-indigo-300 bg-indigo-50 text-indigo-700"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Aa 보기 설정</span>
          </Button>
        </div>

        {settingsOpen && (
          <Card className="rounded-2xl border border-indigo-100 bg-white ring-0 shadow-md">
            <CardContent className="p-4 space-y-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-600">글꼴</span>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: "sans", label: "고딕 (깔끔)" },
                      { id: "serif", label: "명조 (소설책)" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updatePrefs({ fontFamily: item.id })}
                      className={cn(
                        "min-h-8 rounded-lg px-3 py-1 font-semibold transition-colors",
                        prefs.fontFamily === item.id
                          ? "bg-white text-indigo-700 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-600">글자 크기</span>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: "sm", label: "작게" },
                      { id: "md", label: "보통" },
                      { id: "lg", label: "크게" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updatePrefs({ fontSize: item.id })}
                      className={cn(
                        "min-h-8 rounded-lg px-3 py-1 font-semibold transition-colors",
                        prefs.fontSize === item.id
                          ? "bg-white text-indigo-700 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-600">줄간격</span>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: "normal", label: "보통" },
                      { id: "relaxed", label: "여유 있게" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updatePrefs({ lineHeight: item.id })}
                      className={cn(
                        "min-h-8 rounded-lg px-3 py-1 font-semibold transition-colors",
                        prefs.lineHeight === item.id
                          ? "bg-white text-indigo-700 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-600">배경 테마</span>
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  {(
                    [
                      { id: "white", label: "☀️ 화이트" },
                      { id: "cream", label: "📜 크림" },
                      { id: "dark", label: "🌙 다크" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updatePrefs({ paperTheme: item.id })}
                      className={cn(
                        "min-h-8 rounded-lg px-3 py-1 font-semibold transition-colors",
                        prefs.paperTheme === item.id
                          ? "bg-slate-900 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <article
        className={cn(
          "-mx-4 rounded-none border-y px-5 py-7 sm:mx-0 sm:rounded-3xl sm:border sm:p-10 shadow-sm space-y-6 transition-colors",
          theme.card,
          prefs.fontFamily === "serif" ? "font-serif" : "font-sans"
        )}
      >
        <header className={cn("space-y-2 border-b pb-5", theme.meta)}>
          <div className="flex flex-wrap items-center justify-between gap-2 font-sans">
            <span className="font-mono text-xs font-bold text-indigo-500">
              제 {episode.episode}화
              {authorName ? ` · 지은이 ${authorName}` : ""}
            </span>
            <span className="text-xs">
              {episode.publishedAt} · {episode.wordCount.toLocaleString()}자
            </span>
          </div>
          <h1
            className={cn(
              "text-2xl sm:text-3xl font-bold tracking-tight leading-snug",
              theme.title
            )}
          >
            {episode.title}
          </h1>
        </header>

        <div
          className={cn(
            "prose-novel space-y-6",
            FONT_SIZE_CLASS[prefs.fontSize],
            LINE_HEIGHT_CLASS[prefs.lineHeight],
            theme.body
          )}
        >
          {episode.paragraphs.map((para, idx) =>
            para === "***" ? (
              <p
                key={idx}
                className={cn(
                  "py-2 text-center text-sm tracking-[0.5em]",
                  theme.divider
                )}
              >
                ✦ ✦ ✦
              </p>
            ) : (
              <p key={idx}>{para}</p>
            )
          )}
        </div>
      </article>

      <Card className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-sky-50/70 ring-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold text-indigo-950">
            ✍️ {authorName ? `${authorName} 작가의 말` : "작가의 말"}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-slate-700">
          {episode.authorNote}
        </CardContent>
      </Card>

      <div className="hidden md:flex flex-wrap items-center justify-between gap-3">
        {prevEp ? (
          <Link
            href={`/read/${slug}/${prevEp}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-11 rounded-xl bg-white px-4 py-2.5 h-auto font-semibold"
            )}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>이전 화 ({prevEp}화)</span>
          </Link>
        ) : (
          <span className="text-xs font-medium text-slate-400">
            첫 번째 회차입니다
          </span>
        )}

        <Link
          href={`/read/${slug}`}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "min-h-11 rounded-xl px-4 py-2.5 h-auto font-semibold text-slate-600"
          )}
        >
          목차
        </Link>

        {nextEp ? (
          <Link
            href={`/read/${slug}/${nextEp}`}
            className={cn(
              buttonVariants({ size: "default" }),
              "min-h-11 rounded-xl bg-indigo-600 px-4 py-2.5 h-auto font-semibold text-white hover:bg-indigo-700"
            )}
          >
            <span>다음 화 ({nextEp}화)</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500">
            다음 화를 기다려 주세요 ✨
          </span>
        )}
      </div>

      <Separator />

      <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MessageCircleHeart className="h-4 w-4 text-rose-500" />
              <span>친구들의 응원 한마디</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              악플 방지를 위해 승인된 실명으로만 작성됩니다 (현재 미리보기 모드)
            </CardDescription>
          </div>

          <Button
            type="button"
            variant={liked ? "default" : "outline"}
            onClick={() => setLiked((v) => !v)}
            className={cn(
              "min-h-10 rounded-full px-4 font-semibold transition-transform active:scale-95 w-full sm:w-auto",
              liked
                ? "bg-rose-500 text-white hover:bg-rose-600"
                : "bg-white border-rose-200 text-rose-600 hover:bg-rose-50"
            )}
          >
            <Heart className={cn("h-4 w-4", liked && "fill-white")} />
            <span>좋아요 {heartCount}</span>
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3 py-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
            <span className="text-slate-600">
              작성자: <strong className="text-slate-900">{verifiedName}</strong>
            </span>
            <Badge className="bg-indigo-100 text-indigo-700 text-[10px]">
              실명 고정
            </Badge>
          </div>

          <form
            onSubmit={handleAddComment}
            className="flex flex-col sm:flex-row gap-2"
          >
            <Input
              type="text"
              value={cheerMessage}
              onChange={(e) => setCheerMessage(e.target.value)}
              placeholder={`${verifiedName} 이름으로 응원 한마디를 남겨주세요!`}
              className="flex-1 h-11 rounded-xl bg-slate-50 text-base sm:text-sm"
            />
            <Button
              type="submit"
              className="h-11 rounded-xl px-4 font-semibold shrink-0 w-full sm:w-auto"
            >
              <Send className="h-3.5 w-3.5" />
              <span>남기기</span>
            </Button>
          </form>

          <div className="space-y-2.5">
            {comments.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">{c.nickname}</span>
                  <span className="text-slate-400">{c.createdAt}</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-700">
                  {c.message}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <nav
        aria-label="모바일 회차 이동"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)]"
      >
        <div className="grid grid-cols-4 gap-1.5 max-w-md mx-auto">
          {prevEp ? (
            <Link
              href={`/read/${slug}/${prevEp}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 rounded-xl px-2 text-xs font-semibold bg-white"
              )}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>이전</span>
            </Link>
          ) : (
            <span className="flex min-h-11 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-[11px] font-medium text-slate-400">
              첫 화
            </span>
          )}

          <Link
            href={`/read/${slug}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 rounded-xl px-2 text-xs font-semibold text-slate-700"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>목차</span>
          </Link>

          <Button
            type="button"
            variant={liked ? "default" : "outline"}
            onClick={() => setLiked((v) => !v)}
            className={cn(
              "min-h-11 rounded-xl px-2 text-xs font-semibold",
              liked
                ? "bg-rose-500 text-white hover:bg-rose-600"
                : "bg-white border-rose-200 text-rose-600"
            )}
          >
            <Heart className={cn("h-3.5 w-3.5", liked && "fill-white")} />
            <span>{heartCount}</span>
          </Button>

          {nextEp ? (
            <Link
              href={`/read/${slug}/${nextEp}`}
              className={cn(
                buttonVariants({ size: "default" }),
                "min-h-11 rounded-xl bg-indigo-600 px-2 text-xs font-semibold text-white hover:bg-indigo-700"
              )}
            >
              <span>다음</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="flex min-h-11 items-center justify-center rounded-xl bg-slate-100 text-[11px] font-semibold text-slate-500">
              최신화
            </span>
          )}
        </div>
      </nav>
    </div>
  );
}
