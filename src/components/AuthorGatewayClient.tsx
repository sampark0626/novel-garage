"use client";

import { ArrowRight, BookOpen, Compass, Feather, GraduationCap } from "lucide-react";
import Link from "next/link";
import { UserStatusBadge } from "@/components/UserStatusBadge";
import { buttonVariants } from "@/components/ui/button";
import { SOCIAL_CASE_FILES } from "@/lib/study/social-grade5-data";
import { useSocialProgress } from "@/lib/study/use-social-progress";
import { cn } from "@/lib/utils";

export function AuthorGatewayClient() {
  const { progress, rank } = useSocialProgress();
  const sealedCount = progress.sealedCases.length;
  const totalCases = SOCIAL_CASE_FILES.length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-stone-200 bg-white/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-3 group min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white transition-colors duration-200 group-hover:bg-[#162c49]">
              <Feather className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="font-serif text-[17px] font-bold tracking-tight text-stone-900 truncate">
                준선이의 아지트
              </p>
              <p className="text-[13px] font-medium text-stone-500 hidden sm:block">
                소설 창고 · 공부방
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/read"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-xl bg-white text-stone-700 font-semibold h-9 px-3 transition-colors duration-150"
              )}
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">독자 서재</span>
              <span className="sm:hidden">서재</span>
            </Link>
            <UserStatusBadge />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 flex flex-col justify-center">
        <section className="space-y-2 mb-7 sm:mb-9">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
            어느 방으로 들어갈까요?
          </h1>
          <p className="text-[15px] leading-relaxed text-stone-600 max-w-xl">
            글과 상상이 모이는 소설 창고와 시험 개념을 익히는 공부방 중 오늘의 공간을 골라 보세요
          </p>
        </section>

        <section
          aria-label="작가 모드 공간 선택"
          className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
        >
          <Link
            href="/studio"
            className="group flex flex-col rounded-2xl border border-stone-200 bg-white overflow-hidden transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#1e3a5f]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-stone-200 bg-[#f7f7f5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/novel-warehouse-painted.png"
                alt="수채화로 그린 준선이의 소설 창고"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>

            <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[#1e3a5f]">
                  <Feather className="h-5 w-5 shrink-0" />
                  <h2 className="font-serif text-2xl font-bold tracking-tight text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                    소설 창고
                  </h2>
                </div>
                <p className="text-[15px] leading-relaxed text-stone-600">
                  소설 연재 집필 · 아이디어 메모 · 로케 사진 · 웹툰 연습 · 독후감
                </p>
                <p className="text-[13px] font-medium text-stone-500">
                  작품 표지 제작과 친구 공유 서재 관리
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-sm font-semibold text-[#1e3a5f]">
                <span>소설 창고 열기</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </div>
          </Link>

          <Link
            href="/study"
            className="group flex flex-col rounded-2xl border border-stone-200 bg-white overflow-hidden transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[#1e3a5f]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-stone-200 bg-[#f7f7f5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/study-room-painted.png"
                alt="수채화로 그린 준선이의 공부방"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>

            <div className="flex-1 p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[#1e3a5f]">
                  <GraduationCap className="h-5 w-5 shrink-0" />
                  <h2 className="font-serif text-2xl font-bold tracking-tight text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                    공부방
                  </h2>
                </div>
                <p className="text-[15px] leading-relaxed text-stone-600">
                  사회 · 수학 · 과학 · 국어 시험 대비와 한국사 이상현상 연구원
                </p>
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-stone-500 tabular-nums">
                  <Compass className="h-3.5 w-3.5 text-[#1e3a5f] shrink-0" />
                  <span>
                    사회 봉인 현황 {sealedCount} / {totalCases} · 직위 {rank.title}
                  </span>
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-sm font-semibold text-[#1e3a5f]">
                <span>공부방 열기</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </div>
          </Link>
        </section>
      </main>
    </div>
  );
}
