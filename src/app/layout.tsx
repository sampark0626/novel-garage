import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { GarageMobileHeader, GarageSidebar } from "@/components/GarageNav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Novel Garage – 나의 창작 창고",
  description:
    "소설 연재부터 창작 아이디어, 로케 사진, 메모, 웹툰 연습, 독후감까지 모두 기록하는 나만의 창작 창고",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <div className="min-h-screen flex flex-col md:flex-row">
          <Suspense
            fallback={
              <aside className="hidden md:flex md:w-64 md:shrink-0 border-r border-sidebar-border bg-sidebar/70" />
            }
          >
            <GarageSidebar />
          </Suspense>
          <div className="flex-1 flex flex-col min-w-0">
            <Suspense
              fallback={
                <header className="md:hidden h-24 border-b border-border bg-background/95" />
              }
            >
              <GarageMobileHeader />
            </Suspense>
            <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-5xl w-full mx-auto">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
