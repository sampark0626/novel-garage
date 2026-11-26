import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl border border-[#e5dccf] bg-gradient-to-br from-[#fffdf9] via-[#faf3e8] to-[#f4e7d6] p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#e2cfb8] bg-white/80 px-3 py-1 text-xs font-medium text-[#8b4513]">
          <span>🛠️</span>
          <span>Novel Garage · 창작 작업실</span>
        </div>
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-[#231f1b]">
          꿈을 정비하는 창작 차고
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-[#574d43]">
          떠오른 문장, 여행길에 마주친 풍경 사진, 캐릭터 설정, 그림 연습과
          독서의 흔적까지. 흩어지기 쉬운 모든 창작의 재료를 한곳에 모아
          나만의 이야기로 조립해 보세요.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/novel/new"
            className="inline-flex items-center gap-2 rounded-xl bg-[#b85d19] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#9f4f13] transition-colors"
          >
            <span>📖</span>
            <span>새 소설 쓰기</span>
          </Link>
          <Link
            href="/idea/new"
            className="inline-flex items-center gap-2 rounded-xl border border-[#d8cbb9] bg-white px-4 py-2.5 text-sm font-semibold text-[#3c342d] hover:bg-[#f6efe5] transition-colors"
          >
            <span>💡</span>
            <span>아이디어 메모</span>
          </Link>
        </div>
      </section>

      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2
            id="categories-heading"
            className="text-lg font-bold text-[#231f1b]"
          >
            창고 서랍 둘러보기
          </h2>
          <span className="text-xs text-[#7c7065]">6개 창작 공간</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => (
            <Link
              key={category.slug}
              href={`/${category.slug}`}
              className={`group rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-md ${category.accentBg} ${category.accentBorder}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{category.emoji}</span>
                <span className="text-xs font-medium text-[#7c7065] group-hover:text-[#231f1b] transition-colors">
                  들어가기 →
                </span>
              </div>
              <h3 className={`mt-3 text-base font-bold ${category.accentText}`}>
                {category.label}
              </h3>
              <p className="mt-1 text-sm text-[#5c5248]">
                {category.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="recent-heading"
        className="rounded-2xl border border-dashed border-[#d8cbb9] bg-white/70 p-6"
      >
        <div className="flex items-center justify-between">
          <h2 id="recent-heading" className="text-lg font-bold text-[#231f1b]">
            최근 기록
          </h2>
          <span className="rounded-full bg-[#f0e7da] px-2.5 py-0.5 text-xs font-medium text-[#6f655a]">
            준비 중
          </span>
        </div>
        <div className="mt-4 py-8 text-center">
          <p className="text-sm font-medium text-[#4a423a]">
            아직 등록된 창작 기록이 없습니다.
          </p>
          <p className="mt-1 text-xs text-[#7c7065]">
            데이터베이스 연결이 완료되면 최근에 작성한 소설, 사진, 메모가 이곳에
            자동으로 모입니다.
          </p>
        </div>
      </section>
    </div>
  );
}
