"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Heart,
  Library,
  MessageCircleHeart,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  fontFamily: "serif",
  fontSize: "md",
  lineHeight: "relaxed",
  paperTheme: "white",
};

interface ReaderEpisodeViewProps {
  slug: string;
  novelTitle: string;
  authorName?: string | null;
  coverUrl?: string | null;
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
    card: "border-stone-200 bg-white",
    title: "text-stone-900",
    body: "text-stone-800",
    divider: "text-[#1e3a5f]/70",
    meta: "border-stone-200 text-stone-500",
  },
  cream: {
    card: "border-amber-200/80 bg-[#fdf8ee]",
    title: "text-stone-900",
    body: "text-stone-800",
    divider: "text-amber-700/70",
    meta: "border-amber-200/60 text-stone-600",
  },
  dark: {
    card: "border-stone-800 bg-stone-900",
    title: "text-stone-100",
    body: "text-stone-200",
    divider: "text-stone-400",
    meta: "border-stone-800 text-stone-400",
  },
};

function maskEmail(email: string | null | undefined): string {
  if (!email) return "";
  const [local, domain] = email.split("@");
  if (!local || !domain) return "";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

function buildWatermarkSvgDataUrl(label: string, strokeColor: string): string {
  const safe = label
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><g transform="rotate(-24 160 110)"><text x="20" y="115" fill="${strokeColor}" font-family="sans-serif" font-size="13" font-weight="600">${safe}</text></g></svg>`;
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

export function ReaderEpisodeView({
  slug,
  novelTitle,
  authorName,
  coverUrl,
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
  const [todayLabel, setTodayLabel] = useState("");
  const [protectNotice, setProtectNotice] = useState<string | null>(null);
  const protectTimerRef = useRef<number | null>(null);

  const isAuthorViewer = isLocalDev || Boolean(user?.roles.includes("author"));

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setTodayLabel(new Date().toISOString().slice(0, 10));
      try {
        const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
        setPrefs({
          fontFamily: parsed.fontFamily === "sans" ? "sans" : "serif",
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
    return () => {
      if (protectTimerRef.current !== null) {
        window.clearTimeout(protectTimerRef.current);
      }
    };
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

  useEffect(() => {
    if (isAuthorViewer) return;

    function showBlockedNotice() {
      setProtectNotice(
        "저작권 보호를 위해 본문 복사·저장·인쇄가 제한되어 있습니다."
      );
      if (protectTimerRef.current !== null) {
        window.clearTimeout(protectTimerRef.current);
      }
      protectTimerRef.current = window.setTimeout(() => {
        setProtectNotice(null);
        protectTimerRef.current = null;
      }, 2600);
    }

    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isEditable) return;

      if ((e.ctrlKey || e.metaKey) && ["c", "x", "p", "s", "u"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        showBlockedNotice();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAuthorViewer]);

  function triggerProtectToast() {
    if (isAuthorViewer) return;
    setProtectNotice(
      "저작권 보호를 위해 본문 복사·저장·인쇄가 제한되어 있습니다."
    );
    if (protectTimerRef.current !== null) {
      window.clearTimeout(protectTimerRef.current);
    }
    protectTimerRef.current = window.setTimeout(() => {
      setProtectNotice(null);
      protectTimerRef.current = null;
    }, 2600);
  }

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

  const watermarkStyle = useMemo(() => {
    if (isAuthorViewer || !todayLabel) return undefined;
    const masked = maskEmail(user?.email);
    const label = [verifiedName, masked, todayLabel].filter(Boolean).join(" · ");
    const color =
      prefs.paperTheme === "dark"
        ? "rgba(241, 245, 249, 0.065)"
        : "rgba(30, 58, 95, 0.055)";
    return {
      backgroundImage: buildWatermarkSvgDataUrl(label, color),
      backgroundRepeat: "repeat",
    };
  }, [isAuthorViewer, prefs.paperTheme, todayLabel, user?.email, verifiedName]);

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
        className="fixed top-0 left-0 right-0 z-40 h-[3px] bg-stone-200/70 print-hide-protected"
      >
        <div
          className="h-full bg-[#1e3a5f] transition-[width] duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {protectNotice && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-[13px] font-medium text-white shadow-lg print-hide-protected"
        >
          <ShieldAlert className="h-4 w-4 text-amber-300 shrink-0" />
          <span>{protectNotice}</span>
        </div>
      )}

      <div className="space-y-3 print-hide-protected">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0 text-[13px] font-semibold">
            <Link
              href={`/read/${slug}`}
              className="inline-flex items-center gap-1.5 min-h-9 text-stone-700 hover:text-[#1e3a5f] transition-colors min-w-0"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span className="truncate">{novelTitle} · 목차</span>
            </Link>
            <span className="text-stone-300">|</span>
            <Link
              href="/read"
              className="inline-flex items-center gap-1 min-h-9 text-stone-500 hover:text-[#1e3a5f] transition-colors shrink-0"
            >
              <Library className="h-3.5 w-3.5" />
              <span>다른 작품</span>
            </Link>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSettingsOpen((v) => !v)}
            className={cn(
              "min-h-10 rounded-xl bg-white px-3.5 text-[13px] font-semibold shrink-0",
              settingsOpen && "border-[#1e3a5f] bg-[#ebf0f5] text-[#1e3a5f]"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Aa 보기 설정</span>
          </Button>
        </div>

        {settingsOpen && (
          <div className="rounded-2xl border border-stone-200 bg-white p-4 space-y-3.5 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-stone-700">글꼴</span>
              <div className="inline-flex rounded-xl bg-stone-100 p-1">
                {(
                  [
                    { id: "serif", label: "명조 (소설책)" },
                    { id: "sans", label: "고딕 (깔끔)" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updatePrefs({ fontFamily: item.id })}
                    className={cn(
                      "min-h-8 rounded-lg px-3 py-1 font-semibold transition-colors",
                      prefs.fontFamily === item.id
                        ? "bg-white text-[#1e3a5f]"
                        : "text-stone-600 hover:text-stone-900"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-stone-700">글자 크기</span>
              <div className="inline-flex rounded-xl bg-stone-100 p-1">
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
                        ? "bg-white text-[#1e3a5f]"
                        : "text-stone-600 hover:text-stone-900"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-stone-700">줄간격</span>
              <div className="inline-flex rounded-xl bg-stone-100 p-1">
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
                        ? "bg-white text-[#1e3a5f]"
                        : "text-stone-600 hover:text-stone-900"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-stone-700">배경 테마</span>
              <div className="inline-flex rounded-xl bg-stone-100 p-1">
                {(
                  [
                    { id: "white", label: "화이트" },
                    { id: "cream", label: "크림" },
                    { id: "dark", label: "다크" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updatePrefs({ paperTheme: item.id })}
                    className={cn(
                      "min-h-8 rounded-lg px-3 py-1 font-semibold transition-colors",
                      prefs.paperTheme === item.id
                        ? "bg-stone-900 text-white"
                        : "text-stone-600 hover:text-stone-900"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <article
        onCopy={(e) => {
          if (!isAuthorViewer) {
            e.preventDefault();
            triggerProtectToast();
          }
        }}
        onCut={(e) => {
          if (!isAuthorViewer) {
            e.preventDefault();
            triggerProtectToast();
          }
        }}
        onContextMenu={(e) => {
          if (!isAuthorViewer) {
            e.preventDefault();
            triggerProtectToast();
          }
        }}
        onDragStart={(e) => {
          if (!isAuthorViewer) {
            e.preventDefault();
          }
        }}
        className={cn(
          "relative overflow-hidden -mx-4 rounded-none border-y px-5 py-7 sm:mx-0 sm:rounded-2xl sm:border sm:p-10 space-y-6 transition-colors",
          theme.card,
          prefs.fontFamily === "serif" ? "font-serif" : "font-sans",
          !isAuthorViewer && "protected-prose print-hide-protected"
        )}
      >
        {watermarkStyle && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 z-10"
            style={watermarkStyle}
          />
        )}

        <div className="relative z-20 space-y-6">
          <header className={cn("space-y-2 border-b pb-5", theme.meta)}>
            <div className="flex flex-wrap items-center justify-between gap-2 font-sans tabular-nums">
              <span className="text-[13px] font-bold text-[#1e3a5f]">
                제 {episode.episode}화
                {authorName ? ` · 지은이 ${authorName}` : ""}
              </span>
              <span className="text-[13px]">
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

          {coverUrl && (
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverUrl}
                alt={`${episode.title} 회차 표지`}
                draggable={isAuthorViewer}
                className="w-full aspect-video rounded-xl object-cover border border-stone-200/80"
              />
            </figure>
          )}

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

          <footer
            className={cn(
              "border-t pt-4 font-sans text-[13px]",
              theme.meta
            )}
          >
            © {todayLabel.slice(0, 4) || "2026"}{" "}
            {authorName || "준선이의 소설 집필실"}. 본 작품과 표지의 저작권은 지은이에게 있으며 무단 복제·캡처 공유·AI 학습을 금합니다.
          </footer>
        </div>
      </article>

      {!isAuthorViewer && (
        <div className="print-only-copyright">
          <p className="font-bold">
            저작권 보호 안내 — {novelTitle} (제 {episode.episode}화)
          </p>
          <p>
            본 소설의 본문과 일러스트는 저작권법의 보호를 받으며 인쇄·PDF 저장 및 무단 복제가 제한되어 있습니다.
          </p>
        </div>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-5 space-y-2 print-hide-protected">
        <h2 className="text-sm font-bold text-[#1e3a5f]">
          {authorName ? `${authorName} 작가의 말` : "작가의 말"}
        </h2>
        <p className="text-sm leading-relaxed text-stone-700">
          {episode.authorNote}
        </p>
      </section>

      <div className="hidden md:flex flex-wrap items-center justify-between gap-3 print-hide-protected">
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
          <span className="text-[13px] font-medium text-stone-500">
            첫 번째 회차입니다
          </span>
        )}

        <div className="flex items-center gap-2">
          <Link
            href={`/read/${slug}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 rounded-xl px-4 py-2.5 h-auto font-semibold text-stone-700"
            )}
          >
            목차
          </Link>
          <Link
            href="/read"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 rounded-xl px-4 py-2.5 h-auto font-semibold text-stone-600"
            )}
          >
            작품 목록
          </Link>
        </div>

        {nextEp ? (
          <Link
            href={`/read/${slug}/${nextEp}`}
            className={cn(
              buttonVariants({ size: "default" }),
              "min-h-11 rounded-xl bg-[#1e3a5f] px-4 py-2.5 h-auto font-semibold text-white hover:bg-[#162c49]"
            )}
          >
            <span>다음 화 ({nextEp}화)</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <span className="rounded-xl bg-stone-100 px-3.5 py-2 text-[13px] font-semibold text-stone-600">
            다음 화를 기다려 주세요
          </span>
        )}
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5 print-hide-protected">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-stone-200 pb-4">
          <div>
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <MessageCircleHeart className="h-4 w-4 text-rose-500" />
              <span>친구들의 응원 한마디</span>
            </h2>
            <p className="text-[13px] text-stone-500 mt-0.5">
              악플 방지를 위해 승인된 실명으로만 작성됩니다.
            </p>
          </div>

          <Button
            type="button"
            variant={liked ? "default" : "outline"}
            onClick={() => setLiked((v) => !v)}
            className={cn(
              "min-h-10 rounded-full px-4 font-semibold transition-colors w-full sm:w-auto tabular-nums",
              liked
                ? "bg-rose-600 text-white hover:bg-rose-700"
                : "bg-white border-rose-200 text-rose-700 hover:bg-rose-50"
            )}
          >
            <Heart className={cn("h-4 w-4", liked && "fill-white")} />
            <span>좋아요 {heartCount}</span>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px] text-stone-600">
          <ShieldCheck className="h-4 w-4 text-[#1e3a5f] shrink-0" />
          <span>
            실명 고정: <strong className="text-stone-900">{verifiedName}</strong>
          </span>
        </div>

        <form
          onSubmit={handleAddComment}
          className="flex flex-col sm:flex-row gap-2"
        >
          <Input
            type="text"
            value={cheerMessage}
            onChange={(e) => setCheerMessage(e.target.value)}
            placeholder={`${verifiedName} 이름으로 응원 한마디를 남겨주세요`}
            className="flex-1 h-11 rounded-xl bg-stone-50 text-base sm:text-sm"
          />
          <Button
            type="submit"
            className="h-11 rounded-xl bg-[#1e3a5f] px-4 font-semibold text-white hover:bg-[#162c49] shrink-0 w-full sm:w-auto"
          >
            <Send className="h-3.5 w-3.5" />
            <span>남기기</span>
          </Button>
        </form>

        <div className="divide-y divide-stone-100">
          {comments.map((c) => (
            <div key={c.id} className="py-3 space-y-1">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-bold text-stone-900">{c.nickname}</span>
                <span className="text-stone-500">{c.createdAt}</span>
              </div>
              <p className="text-sm leading-relaxed text-stone-700">
                {c.message}
              </p>
            </div>
          ))}
        </div>
      </section>

      <nav
        aria-label="모바일 회차 이동"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-stone-200 bg-white/95 backdrop-blur px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] print-hide-protected"
      >
        <div className="grid grid-cols-4 gap-1.5 max-w-md mx-auto">
          {prevEp ? (
            <Link
              href={`/read/${slug}/${prevEp}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 rounded-xl px-2 text-[13px] font-semibold bg-white"
              )}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>이전</span>
            </Link>
          ) : (
            <span className="flex min-h-11 items-center justify-center rounded-xl border border-stone-100 bg-stone-50 text-[13px] font-medium text-stone-400">
              첫 화
            </span>
          )}

          <Link
            href={`/read/${slug}`}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 rounded-xl px-2 text-[13px] font-semibold text-stone-700"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>목차</span>
          </Link>

          <Link
            href="/read"
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "min-h-11 rounded-xl px-2 text-[13px] font-semibold text-stone-700"
            )}
          >
            <Library className="h-3.5 w-3.5" />
            <span>서재</span>
          </Link>

          {nextEp ? (
            <Link
              href={`/read/${slug}/${nextEp}`}
              className={cn(
                buttonVariants({ size: "default" }),
                "min-h-11 rounded-xl bg-[#1e3a5f] px-2 text-[13px] font-semibold text-white hover:bg-[#162c49]"
              )}
            >
              <span>다음</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="flex min-h-11 items-center justify-center rounded-xl bg-stone-100 text-[13px] font-semibold text-stone-600">
              최신화
            </span>
          )}
        </div>
      </nav>
    </div>
  );
}
