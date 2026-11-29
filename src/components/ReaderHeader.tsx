"use client";

import { BookOpen, Feather, Home } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { UserStatusBadge } from "@/components/UserStatusBadge";
import { cn } from "@/lib/utils";

export function ReaderHeader() {
  const pathname = usePathname();
  const { user, isLocalDev } = useAuth();
  const canOpenStudio = isLocalDev || Boolean(user?.roles.includes("author"));
  const isLibrary = pathname === "/read";

  return (
    <header className="sticky top-0 z-20 h-14 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="max-w-3xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
        <Link
          href="/read"
          className="flex items-center gap-2 text-stone-900 hover:text-[#1e3a5f] transition-colors min-w-0"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1e3a5f] text-white">
            <Feather className="h-3.5 w-3.5" />
          </span>
          <span className="font-serif text-[15px] sm:text-[16px] font-bold tracking-tight truncate">
            준선이의 소설 집필실
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            href="/read"
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1.5 text-[13px] font-semibold transition-colors",
              isLibrary
                ? "bg-[#ebf0f5] text-[#1e3a5f]"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">작품 고르기</span>
            <span className="sm:hidden">작품</span>
          </Link>

          {canOpenStudio && (
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1.5 text-[13px] font-semibold text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">집필실 홈</span>
              <span className="sm:hidden">홈</span>
            </Link>
          )}

          <UserStatusBadge />
        </div>
      </div>
    </header>
  );
}
