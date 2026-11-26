"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";

export function GarageSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col border-r border-[#e5dccf] bg-[#f5efe6]/70">
      <div className="px-5 py-6 border-b border-[#e5dccf]">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#b85d19] text-white text-lg shadow-sm">
            🛠️
          </span>
          <div>
            <p className="text-base font-bold tracking-tight text-[#231f1b] group-hover:text-[#b85d19] transition-colors">
              Novel Garage
            </p>
            <p className="text-xs text-[#6f655a]">나의 창작 창고</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="창작 메뉴">
        <Link
          href="/"
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            pathname === "/"
              ? "bg-[#231f1b] text-[#faf7f2]"
              : "text-[#4a423a] hover:bg-[#ebe2d5]"
          }`}
        >
          <span>🏠</span>
          <span>작업실 홈</span>
        </Link>

        <div className="pt-4 pb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8a7e72]">
          창고 서랍
        </div>

        {CATEGORIES.map((cat) => {
          const href = `/${cat.slug}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={cat.slug}
              href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-[#b85d19] text-white shadow-sm"
                  : "text-[#4a423a] hover:bg-[#ebe2d5]"
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#e5dccf] text-xs text-[#7c7065]">
        <p className="font-medium text-[#4a423a]">창작 공구함</p>
        <p className="mt-1 leading-relaxed">
          초안, 영감, 사진, 그림 연습을 한곳에 차곡차곡 쌓아두세요.
        </p>
      </div>
    </aside>
  );
}

export function GarageMobileHeader() {
  const pathname = usePathname();

  return (
    <header className="md:hidden sticky top-0 z-20 border-b border-[#e5dccf] bg-[#faf7f2]/95 backdrop-blur">
      <div className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#b85d19] text-white text-base">
            🛠️
          </span>
          <span className="font-bold tracking-tight text-[#231f1b]">
            Novel Garage
          </span>
        </Link>
        <span className="text-xs text-[#6f655a]">나의 창작 창고</span>
      </div>

      <nav
        className="flex items-center gap-1.5 overflow-x-auto px-4 pb-3"
        aria-label="모바일 창작 메뉴"
      >
        <Link
          href="/"
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            pathname === "/"
              ? "bg-[#231f1b] text-[#faf7f2]"
              : "bg-[#efe7dc] text-[#4a423a]"
          }`}
        >
          🏠 홈
        </Link>
        {CATEGORIES.map((cat) => {
          const href = `/${cat.slug}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={cat.slug}
              href={href}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "bg-[#b85d19] text-white"
                  : "bg-[#efe7dc] text-[#4a423a]"
              }`}
            >
              {cat.emoji} {cat.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
