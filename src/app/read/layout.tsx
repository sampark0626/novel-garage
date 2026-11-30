import { Suspense } from "react";
import { AuthGate } from "@/components/AuthGate";
import { ReaderHeader } from "@/components/ReaderHeader";
import { ReaderPledgeGate } from "@/components/ReaderPledgeGate";

export default function ReaderLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Suspense
        fallback={
          <header className="h-14 border-b border-stone-200 bg-white/95" />
        }
      >
        <ReaderHeader />
      </Suspense>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6 pb-24 sm:px-6 sm:py-10 md:pb-10">
        <AuthGate requireRole="reader">
          <ReaderPledgeGate>{children}</ReaderPledgeGate>
        </AuthGate>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6 pb-20 md:pb-6 text-center text-[13px] text-stone-500 px-4">
        © 준선이의 소설 집필실 · 승인된 친구에게만 공개되며 무단 복제·배포·AI 학습을 금합니다.
      </footer>
    </div>
  );
}
