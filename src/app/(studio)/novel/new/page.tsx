import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function NewNovelPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📖</span>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              새 소설 작품 만들기
            </h1>
            <p className="text-xs text-muted-foreground">
              장편 시리즈의 책 표지와 소개를 먼저 만들어 두고 회차를 이어 씁니다.
            </p>
          </div>
        </div>
        <Link
          href="/novel"
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          ← 내 소설 책장
        </Link>
      </div>

      <Separator />

      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
        작품 저장 기능은 <strong>준비 중</strong>입니다. 현재는 장편 작품 생성
        입력 구조만 미리 확인할 수 있습니다.
      </div>

      <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
        <CardContent className="p-6">
          <form className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="font-semibold">
                작품 제목
              </Label>
              <Input
                id="title"
                name="title"
                type="text"
                placeholder="예: 은하철도의 작은 정비소"
                className="h-10 rounded-xl bg-background/60 px-3.5"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="slug" className="font-semibold">
                  공유 링크 주소 (영문/숫자/하이픈)
                </Label>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono text-muted-foreground shrink-0">
                    /read/
                  </span>
                  <Input
                    id="slug"
                    name="slug"
                    type="text"
                    placeholder="galaxy-garage"
                    className="h-10 rounded-xl bg-background/60 px-3 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="genre" className="font-semibold">
                  장르
                </Label>
                <Input
                  id="genre"
                  name="genre"
                  type="text"
                  placeholder="예: 판타지, SF, 추리, 성장물"
                  className="h-10 rounded-xl bg-background/60 px-3.5"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="synopsis" className="font-semibold">
                작품 소개 (줄거리)
              </Label>
              <Textarea
                id="synopsis"
                name="synopsis"
                rows={4}
                placeholder="친구들에게 보여줄 작품 소개글을 적어보세요..."
                className="min-h-28 rounded-xl bg-background/60 px-3.5 py-3 leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cover" className="font-semibold">
                표지 이미지 (선택)
              </Label>
              <Input
                id="cover"
                name="cover"
                type="file"
                accept="image/*"
                className="h-auto rounded-xl border-dashed bg-background/60 px-3.5 py-3 file:mr-4 file:h-auto file:rounded-lg file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-accent-foreground"
              />
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">
                  공유 범위 설정
                </span>
                <Badge variant="secondary">기본값: 링크 공유</Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <strong>링크를 아는 친구만 열람 (검색엔진 비노출)</strong>: 검색
                엔진에는 노출되지 않으며, 공유 링크를 받은 친구는 로그인 없이
                바로 읽을 수 있습니다.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                href="/novel"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "rounded-xl px-4 py-2.5 h-auto"
                )}
              >
                취소
              </Link>
              <Button
                type="button"
                disabled
                className="rounded-xl px-5 py-2.5 h-auto font-semibold"
                title="DB 연동 후 활성화됩니다"
              >
                작품 만들기 (준비 중)
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
