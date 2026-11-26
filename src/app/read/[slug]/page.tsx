import Link from "next/link";
import { Suspense } from "react";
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
import { cn } from "@/lib/utils";

async function ReadNovelOverviewContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="space-y-8">
      <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="flex h-44 w-32 shrink-0 flex-col items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-center text-amber-900">
              <span className="text-3xl">📘</span>
              <span className="mt-2 text-xs font-medium">작품 표지</span>
            </div>

            <div className="space-y-3 flex-1">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">연재중</Badge>
                <Badge variant="outline">친구 공유 전용</Badge>
                <Badge variant="outline">골격 미리보기</Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                은하철도의 작은 정비소
              </h1>
              <p className="text-xs font-mono text-muted-foreground">
                작품 주소: /read/{slug}
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                별과 별 사이를 달리는 낡은 열차를 고치며 비밀을 풀어가는 소년
                정비사의 장편 모험기. 데이터베이스 연동이 완료되면 실제 작품
                소개글이 여기에 표시됩니다.
              </p>
              <div className="pt-2">
                <Link
                  href={`/read/${slug}/1`}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "rounded-xl px-5 py-2.5 h-auto font-semibold shadow-sm"
                  )}
                >
                  📖 1화부터 읽기
                </Link>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-bold">회차 목차</CardTitle>
          <CardDescription>
            작가가 공개 발행한 회차만 순서대로 표시됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <Link
            href={`/read/${slug}/1`}
            className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3.5 hover:bg-accent/50 transition-colors"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-primary">
                  제 1화
                </span>
                <span className="text-sm font-semibold text-foreground">
                  멈춰 있던 시계가 다시 돌기 시작했다 (예시)
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                미리보기 회차 · 클릭하면 독자 읽기 화면을 확인할 수 있습니다
              </p>
            </div>
            <span className="text-xs font-medium text-primary">읽기 →</span>
          </Link>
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
        <Card className="rounded-2xl border border-border bg-card ring-0">
          <CardContent className="p-8 text-sm text-muted-foreground">
            작품 정보를 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <ReadNovelOverviewContent params={params} />
    </Suspense>
  );
}
