import { ArrowRight, BookOpen, Heart, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CopyShareLinkButton } from "@/components/CopyShareLinkButton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

async function ReadNovelOverviewContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const latestEpisode = DEMO_EPISODES[DEMO_EPISODES.length - 1];

  return (
    <div className="space-y-6 sm:space-y-8">
      <Card className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-sm overflow-hidden">
        <CardContent className="p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start">
            <div className="relative mx-auto sm:mx-0 flex h-48 w-34 sm:h-52 sm:w-36 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-4 text-white shadow-lg shadow-indigo-200/80">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-black/15"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/15 blur-lg"
              />
              <div className="relative pl-1 flex items-center justify-between text-[10px] font-semibold text-indigo-100">
                <span>{DEMO_NOVEL.coverTag}</span>
                <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              </div>
              <div className="relative pl-1 space-y-1">
                <p className="text-[10px] text-sky-100">{DEMO_NOVEL.genre}</p>
                <p className="text-base font-bold leading-snug">
                  {DEMO_NOVEL.title}
                </p>
              </div>
            </div>

            <div className="space-y-4 flex-1 min-w-0 w-full text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                <Badge className="bg-indigo-100 text-indigo-700 font-semibold">
                  {DEMO_NOVEL.statusLabel}
                </Badge>
                <Badge variant="outline">{DEMO_NOVEL.genre}</Badge>
                <Badge variant="secondary">총 {DEMO_EPISODES.length}화</Badge>
                <Badge className="bg-rose-50 text-rose-600 border border-rose-200/70 gap-1">
                  <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                  <span>{DEMO_NOVEL.totalHearts}</span>
                </Badge>
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  {DEMO_NOVEL.title}
                </h1>
                <p className="mt-1 text-xs font-medium text-indigo-600">
                  {DEMO_NOVEL.subtitle}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-slate-600">
                {DEMO_NOVEL.synopsis}
              </p>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 pt-1">
                <Link
                  href={`/read/${slug}/1`}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 h-auto font-semibold text-white shadow-sm shadow-indigo-200 hover:opacity-95"
                  )}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>1화부터 읽기</span>
                </Link>
                <Link
                  href={`/read/${slug}/${latestEpisode.episode}`}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "min-h-11 rounded-xl bg-white px-4 py-2.5 h-auto font-semibold"
                  )}
                >
                  <span>최신화 ({latestEpisode.episode}화) 읽기</span>
                </Link>
                <CopyShareLinkButton
                  path={`/read/${slug}`}
                  className="min-h-11 w-full sm:w-auto"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <Card className="rounded-3xl border border-slate-200 bg-white ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg font-bold text-slate-900">
              회차 목차
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              작가가 공개 발행한 회차가 순서대로 표시됩니다 (예시 데이터).
            </CardDescription>
          </div>
          <Badge variant="outline" className="rounded-full shrink-0">
            {DEMO_EPISODES.length}개 회차
          </Badge>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {DEMO_EPISODES.map((ep) => (
            <Link
              key={ep.episode}
              href={`/read/${slug}/${ep.episode}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 px-4 py-3.5 min-h-14 transition-all hover:border-indigo-200 hover:bg-indigo-50/40"
            >
              <div className="min-w-0 space-y-1 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-100 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 shrink-0">
                    제 {ep.episode}화
                  </span>
                  <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2 sm:truncate">
                    {ep.title}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span>{ep.publishedAt}</span>
                  <span>{ep.wordCount.toLocaleString()}자</span>
                  <span className="inline-flex items-center gap-1 text-rose-500 font-medium">
                    <Heart className="h-3 w-3 fill-rose-500" />
                    {ep.hearts}
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 shrink-0 text-xs font-semibold text-indigo-600">
                <span>읽기</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ReadNovelOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-3xl border border-slate-200 bg-white ring-0">
          <CardContent className="p-8 text-sm text-slate-500">
            작품 정보를 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <ReadNovelOverviewContent params={params} />
    </Suspense>
  );
}
