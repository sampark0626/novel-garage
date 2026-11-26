import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

async function NovelWriterContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <Link
            href={`/novel/${slug}`}
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            ← 작품 관리 ({slug})
          </Link>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <h1 className="text-xl font-bold text-foreground">
              PC 장편 집필실
            </h1>
            <Badge variant="secondary">자동 회차 · #1화 예정</Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            disabled
            className="rounded-xl h-9"
            title="DB 연동 후 활성화됩니다"
          >
            임시저장 (준비 중)
          </Button>
          <Button
            type="button"
            disabled
            className="rounded-xl h-9 font-semibold"
            title="DB 연동 후 활성화됩니다"
          >
            친구 공개 발행 (준비 중)
          </Button>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 items-start">
        <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
          <CardContent className="p-6 space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="episode-title" className="font-semibold">
                회차 소제목
              </Label>
              <Input
                id="episode-title"
                name="title"
                type="text"
                placeholder="예: 제1화. 멈춰 있던 시계가 다시 돌기 시작했다"
                className="h-11 rounded-xl bg-background/60 px-3.5 text-base font-medium"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="episode-content" className="font-semibold">
                  소설 본문
                </Label>
                <span className="text-xs text-muted-foreground">
                  장면 전환: ***
                </span>
              </div>
              <Textarea
                id="episode-content"
                name="content"
                rows={18}
                placeholder="편안한 마음으로 다음 장면을 이어 써 보세요..."
                className="min-h-[420px] rounded-xl bg-background/50 px-4 py-3.5 text-base leading-8"
              />
              <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                <span>글자 수: 0자</span>
                <span>자동 임시저장 기능은 Phase 2에서 연결됩니다</span>
              </div>
            </div>

            <Separator />

            <div className="space-y-1.5">
              <Label htmlFor="author-note" className="font-semibold">
                ✍️ 작가의 말 (친구들에게 남기는 한마디)
              </Label>
              <Textarea
                id="author-note"
                name="authorNote"
                rows={3}
                placeholder="예: 이번 화는 지난주 여행에서 찍은 기차역 사진을 떠올리며 썼어요!"
                className="min-h-20 rounded-xl bg-background/50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </CardContent>
        </Card>

        <aside className="lg:sticky lg:top-6 space-y-4">
          <Card className="rounded-2xl border border-border bg-card/90 ring-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold">
                🧰 창고 참고 서랍
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                장편을 쓰면서 설정·장면 사진을 옆에 띄워두고 바로 확인할 수 있는
                보조 패널입니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">💡 아이디어</Badge>
                <Badge variant="outline">📷 로케 사진</Badge>
                <Badge variant="outline">📝 메모</Badge>
              </div>

              <div className="rounded-xl border border-dashed border-border bg-background/70 p-4 text-xs leading-relaxed text-muted-foreground">
                DB 연동이 완료되면 창고에 모아둔 캐릭터 설정, 여행 로케 사진,
                짧은 메모들이 여기에 표시되어 글을 쓰며 바로 참고할 수 있습니다.
              </div>

              <div className="space-y-1.5 pt-1 text-xs">
                <p className="font-semibold text-foreground">서랍 바로 열기</p>
                <div className="flex flex-col gap-1">
                  <Link
                    href="/idea"
                    className="rounded-lg px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  >
                    💡 창작 아이디어 보기 →
                  </Link>
                  <Link
                    href="/location"
                    className="rounded-lg px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  >
                    📷 로케 사진 보기 →
                  </Link>
                  <Link
                    href="/memo"
                    className="rounded-lg px-2.5 py-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  >
                    📝 메모 보기 →
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function NovelWriterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <Card className="rounded-2xl border border-border bg-card ring-0">
          <CardContent className="p-8 text-sm text-muted-foreground">
            집필실을 여는 중입니다...
          </CardContent>
        </Card>
      }
    >
      <NovelWriterContent params={params} />
    </Suspense>
  );
}
