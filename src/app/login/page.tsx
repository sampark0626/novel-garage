"use client";

import { BookOpen, Home } from "lucide-react";
import Link from "next/link";
import { AuthGate } from "@/components/AuthGate";
import { useAuth } from "@/components/AuthProvider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const { user, isLocalDev } = useAuth();
  const canOpenStudio = isLocalDev || Boolean(user?.roles.includes("author"));

  return (
    <div className="min-h-screen bg-background">
      <AuthGate requireRole="reader">
        <div className="min-h-[85vh] max-w-4xl mx-auto px-4 sm:px-6 py-12 flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-12 items-center">
            <figure className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/writing-room-sketch.png"
                alt="준선이의 소설 집필실 스케치"
                className="w-full aspect-[4/3] object-contain"
              />
              <figcaption className="mt-4 border-t border-stone-100 pt-3 font-serif text-[13px] text-stone-600 text-center">
                준선이의 소설 집필실 · 오늘도 새로운 장면을 씁니다
              </figcaption>
            </figure>

            <div className="space-y-6">
              <div className="space-y-2.5">
                <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
                  입장 준비가 끝났습니다
                </h1>
                <p className="text-[15px] leading-relaxed text-stone-600">
                  {user?.approvedName ?? user?.email ?? "로컬 미리보기"} 계정으로 확인되었습니다. 원하는 공간으로 바로 들어가 보세요.
                </p>
              </div>

              <div className="space-y-2.5">
                <Link
                  href="/read"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "w-full h-11 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49]"
                  )}
                >
                  <BookOpen className="h-4 w-4" />
                  <span>독자 서재로 들어가기</span>
                </Link>
                {canOpenStudio && (
                  <Link
                    href="/"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "w-full h-11 rounded-xl bg-white font-semibold"
                    )}
                  >
                    <Home className="h-4 w-4" />
                    <span>소설 창고 · 공부방 홈으로</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </AuthGate>
    </div>
  );
}
