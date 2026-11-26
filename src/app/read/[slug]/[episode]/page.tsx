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

async function ReadEpisodeContent({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}) {
  const { slug, episode } = await params;
  const epNum = Math.max(1, Number.parseInt(episode, 10) || 1);
  const prevEp = epNum > 1 ? epNum - 1 : null;
  const nextEp = epNum + 1;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between text-sm">
        <Link
          href={`/read/${slug}`}
          className="font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          ← 작품 목차로 돌아가기
        </Link>
        <Badge variant="outline">제 {epNum}화</Badge>
      </div>

      <article className="rounded-2xl border border-border bg-card p-6 sm:p-10 shadow-sm space-y-6">
        <header className="space-y-2 border-b border-border pb-5">
          <p className="text-xs font-mono font-semibold text-primary">
            제 {epNum}화 · 미리보기 뷰어
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            멈춰 있던 시계가 다시 돌기 시작했다
          </h1>
        </header>

        <div className="space-y-5 text-base leading-8 text-foreground/90">
          <p>
            밤 열한 시가 조금 넘었을 때, 낡은 플랫폼 끝자락의 시계탑에서
            오래된 태엽이 풀리는 소리가 났다. 마을 사람들은 모두 그 시계가
            십 년 전에 이미 망가졌다고 믿고 있었다.
          </p>
          <p className="text-sm text-muted-foreground rounded-xl bg-muted/50 px-4 py-3">
            ※ 현재 화면은 친구 공유용 읽기 뷰어 골격입니다. 데이터베이스
            연동이 완료되면 작가가 발행(`published`)한 실제 회차 본문이 이
            자리에 표시됩니다.
          </p>
        </div>
      </article>

      <Card className="rounded-2xl border border-border bg-accent/40 ring-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-bold">✍️ 작가의 말</CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-muted-foreground">
          첫 화를 읽어주셔서 감사합니다! 다음 화도 열심히 써서 올려볼게요.
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        {prevEp ? (
          <Link
            href={`/read/${slug}/${prevEp}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-xl bg-card px-4 py-2 h-auto"
            )}
          >
            ← 이전 화 ({prevEp}화)
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">첫 번째 회차입니다</span>
        )}

        <Link
          href={`/read/${slug}`}
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "rounded-xl px-4 py-2 h-auto"
          )}
        >
          목차
        </Link>

        <Link
          href={`/read/${slug}/${nextEp}`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "rounded-xl bg-card px-4 py-2 h-auto"
          )}
        >
          다음 화 ({nextEp}화) →
        </Link>
      </div>

      <Separator />

      <Card className="rounded-2xl border border-dashed border-border bg-card/60 ring-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold">
              💬 친구들의 응원 한마디
            </CardTitle>
            <Badge variant="secondary">준비 중</Badge>
          </div>
          <CardDescription>
            추후 친구들이 로그인 없이 닉네임과 하트(❤️)로 응원 댓글을 남길 수
            있도록 연결될 영역입니다.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export default function ReadEpisodePage({
  params,
}: {
  params: Promise<{ slug: string; episode: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-2xl border border-border bg-card ring-0">
          <CardContent className="p-8 text-sm text-muted-foreground">
            회차를 불러오는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <ReadEpisodeContent params={params} />
    </Suspense>
  );
}
