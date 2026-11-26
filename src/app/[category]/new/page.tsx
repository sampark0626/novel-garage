import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({
    category: category.slug,
  }));
}

export default async function NewCategoryEntryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{category.emoji}</span>
          <div>
            <h1 className="text-xl font-bold text-foreground">
              새 {category.label} 기록
            </h1>
            <p className="text-xs text-muted-foreground">
              {category.description}
            </p>
          </div>
        </div>
        <Link
          href={`/${category.slug}`}
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          ← 목록으로
        </Link>
      </div>

      <Separator />

      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
        저장 기능은 <strong>준비 중</strong>입니다. 현재는 입력 폼 구조만 미리
        확인할 수 있습니다.
      </div>

      <Card className="rounded-2xl border border-border bg-card ring-0 shadow-sm">
        <CardContent className="p-6">
          <form className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="title" className="font-semibold">
                제목
              </Label>
              <Input
                id="title"
                name="title"
                type="text"
                placeholder="제목을 입력하세요"
                className="h-10 rounded-xl bg-background/60 px-3.5"
              />
            </div>

            {category.slug === "novel" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="series" className="font-semibold">
                    작품(연재) 이름
                  </Label>
                  <Input
                    id="series"
                    name="series"
                    type="text"
                    placeholder="예: 은하철도의 작은 정비소"
                    className="h-10 rounded-xl bg-background/60 px-3.5"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="episode" className="font-semibold">
                    회차 번호
                  </Label>
                  <Input
                    id="episode"
                    name="episode"
                    type="number"
                    min={1}
                    placeholder="1"
                    className="h-10 rounded-xl bg-background/60 px-3.5"
                  />
                </div>
              </div>
            )}

            {category.slug === "review" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="bookTitle" className="font-semibold">
                    책 제목
                  </Label>
                  <Input
                    id="bookTitle"
                    name="bookTitle"
                    type="text"
                    placeholder="읽은 책의 제목"
                    className="h-10 rounded-xl bg-background/60 px-3.5"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bookAuthor" className="font-semibold">
                    저자
                  </Label>
                  <Input
                    id="bookAuthor"
                    name="bookAuthor"
                    type="text"
                    placeholder="작가 이름"
                    className="h-10 rounded-xl bg-background/60 px-3.5"
                  />
                </div>
              </div>
            )}

            {(category.slug === "location" || category.slug === "webtoon") && (
              <div className="space-y-1.5">
                <Label htmlFor="image" className="font-semibold">
                  {category.slug === "location"
                    ? "로케 사진 업로드"
                    : "그림·콘티 이미지 업로드"}
                </Label>
                <Input
                  id="image"
                  name="image"
                  type="file"
                  accept="image/*"
                  className="h-auto rounded-xl border-dashed bg-background/60 px-3.5 py-3 file:mr-4 file:h-auto file:rounded-lg file:bg-accent file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-accent-foreground"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="content" className="font-semibold">
                본문 (Markdown 지원 예정)
              </Label>
              <Textarea
                id="content"
                name="content"
                rows={10}
                placeholder="자유롭게 이야기를 적어보세요..."
                className="min-h-56 rounded-xl bg-background/60 px-3.5 py-3 leading-relaxed"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tags" className="font-semibold">
                태그
              </Label>
              <Input
                id="tags"
                name="tags"
                type="text"
                placeholder="쉼표(,)로 구분 예: 판타지, 세계관, 기차역"
                className="h-10 rounded-xl bg-background/60 px-3.5"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                href={`/${category.slug}`}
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
                저장하기 (준비 중)
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
