import Link from "next/link";
import { Suspense } from "react";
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
import { cn } from "@/lib/utils";

async function NovelManageContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/novel"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            ← 내 소설 책장
          </Link>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <h1 className="text-2xl font-bold text-foreground">
              작품 관리 · {slug}
            </h1>
            <Badge variant="secondary">링크 공개 (검색 비노출)</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            회차 목록을 관리하고 친구들에게 보낼 읽기 링크를 확인하세요.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/read/${slug}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-xl bg-card px-4 py-2 h-auto"
            )}
          >
            👀 친구 공유 화면 열기
          </Link>
          <Link
            href={`/novel/${slug}/write`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "rounded-xl px-4 py-2.5 h-auto font-semibold shadow-sm"
            )}
          >
            <span>+</span>
            <span>다음 화 쓰기</span>
          </Link>
        </div>
      </div>

      <Separator />

      <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-bold">
            🔗 친구 공유 링크
          </CardTitle>
          <CardDescription>
            이 링크를 친구에게 보내면 로그인 없이 바로 소설을 읽을 수 있습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row gap-2">
          <Input
            readOnly
            value={`/read/${slug}`}
            className="h-10 rounded-xl bg-muted/50 font-mono text-sm"
          />
          <Button
            type="button"
            variant="outline"
            disabled
            className="h-10 rounded-xl shrink-0"
          >
            링크 복사 (준비 중)
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold">연재 회차 목록</CardTitle>
            <CardDescription>
              임시저장(`draft`)은 본인만 보이고, 발행(`published`) 회차만 친구에게
              보입니다.
            </CardDescription>
          </div>
          <Badge variant="outline">골격 미리보기</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <Link
            href={`/read/${slug}/1`}
            className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 hover:bg-accent/50 transition-colors"
          >
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold text-primary">
                  1화
                </span>
                <span className="text-sm font-semibold text-foreground">
                  프롤로그: 낡은 플랫폼의 불빛 (예시)
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                독자 화면에서 1화가 어떻게 보이는지 미리 확인할 수 있습니다.
              </p>
            </div>
            <Badge variant="secondary">미리보기 →</Badge>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function NovelManagePage({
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
      <NovelManageContent params={params} />
    </Suspense>
  );
}
