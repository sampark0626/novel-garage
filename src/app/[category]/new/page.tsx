import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, getCategoryBySlug } from "@/lib/categories";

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
      <div className="flex items-center justify-between border-b border-[#e5dccf] pb-4">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{category.emoji}</span>
          <div>
            <h1 className="text-xl font-bold text-[#231f1b]">
              새 {category.label} 기록
            </h1>
            <p className="text-xs text-[#6f655a]">{category.description}</p>
          </div>
        </div>
        <Link
          href={`/${category.slug}`}
          className="text-sm font-medium text-[#6f655a] hover:text-[#231f1b]"
        >
          ← 목록으로
        </Link>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
        저장 기능은 <strong>준비 중</strong>입니다. 현재는 입력 폼 구조만 미리
        확인할 수 있습니다.
      </div>

      <form className="space-y-5 rounded-2xl border border-[#e5dccf] bg-white p-6 shadow-sm">
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-semibold text-[#3c342d]"
          >
            제목
          </label>
          <input
            id="title"
            name="title"
            type="text"
            placeholder="제목을 입력하세요"
            className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-2.5 text-sm text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
          />
        </div>

        {category.slug === "novel" && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="series"
                className="block text-sm font-semibold text-[#3c342d]"
              >
                작품(연재) 이름
              </label>
              <input
                id="series"
                name="series"
                type="text"
                placeholder="예: 은하철도의 작은 정비소"
                className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-2.5 text-sm text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="episode"
                className="block text-sm font-semibold text-[#3c342d]"
              >
                회차 번호
              </label>
              <input
                id="episode"
                name="episode"
                type="number"
                min={1}
                placeholder="1"
                className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-2.5 text-sm text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
              />
            </div>
          </div>
        )}

        {category.slug === "review" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="bookTitle"
                className="block text-sm font-semibold text-[#3c342d]"
              >
                책 제목
              </label>
              <input
                id="bookTitle"
                name="bookTitle"
                type="text"
                placeholder="읽은 책의 제목"
                className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-2.5 text-sm text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="bookAuthor"
                className="block text-sm font-semibold text-[#3c342d]"
              >
                저자
              </label>
              <input
                id="bookAuthor"
                name="bookAuthor"
                type="text"
                placeholder="작가 이름"
                className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-2.5 text-sm text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
              />
            </div>
          </div>
        )}

        {(category.slug === "location" || category.slug === "webtoon") && (
          <div>
            <label
              htmlFor="image"
              className="block text-sm font-semibold text-[#3c342d]"
            >
              {category.slug === "location"
                ? "로케 사진 업로드"
                : "그림·콘티 이미지 업로드"}
            </label>
            <input
              id="image"
              name="image"
              type="file"
              accept="image/*"
              className="mt-1.5 block w-full rounded-xl border border-dashed border-[#cfc2b0] bg-[#fcfaf6] px-3.5 py-3 text-sm text-[#5c5248] file:mr-4 file:rounded-lg file:border-0 file:bg-[#efe6d8] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#3c342d]"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="content"
            className="block text-sm font-semibold text-[#3c342d]"
          >
            본문 (Markdown 지원 예정)
          </label>
          <textarea
            id="content"
            name="content"
            rows={10}
            placeholder="자유롭게 이야기를 적어보세요..."
            className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-3 text-sm leading-relaxed text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="tags"
            className="block text-sm font-semibold text-[#3c342d]"
          >
            태그
          </label>
          <input
            id="tags"
            name="tags"
            type="text"
            placeholder="쉼표(,)로 구분 예: 판타지, 세계관, 기차역"
            className="mt-1.5 w-full rounded-xl border border-[#dcd1c1] bg-[#fcfaf6] px-3.5 py-2.5 text-sm text-[#231f1b] placeholder:text-[#a29587] focus:border-[#b85d19] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href={`/${category.slug}`}
            className="rounded-xl border border-[#d8cbb9] px-4 py-2.5 text-sm font-medium text-[#5c5248] hover:bg-[#f6efe5]"
          >
            취소
          </Link>
          <button
            type="button"
            disabled
            className="cursor-not-allowed rounded-xl bg-[#cbbba8] px-5 py-2.5 text-sm font-semibold text-white"
            title="DB 연동 후 활성화됩니다"
          >
            저장하기 (준비 중)
          </button>
        </div>
      </form>
    </div>
  );
}
