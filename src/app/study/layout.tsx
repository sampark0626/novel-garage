import { Suspense } from "react";
import { AuthGate } from "@/components/AuthGate";
import { StudyHeader } from "@/components/study/StudyHeader";

export default function StudyLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGate requireRole="author">
      <div className="min-h-screen flex flex-col bg-background">
        <Suspense
          fallback={
            <header className="h-16 border-b border-stone-200 bg-white/95" />
          }
        >
          <StudyHeader />
        </Suspense>
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-7 sm:py-10">
          {children}
        </main>
      </div>
    </AuthGate>
  );
}
