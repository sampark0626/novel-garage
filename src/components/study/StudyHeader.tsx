"use client";

import { Compass, Feather, GraduationCap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserStatusBadge } from "@/components/UserStatusBadge";
import { cn } from "@/lib/utils";

export function StudyHeader() {
  const pathname = usePathname();
  const inSocial = pathname.startsWith("/study/social");

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link href="/study" className="flex items-center gap-2.5 group min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white transition-colors duration-200 group-hover:bg-[#162c49]">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="font-serif text-[16px] sm:text-[17px] font-bold tracking-tight text-stone-900 truncate">
                준선이의 공부방
              </p>
              <p className="text-[13px] font-medium text-stone-500 hidden sm:block">
                {inSocial ? "한국사 이상현상 연구원 · 초5 사회" : "과목별 시험 대비실"}
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="공부방 이동">
            <Link
              href="/study"
              className={cn(
                "rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors",
                pathname === "/study"
                  ? "bg-[#ebf0f5] text-[#1e3a5f]"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              )}
            >
              과목 선택
            </Link>
            <Link
              href="/study/social"
              className={cn(
                "rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors",
                inSocial
                  ? "bg-[#ebf0f5] text-[#1e3a5f]"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              )}
            >
              사회 · 이상현상 연구원
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 sm:px-3 py-1.5 text-[13px] font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <Compass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">아지트 입구</span>
            <span className="sm:hidden">입구</span>
          </Link>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 sm:px-3 py-1.5 text-[13px] font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
          >
            <Feather className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">소설 창고</span>
            <span className="sm:hidden">창고</span>
          </Link>
          <UserStatusBadge />
        </div>
      </div>
    </header>
  );
}
