"use client";

import {
  BookOpen,
  Compass,
  Feather,
  GraduationCap,
  Grid3x3,
  Home,
  PenLine,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserStatusBadge } from "@/components/UserStatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function GarageSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col border-r border-sidebar-border bg-sidebar">
      <div className="px-5 py-5 border-b border-sidebar-border space-y-4">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white transition-colors group-hover:bg-[#162c49]">
            <Feather className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="font-serif text-[16px] font-bold tracking-tight text-stone-900 group-hover:text-[#1e3a5f] transition-colors truncate">
              준선이의 소설 집필실
            </p>
            <p className="text-[13px] font-medium text-stone-500">
              소설 창고 · 아지트 홈으로
            </p>
          </div>
        </Link>

        <Link
          href="/novel"
          className={cn(
            buttonVariants({ size: "default" }),
            "w-full h-10 rounded-xl bg-[#1e3a5f] text-white text-sm font-semibold hover:bg-[#162c49] transition-colors duration-200"
          )}
        >
          <PenLine className="h-4 w-4" />
          <span>소설 집필실 들어가기</span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="창작 메뉴">
        <Link
          href="/studio"
          className={cn(
            "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
            pathname === "/studio"
              ? "bg-[#ebf0f5] text-[#1e3a5f] font-semibold"
              : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          )}
        >
          <span className="flex items-center gap-2.5">
            <Home className="h-4 w-4 shrink-0" />
            <span>소설 창고 홈</span>
          </span>
        </Link>

        <div className="pt-4 pb-1.5 px-3 text-[13px] font-semibold text-stone-400">
          집필실 서랍
        </div>

        {CATEGORIES.map((cat) => {
          const href = `/${cat.slug}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={cat.slug}
              href={href}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                active
                  ? "bg-[#ebf0f5] text-[#1e3a5f] font-semibold"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
              )}
            >
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true">{cat.emoji}</span>
                <span>{cat.label}</span>
              </span>
            </Link>
          );
        })}

        <div className="pt-4 pb-1.5 px-3 text-[13px] font-semibold text-stone-400">
          공모전 준비
        </div>

        <Link
          href="/manuscript"
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
            pathname === "/manuscript"
              ? "bg-[#ebf0f5] text-[#1e3a5f] font-semibold"
              : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          )}
        >
          <Grid3x3 className="h-4 w-4 shrink-0" />
          <span>원고지 변환실</span>
        </Link>

        <div className="pt-4 pb-1.5 px-3 text-[13px] font-semibold text-stone-400">
          아지트 · 독자 · 관리
        </div>

        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors duration-150"
        >
          <Compass className="h-4 w-4 shrink-0" />
          <span>아지트 입구</span>
        </Link>

        <Link
          href="/study"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors duration-150"
        >
          <GraduationCap className="h-4 w-4 shrink-0" />
          <span>공부방으로 이동</span>
        </Link>

        <Link
          href="/read"
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
            pathname === "/read" || pathname.startsWith("/read/")
              ? "bg-[#ebf0f5] text-[#1e3a5f] font-semibold"
              : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          )}
        >
          <BookOpen className="h-4 w-4 shrink-0" />
          <span>독자 서재 둘러보기</span>
        </Link>

        <Link
          href="/members"
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150",
            pathname === "/members"
              ? "bg-[#ebf0f5] text-[#1e3a5f] font-semibold"
              : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
          )}
        >
          <Users className="h-4 w-4 shrink-0" />
          <span>친구 승인 관리</span>
        </Link>
      </nav>

      <div className="p-4 pb-12 border-t border-sidebar-border space-y-3">
        <div className="flex items-center justify-between px-1">
          <UserStatusBadge />
        </div>
        <div className="border-t border-stone-200 pt-3 space-y-1.5">
          <p className="text-[13px] font-semibold text-stone-800">
            친구 공유 서재
          </p>
          <p className="text-[13px] leading-relaxed text-stone-500">
            초대한 친구들에게 보이는 작품 목록 화면을 바로 확인합니다.
          </p>
          <Link
            href="/read"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1e3a5f] hover:underline"
          >
            <span>독자 서재로 이동 →</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}

export function GarageMobileHeader() {
  const pathname = usePathname();

  return (
    <header className="md:hidden sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white">
            <Feather className="h-4 w-4" />
          </span>
          <span className="font-serif text-[15px] font-bold tracking-tight text-stone-900 truncate">
            준선이의 소설 창고
          </span>
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <UserStatusBadge />
          <Link
            href="/study"
            className={cn(
              buttonVariants({ variant: "outline", size: "xs" }),
              "min-h-8 rounded-full bg-white px-3 text-[13px] font-semibold"
            )}
          >
            공부방
          </Link>
        </div>
      </div>

      <nav
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5"
        aria-label="모바일 창작 메뉴"
      >
        <Link
          href="/"
          className="shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-[13px] font-semibold bg-stone-100 text-stone-700 transition-colors"
        >
          아지트
        </Link>
        <Link
          href="/studio"
          className={cn(
            "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
            pathname === "/studio"
              ? "bg-[#1e3a5f] text-white"
              : "bg-stone-100 text-stone-700"
          )}
        >
          창고 홈
        </Link>
        {CATEGORIES.map((cat) => {
          const href = `/${cat.slug}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={cat.slug}
              href={href}
              className={cn(
                "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
                active
                  ? "bg-[#1e3a5f] text-white"
                  : "bg-stone-100 text-stone-700"
              )}
            >
              {cat.emoji} {cat.label}
            </Link>
          );
        })}
        <Link
          href="/manuscript"
          className={cn(
            "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
            pathname === "/manuscript"
              ? "bg-[#1e3a5f] text-white"
              : "bg-stone-100 text-stone-700"
          )}
        >
          📝 원고지 변환
        </Link>
        <Link
          href="/read"
          className={cn(
            "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
            pathname === "/read" || pathname.startsWith("/read/")
              ? "bg-[#1e3a5f] text-white"
              : "bg-stone-100 text-stone-700"
          )}
        >
          독자 서재
        </Link>
        <Link
          href="/members"
          className={cn(
            "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
            pathname === "/members"
              ? "bg-[#1e3a5f] text-white"
              : "bg-stone-100 text-stone-700"
          )}
        >
          친구 승인
        </Link>
      </nav>
    </header>
  );
}
