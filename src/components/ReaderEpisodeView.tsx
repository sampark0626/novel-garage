"use client";

import {
  ArrowLeft,
  ArrowRight,
  Heart,
  MessageCircleHeart,
  Send,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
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

type FontSizeOption = "sm" | "md" | "lg";
type PaperTheme = "white" | "cream" | "dark";

interface ReaderEpisodeViewProps {
  slug: string;
  novelTitle: string;
  episode: DemoEpisode;
  totalEpisodes: number;
}

const FONT_SIZE_CLASS: Record<FontSizeOption, string> = {
  sm: "text-[15px] leading-7",
  md: "text-[17px] leading-8",
  lg: "text-[19px] leading-9",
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
  episode,
  totalEpisodes,
}: ReaderEpisodeViewProps) {
  const { user, isLocalDev } = useAuth();
  const [fontSize, setFontSize] = useState<FontSizeOption>("md");
  const [paperTheme, setPaperTheme] = useState<PaperTheme>("white");
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState<DemoComment[]>([...episode.comments]);
  const [cheerMessage, setCheerMessage] = useState("");

  const theme = PAPER_THEME_CLASS[paperTheme];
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
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Link
          href={`/read/${slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{novelTitle} · 목차</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 text-xs">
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
                onClick={() => setFontSize(item.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-semibold transition-colors",
                  fontSize === item.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 text-xs">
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
                onClick={() => setPaperTheme(item.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-semibold transition-colors",
                  paperTheme === item.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <article
        className={cn(
          "rounded-3xl border p-6 sm:p-10 shadow-sm space-y-6 transition-colors",
          theme.card
        )}
      >
        <header className={cn("space-y-2 border-b pb-5", theme.meta)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-indigo-500">
              제 {episode.episode}화
            </span>
            <span className="text-xs">
              {episode.publishedAt} · {episode.wordCount.toLocaleString()}자
            </span>
          </div>
          <h1 className={cn("text-2xl sm:text-3xl font-bold tracking-tight", theme.title)}>
            {episode.title}
          </h1>
        </header>

        <div className={cn("space-y-5", FONT_SIZE_CLASS[fontSize], theme.body)}>
          {episode.paragraphs.map((para, idx) =>
            para === "***" ? (
              <p
                key={idx}
                className={cn("py-2 text-center text-sm tracking-[0.5em]", theme.divider)}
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
            ✍️ 작가의 말
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-slate-700">
          {episode.authorNote}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {prevEp ? (
          <Link
            href={`/read/${slug}/${prevEp}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-xl bg-white px-4 py-2.5 h-auto font-semibold"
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
            "rounded-xl px-4 py-2.5 h-auto font-semibold text-slate-600"
          )}
        >
          목차
        </Link>

        {nextEp ? (
          <Link
            href={`/read/${slug}/${nextEp}`}
            className={cn(
              buttonVariants({ size: "default" }),
              "rounded-xl bg-indigo-600 px-4 py-2.5 h-auto font-semibold text-white hover:bg-indigo-700"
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
              "rounded-full px-4 h-9 font-semibold transition-transform active:scale-95",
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
              className="flex-1 h-10 rounded-xl bg-slate-50"
            />
            <Button
              type="submit"
              className="h-10 rounded-xl px-4 font-semibold shrink-0"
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
                <p className="text-sm text-slate-700">{c.message}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
