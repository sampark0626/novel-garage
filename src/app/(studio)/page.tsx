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
import { CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-border bg-gradient-to-br from-card via-background to-accent/70 p-6 sm:p-8 shadow-sm">
        <Badge
          variant="outline"
          className="border-primary/25 bg-card/80 px-3 py-1 text-xs font-medium text-primary"
        >
          <span>🛠️</span>
          <span>Novel Garage · 창작 작업실</span>
        </Badge>
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          꿈을 정비하는 창작 차고
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
          떠오른 문장, 여행길에 마주친 풍경 사진, 캐릭터 설정, 그림 연습과
          독서의 흔적까지. 흩어지기 쉬운 모든 창작의 재료를 한곳에 모아
          나만의 장편 이야기로 조립하고 친구들에게 들려주세요.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/novel/new"
            className={cn(
              buttonVariants({ size: "lg" }),
              "rounded-xl px-4 py-2.5 h-auto font-semibold shadow-sm"
            )}
          >
            <span>📖</span>
            <span>새 소설 작품 만들기</span>
          </Link>
          <Link
            href="/novel"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "rounded-xl bg-card px-4 py-2.5 h-auto font-semibold"
            )}
          >
            <span>📚</span>
            <span>내 소설 책장</span>
          </Link>
          <Link
            href="/idea/new"
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "rounded-xl px-4 py-2.5 h-auto font-semibold"
            )}
          >
            <span>💡</span>
            <span>아이디어 메모</span>
          </Link>
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="categories-heading"
            className="text-lg font-bold text-foreground"
          >
            창고 서랍 둘러보기
          </h2>
          <span className="text-xs text-muted-foreground">6개 창작 공간</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => (
            <Link key={category.slug} href={`/${category.slug}`} className="group">
              <Card
                className={cn(
                  "h-full rounded-2xl border ring-0 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md",
                  category.accentBg,
                  category.accentBorder
                )}
              >
                <CardHeader className="pb-1">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{category.emoji}</span>
                    <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                      들어가기 →
                    </span>
                  </div>
                  <CardTitle className={cn("mt-2 font-bold", category.accentText)}>
                    {category.label}
                  </CardTitle>
                  <CardDescription className="text-foreground/75">
                    {category.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <Card className="rounded-2xl border border-dashed border-border bg-card/70 ring-0">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle id="recent-heading" className="text-lg font-bold">
            최근 기록
          </CardTitle>
          <Badge variant="secondary">준비 중</Badge>
        </CardHeader>
        <CardContent className="py-6 text-center">
          <p className="text-sm font-medium text-foreground/85">
            아직 등록된 창작 기록이 없습니다.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            데이터베이스 연결이 완료되면 최근에 작성한 소설, 사진, 메모가 이곳에
            자동으로 모입니다.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
