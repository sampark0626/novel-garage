import { Eye, Heart, PenLine, Plus, Settings2 } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { DEMO_EPISODES, DEMO_NOVEL } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export default function NovelBookshelfPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-500 text-2xl text-white shadow-sm shadow-indigo-200">
            📖
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              연재 소설 · 내 책장
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              장편 시리즈 작품을 만들고 회차별로 연재해 친구들에게 링크로
              공유하세요.
            </p>
          </div>
        </div>

        <Link
          href="/novel/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 h-auto font-semibold text-white shadow-sm shadow-indigo-200 hover:opacity-95"
          )}
        >
          <Plus className="h-4 w-4" />
          <span>새 작품 만들기</span>
        </Link>
      </div>

      <Separator />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="rounded-3xl border border-indigo-100 bg-white ring-0 shadow-sm overflow-hidden">
          <CardHeader className="pb-3">
            <div className="flex items-start gap-4">
              <div className="relative flex h-36 w-26 shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-3 text-white shadow-md shadow-indigo-200/70">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/15 blur-md"
                />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-100">
                  1부 연재
                </span>
                <div>
                  <p className="text-xs font-bold leading-snug">
                    {DEMO_NOVEL.title}
                  </p>
                  <p className="mt-1 text-[10px] text-indigo-100">
                    {DEMO_EPISODES.length}화
                  </p>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge className="bg-indigo-100 text-indigo-700">
                    미리보기 예시
                  </Badge>
                  <Badge variant="outline">{DEMO_NOVEL.genre}</Badge>
                  <Badge variant="secondary">{DEMO_NOVEL.statusLabel}</Badge>
                </div>
                <CardTitle className="text-lg font-bold text-slate-900">
                  {DEMO_NOVEL.title}
                </CardTitle>
                <CardDescription className="line-clamp-3 text-xs leading-relaxed text-slate-600">
                  {DEMO_NOVEL.synopsis}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-1 pb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-700">
                공개 {DEMO_EPISODES.length}화
              </span>
              <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                {DEMO_NOVEL.totalHearts}
              </span>
            </div>
            <code className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700">
              /read/{DEMO_NOVEL.slug}
            </code>
          </CardContent>

          <CardFooter className="flex flex-wrap gap-2 bg-slate-50/80 border-t border-slate-100">
            <Link
              href={`/novel/${DEMO_NOVEL.slug}/write`}
              className={cn(
                buttonVariants({ size: "sm" }),
                "rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
              )}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>4화 이어 쓰기</span>
            </Link>
            <Link
              href={`/novel/${DEMO_NOVEL.slug}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-xl bg-white"
              )}
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span>작품 관리</span>
            </Link>
            <Link
              href={`/read/${DEMO_NOVEL.slug}`}
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "rounded-xl text-indigo-700 hover:bg-indigo-50"
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>친구 공유 화면</span>
            </Link>
          </CardFooter>
        </Card>

        <Card className="rounded-3xl border border-dashed border-slate-300 bg-white/70 ring-0 flex flex-col justify-center">
          <CardContent className="p-8 text-center space-y-3">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-2xl">
              ✨
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                새로운 장편 시리즈를 시작해 보세요
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Phase 2 DB 연동이 완료되면 직접 만든 소설 작품들이 표지 카드
                책장 형태로 여기에 차곡차곡 쌓입니다.
              </p>
            </div>
            <div>
              <Link
                href="/novel/new"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "rounded-xl bg-white px-4 py-2 h-auto font-semibold"
                )}
              >
                작품 생성 폼 보기
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
