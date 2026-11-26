"use client";

import { PenLine, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserStatusBadge } from "@/components/UserStatusBadge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { CATEGORIES } from "@/lib/categories";
import { cn } from "@/lib/utils";

export function GarageSidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex md:w-68 md:shrink-0 md:flex-col border-r border-sidebar-border bg-sidebar">
      <div className="px-5 py-5 border-b border-sidebar-border space-y-4">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm shadow-indigo-200 transition-transform group-hover:scale-105">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-base font-bold tracking-tight text-sidebar-foreground group-hover:text-primary transition-colors">
                Novel Garage
              </p>
            </div>
            <p className="text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
              Creator Studio
            </p>
          </div>
        </Link>

        <Link
          href="/novel/sample-novel/write"
          className={cn(
            buttonVariants({ size: "default" }),
            "w-full h-10 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold shadow-sm shadow-indigo-200 hover:opacity-95"
          )}
        >
          <PenLine className="h-4 w-4" />
          <span>4화 이어 쓰기</span>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="창작 메뉴">
        <Link
          href="/"
          className={cn(
            "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
            pathname === "/"
              ? "bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200/80"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <span className="flex items-center gap-3">
            <span>🏠</span>
            <span>스튜디오 홈</span>
          </span>
          {pathname === "/" && (
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
          )}
        </Link>

        <div className="pt-4 pb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          창고 서랍
        </div>

        {CATEGORIES.map((cat) => {
          const href = `/${cat.slug}`;
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={cat.slug}
              href={href}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200/80"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <span className="flex items-center gap-3">
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </span>
              {active && (
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
              )}
            </Link>
          );
        })}

        <div className="pt-4 pb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          관리
        </div>

        <Link
          href="/members"
          className={cn(
            "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
            pathname === "/members"
              ? "bg-indigo-50 text-indigo-700 font-semibold ring-1 ring-indigo-200/80"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          )}
        >
          <span className="flex items-center gap-3">
            <span>👥</span>
            <span>친구 승인 관리</span>
          </span>
          {pathname === "/members" && (
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
          )}
        </Link>
      </nav>

      <div className="p-4 pb-14 border-t border-sidebar-border space-y-3">
        <div className="flex items-center justify-between px-1">
          <UserStatusBadge />
        </div>
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/90 to-sky-50/80 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-950">
              🚀 친구 공유 서재
            </span>
            <Badge className="bg-white/90 text-indigo-700 border border-indigo-200 text-[10px]">
              미리보기
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            친구들에게 링크를 보냈을 때 보이는 독자 화면을 바로 확인해 보세요.
          </p>
          <Link
            href="/read/sample-novel"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "w-full rounded-xl bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-semibold"
            )}
          >
            독자 화면 미리보기 →
          </Link>
        </div>
      </div>
    </aside>
  );
}

export function GarageMobileHeader() {
  const pathname = usePathname();

  return (
    <header className="md:hidden sticky top-0 z-20 border-b border-border bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-bold tracking-tight text-foreground truncate">
            Novel Garage
          </span>
        </Link>
        <div className="flex items-center gap-2 shrink-0">
          <UserStatusBadge />
          <Link
            href="/novel/sample-novel/write"
            className={cn(
              buttonVariants({ size: "xs" }),
              "min-h-8 rounded-full bg-indigo-600 text-white px-3 font-semibold"
            )}
          >
            ✍️ 이어 쓰기
          </Link>
        </div>
      </div>

      <nav
        className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5"
        aria-label="모바일 창작 메뉴"
      >
        <Link
          href="/"
          className={cn(
            "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
            pathname === "/"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-600"
          )}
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
              className={cn(
                "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {cat.emoji} {cat.label}
            </Link>
          );
        })}
        <Link
          href="/members"
          className={cn(
            "shrink-0 inline-flex items-center min-h-9 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
            pathname === "/members"
              ? "bg-indigo-600 text-white"
              : "bg-slate-100 text-slate-600"
          )}
        >
          👥 친구 승인
        </Link>
      </nav>
    </header>
  );
}
