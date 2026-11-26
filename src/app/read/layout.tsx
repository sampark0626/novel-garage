import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export default function ReaderLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="border-b border-border bg-card/70 backdrop-blur">
        <div className="max-w-3xl mx-auto px-4 py-3.5 sm:px-6 flex items-center justify-between">
          <Link
            href="/read/sample-novel"
            className="flex items-center gap-2 text-sm font-bold tracking-tight text-foreground hover:text-primary transition-colors"
          >
            <span>📖</span>
            <span>Novel Garage · 독자 서재</span>
          </Link>
          <Badge variant="secondary" className="text-[11px]">
            링크 공유 전용
          </Badge>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Novel Garage에서 집필한 장편 연재 공간입니다.
      </footer>
    </div>
  );
}
