"use client";

import {
  ArrowRight,
  BookOpenText,
  Calculator,
  Compass,
  FlaskConical,
  ScrollText,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { SOCIAL_CASE_FILES } from "@/lib/study/social-grade5-data";
import { useSocialProgress } from "@/lib/study/use-social-progress";
import { cn } from "@/lib/utils";

interface UpcomingSubject {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  icon: typeof Calculator;
}

const UPCOMING_SUBJECTS: UpcomingSubject[] = [
  {
    id: "math",
    name: "수학",
    subtitle: "연산·도형 탐험대 (개설 예정)",
    description:
      "시험 범위 단원 자료를 올리면 분수·소수·도형 계산 미션을 바로 추가할 수 있습니다",
    icon: Calculator,
  },
  {
    id: "science",
    name: "과학",
    subtitle: "자연 탐구 실험실 (개설 예정)",
    description:
      "실험 원리와 관찰 기록을 가설 검증 퀴즈로 학습할 수 있도록 비워 둔 공간입니다",
    icon: FlaskConical,
  },
  {
    id: "korean",
    name: "국어",
    subtitle: "어휘·독해 서고 (개설 예정)",
    description:
      "지문 읽기와 문장 쓰기, 헷갈리는 맞춤법·속담 훈련실로 확장될 과목입니다",
    icon: BookOpenText,
  },
];

export function StudyHubClient() {
  const { progress, rank } = useSocialProgress();
  const sealedCount = progress.sealedCases.length;
  const totalCases = SOCIAL_CASE_FILES.length;
  const wrongCount = progress.wrongQuestionIds.length;

  return (
    <div className="space-y-9">
      <section className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-7 items-center border-b border-stone-200 pb-8">
        <div className="space-y-3">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-stone-900">
            과목별 시험 공부방
          </h1>
          <p className="text-[15px] leading-relaxed text-stone-600 max-w-xl">
            이번 시험 범위인 초5 사회를 먼저 열었습니다. 수학과 과학, 국어도 시험 자료가 모이면 같은 공부방 안에서 바로 이어집니다
          </p>
        </div>

        <figure className="rounded-2xl border border-stone-200 bg-white p-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/study-room-painted.jpg"
            alt="수채화로 그린 준선이의 공부방 책상"
            className="w-full aspect-[4/3] object-cover rounded-xl"
          />
        </figure>
      </section>

      <section aria-label="공부방 4과목" className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border-2 border-[#1e3a5f] bg-white p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1e3a5f] text-white">
                  <ScrollText className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-stone-900">
                    사회
                  </h2>
                  <p className="text-[13px] font-semibold text-[#9b2c2c]">
                    한국사 이상현상 연구원 : 조선~대한제국 분소
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[13px] font-semibold text-[#1e3a5f] tabular-nums">
                {sealedCount} / {totalCases} 봉인
              </span>
            </div>

            <p className="text-[15px] leading-relaxed text-stone-600">
              교과서 70~99쪽(유교 질서·세종 과학·양난·영정조 실학·서민 문화·강화도 조약·동학·대한 제국)을 탐사 지침서와 현장 롤플레잉, 격리 미니게임, 봉인 시험으로 완전히 익힙니다
            </p>

            <div className="border-t border-stone-100 pt-3.5 grid grid-cols-3 gap-3 text-[13px] tabular-nums">
              <div>
                <p className="text-stone-500">현재 직위</p>
                <p className="font-semibold text-stone-900 mt-0.5 truncate">
                  {rank.title}
                </p>
              </div>
              <div>
                <p className="text-stone-500">연구 점수</p>
                <p className="font-semibold text-[#1e3a5f] mt-0.5">
                  {progress.xp} RP
                </p>
              </div>
              <div>
                <p className="text-stone-500">재격리 오답</p>
                <p className="font-semibold text-[#9b2c2c] mt-0.5">
                  {wrongCount}문항
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/study/social"
            className={cn(
              buttonVariants({ size: "lg" }),
              "w-full h-11 rounded-xl bg-[#1e3a5f] text-white font-semibold hover:bg-[#162c49] justify-between px-5 transition-colors duration-200"
            )}
          >
            <span className="flex items-center gap-2">
              <Compass className="h-4 w-4" />
              <span>한국사 이상현상 연구원 입장</span>
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {UPCOMING_SUBJECTS.map((subject) => {
            const Icon = subject.icon;
            return (
              <div
                key={subject.id}
                className="rounded-2xl border border-stone-200 bg-white/80 p-5 flex items-start gap-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-serif text-xl font-bold text-stone-800">
                      {subject.name}
                    </h2>
                    <span className="text-[13px] font-medium text-stone-500 shrink-0">
                      준비 중
                    </span>
                  </div>
                  <p className="text-[13px] font-semibold text-stone-600">
                    {subject.subtitle}
                  </p>
                  <p className="text-[14px] leading-relaxed text-stone-500">
                    {subject.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
