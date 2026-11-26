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
import { cn } from "@/lib/utils";

export default function NovelBookshelfPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-2xl">
            📖
          </span>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              연재 소설 · 내 책장
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              장편 시리즈 작품을 만들고 회차별로 연재해 친구들에게 링크로
              공유하세요.
            </p>
          </div>
        </div>

        <Link
          href="/novel/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "rounded-xl px-4 py-2.5 h-auto font-semibold shadow-sm"
          )}
        >
          <span>+</span>
          <span>새 작품 만들기</span>
        </Link>
      </div>

      <Separator />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
          <CardHeader className="pb-2">
            <div className="flex items-start gap-4">
              <div className="flex h-28 w-20 shrink-0 flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-center text-xs text-amber-900">
                <span className="text-2xl">📘</span>
                <span className="mt-1 font-medium">표지 슬롯</span>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">미리보기 예시</Badge>
                  <Badge variant="outline">판타지 · 연재중</Badge>
                  <Badge variant="outline">링크 공유</Badge>
                </div>
                <CardTitle className="text-lg font-bold">
                  은하철도의 작은 정비소
                </CardTitle>
                <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                  별과 별 사이를 달리는 낡은 열차를 고치며 비밀을 풀어가는
                  소년 정비사의 장편 모험기.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-2 text-xs text-muted-foreground">
            공유 주소:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
              /read/sample-novel
            </code>
          </CardContent>

          <CardFooter className="flex flex-wrap gap-2 bg-muted/40">
            <Link
              href="/novel/sample-novel/write"
              className={cn(
                buttonVariants({ size: "sm" }),
                "rounded-lg font-semibold"
              )}
            >
              ✍️ 다음 화 쓰기
            </Link>
            <Link
              href="/novel/sample-novel"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-lg bg-background"
              )}
            >
              작품 관리
            </Link>
            <Link
              href="/read/sample-novel"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "rounded-lg text-muted-foreground"
              )}
            >
              친구 공유 화면 →
            </Link>
          </CardFooter>
        </Card>

        <Card className="rounded-2xl border border-dashed border-border bg-card/60 ring-0 flex flex-col justify-center">
          <CardContent className="p-8 text-center">
            <p className="text-2xl">📚</p>
            <h2 className="mt-2 text-base font-semibold text-foreground">
              새 장편 시리즈를 시작해 보세요
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              DB 연동(Phase 2)이 연결되면 직접 만든 소설 작품들이 책장 형태로
              여기에 표시됩니다.
            </p>
            <div className="mt-4">
              <Link
                href="/novel/new"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "rounded-xl bg-background px-4 py-2 h-auto"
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
