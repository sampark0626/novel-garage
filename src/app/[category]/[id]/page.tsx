import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getCategoryBySlug } from "@/lib/categories";

async function EntryDetailContent({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  const { category: slug, id } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between border-b border-[#e5dccf] pb-4">
        <div className="flex items-center gap-2 text-sm text-[#6f655a]">
          <span>{category.emoji}</span>
          <span>{category.label}</span>
          <span>/</span>
          <span className="font-mono text-xs text-[#8a7e72]">#{id}</span>
        </div>
        <Link
          href={`/${category.slug}`}
          className="text-sm font-medium text-[#6f655a] hover:text-[#231f1b]"
        >
          ← 목록으로
        </Link>
      </div>

      <article className="rounded-2xl border border-[#e5dccf] bg-white p-6 sm:p-8 shadow-sm">
        <span className="inline-block rounded-full bg-[#f0e7da] px-2.5 py-0.5 text-xs font-medium text-[#6f655a]">
          상세 페이지 골격
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#231f1b]">
          기록 상세 보기 (#{id})
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[#5c5248]">
          데이터베이스 연동이 완료되면 이 화면에서{" "}
          <strong>{category.label}</strong> 기록의 본문, 태그, 첨부 이미지
          등을 읽고 수정할 수 있습니다.
        </p>
      </article>
    </div>
  );
}

export default function EntryDetailPlaceholderPage({
  params,
}: {
  params: Promise<{ category: string; id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl rounded-2xl border border-[#e5dccf] bg-white p-8 text-sm text-[#7c7065]">
          기록을 불러오는 중입니다...
        </div>
      }
    >
      <EntryDetailContent params={params} />
    </Suspense>
  );
}
