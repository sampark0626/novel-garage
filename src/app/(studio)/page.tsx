import {
  ArrowRight,
  BookOpen,
  Eye,
  Heart,
  Layers,
  PenLine,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";
import { DEMO_EPISODES, DEMO_NOVEL, DEMO_RECENT_FEED } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

const STUDIO_STATS = [
  {
    label: "연재 중인 작품",
    value: "1편",
    icon: BookOpen,
    iconBg: "bg-indigo-100 text-indigo-600",
  },
  {
    label: "공개 회차",
    value: `${DEMO_EPISODES.length}화`,
    icon: PenLine,
    iconBg: "bg-sky-100 text-sky-600",
  },
  {
    label: "창작 재료",
    value: "12개",
    icon: Layers,
    iconBg: "bg-amber-100 text-amber-600",
  },
  {
    label: "친구 응원",
    value: `${DEMO_NOVEL.totalHearts}❤️`,
    icon: Heart,
    iconBg: "bg-rose-100 text-rose-600",
  },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-rose-50 p-6 sm:p-8 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-studio-dots opacity-45"
        />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-center">
          <div className="space-y-4">
            <Badge className="rounded-full bg-white/90 text-indigo-700 border border-indigo-200 px-3 py-1 text-xs font-semibold shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              <span>CREATOR STUDIO · 오늘의 집필</span>
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              오늘도 새로운 장면을 조립해 볼까요?
            </h1>
            <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
              떠오른 문장, 여행길 로케 사진, 그림 연습과 독서 기록을 한곳에
              모아 나만의 장편 소설로 완성하고 친구들에게 들려주세요.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href={`/novel/${DEMO_NOVEL.slug}/write`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "flex-1 sm:flex-none justify-center min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 h-auto font-semibold text-white shadow-sm shadow-indigo-200 hover:opacity-95"
                )}
              >
                <PenLine className="h-4 w-4" />
                <span>이어서 쓰기</span>
              </Link>
              <Link
                href="/novel/new"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "flex-1 sm:flex-none justify-center min-h-11 rounded-xl bg-white/95 border-slate-200 px-4 py-2.5 h-auto font-semibold text-slate-800 hover:bg-white"
                )}
              >
                <span>📖 새 작품 만들기</span>
              </Link>
              <Link
                href={`/read/${DEMO_NOVEL.slug}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "w-full sm:w-auto justify-center min-h-11 rounded-xl px-4 py-2.5 h-auto font-semibold text-indigo-700 hover:bg-indigo-50/80"
                )}
              >
                <Eye className="h-4 w-4" />
                <span>친구 공유 화면</span>
              </Link>
            </div>
          </div>

          <Link
            href={`/novel/${DEMO_NOVEL.slug}`}
            className="group block rounded-2xl border border-indigo-200/80 bg-white/95 p-4 shadow-md shadow-indigo-100/60 transition-all hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="relative flex h-32 flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 p-4 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/15 blur-md"
              />
              <div className="flex items-center justify-between text-[11px] font-medium text-white/90">
                <span>{DEMO_NOVEL.coverTag}</span>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px]">
                  3화 연재중 · 예시
                </span>
              </div>
              <div>
                <p className="text-[11px] text-indigo-100">
                  {DEMO_NOVEL.genre}
                </p>
                <p className="mt-0.5 text-base font-bold leading-snug">
                  {DEMO_NOVEL.title}
                </p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">
                작품 관리 · 다음 화 쓰기
              </span>
              <span className="font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                열기 →
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section aria-label="스튜디오 현황" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {STUDIO_STATS.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.label}
              className="rounded-2xl border border-slate-200/80 bg-white ring-0 shadow-xs"
            >
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-medium text-slate-500">
                      {stat.label}
                    </p>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                      예시
                    </span>
                  </div>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {stat.value}
                  </p>
                </div>
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    stat.iconBg
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2
              id="categories-heading"
              className="text-lg font-bold text-slate-900"
            >
              창고 서랍 둘러보기
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              소설 연재부터 아이디어, 로케 사진, 웹툰 연습까지 한곳에 모아보세요.
            </p>
          </div>
          <Badge variant="secondary" className="rounded-full">
            6개 창작 공간
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => (
            <Link key={category.slug} href={`/${category.slug}`} className="group">
              <Card
                className={cn(
                  "h-full rounded-2xl border ring-0 transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md",
                  category.accentBg,
                  category.accentBorder,
                  category.hoverBorder
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-xl text-xl text-white shadow-xs",
                        category.iconBg
                      )}
                    >
                      {category.emoji}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                        category.badgeClass
                      )}
                    >
                      {category.sampleCount}
                    </span>
                  </div>
                  <CardTitle className={cn("mt-3 text-base font-bold", category.accentText)}>
                    {category.label}
                  </CardTitle>
                  <CardDescription className="text-slate-600 leading-relaxed">
                    {category.description}
                  </CardDescription>
                  <div className="pt-2 flex items-center gap-1 text-xs font-semibold text-slate-500 group-hover:text-slate-900 transition-colors">
                    <span>서랍 열기</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="recent-heading" className="text-lg font-bold text-slate-900">
              최근 창작 기록 피드
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              DB 연결 후 실제 저장한 글·사진·스케치가 최신순으로 여기에 나타납니다.
            </p>
          </div>
          <Badge variant="outline" className="rounded-full bg-white text-slate-600">
            예시 데이터
          </Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_RECENT_FEED.map((item) => {
            const cat = getCategoryBySlug(item.category);
            return (
              <Link key={item.id} href={item.href} className="group">
                <Card className="h-full rounded-2xl border border-slate-200/80 bg-white ring-0 transition-all group-hover:border-indigo-200 group-hover:shadow-md">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      {cat && (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            cat.badgeClass
                          )}
                        >
                          <span>{cat.emoji}</span>
                          <span>{cat.label}</span>
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {item.updatedAt}
                      </span>
                    </div>
                    <CardTitle className="mt-2 text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {item.title}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.excerpt}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        #{tag}
                      </span>
                    ))}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
