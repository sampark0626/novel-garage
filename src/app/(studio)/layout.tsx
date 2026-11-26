import { Suspense } from "react";
import { AuthGate } from "@/components/AuthGate";
import { GarageMobileHeader, GarageSidebar } from "@/components/GarageNav";

export default function StudioLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGate requireRole="author">
      <div className="min-h-screen flex flex-col md:flex-row">
        <Suspense
          fallback={
            <aside className="hidden md:flex md:w-68 md:shrink-0 border-r border-sidebar-border bg-sidebar" />
          }
        >
          <GarageSidebar />
        </Suspense>
        <div className="flex-1 flex flex-col min-w-0">
          <Suspense
            fallback={
              <header className="md:hidden h-24 border-b border-border bg-white/90" />
            }
          >
            <GarageMobileHeader />
          </Suspense>
          <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-6xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </AuthGate>
  );
}
