import Link from "next/link";
import { NewNovelForm } from "@/components/NewNovelForm";
import { Separator } from "@/components/ui/separator";

export default function NewNovelPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-2">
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
          className="text-sm font-medium text-muted-foreground hover:text-foreground shrink-0"
        >
          ← 내 소설 책장
        </Link>
      </div>

      <Separator />

      <NewNovelForm />
    </div>
  );
}
