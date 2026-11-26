import { Plus } from "lucide-react";
import Link from "next/link";
import { NovelBookshelfClient } from "@/components/NovelBookshelfClient";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export default function NovelBookshelfPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-500 text-2xl text-white shadow-sm shadow-indigo-200">
            📖
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              연재 소설 · 내 책장
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              장편 시리즈 작품을 만들고 회차별로 연재해 친구들에게 링크로
              공유하세요.
            </p>
          </div>
        </div>

        <Link
          href="/novel/new"
          className={cn(
            buttonVariants({ size: "lg" }),
            "min-h-11 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 h-auto font-semibold text-white shadow-sm shadow-indigo-200 hover:opacity-95"
          )}
        >
          <Plus className="h-4 w-4" />
          <span>새 작품 만들기</span>
        </Link>
      </div>

      <Separator />

      <NovelBookshelfClient />
    </div>
  );
}
