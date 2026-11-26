import Link from "next/link";
import { AuthGate } from "@/components/AuthGate";
import { UserStatusBadge } from "@/components/UserStatusBadge";
import { Badge } from "@/components/ui/badge";

export default function ReaderLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-sky-400 to-rose-400" />

      <header className="sticky top-0 z-20 h-14 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="max-w-3xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-2">
          <Link
            href="/read/sample-novel"
            className="flex items-center gap-2 text-sm font-bold tracking-tight text-slate-900 hover:text-indigo-600 transition-colors min-w-0"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-base">
              📖
            </span>
            <span className="truncate">
              Novel Garage
              <span className="hidden sm:inline"> · 독자 서재</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <UserStatusBadge />
            <Badge className="hidden sm:inline-flex rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[11px] font-semibold">
              친구 공유 전용
            </Badge>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-5 pb-24 sm:px-6 sm:py-10 md:pb-10">
        <AuthGate requireRole="reader">{children}</AuthGate>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/60 py-6 pb-20 md:pb-6 text-center text-xs text-slate-500 px-4">
        Novel Garage에서 집필한 장편 연재 공간입니다 · 검색엔진에 노출되지 않습니다.
      </footer>
    </div>
  );
}
