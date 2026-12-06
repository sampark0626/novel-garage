"use client";

import {
  Archive,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  FolderOpen,
  RotateCcw,
  ShieldAlert,
  Stamp,
} from "lucide-react";
import { useState } from "react";
import { CaseMissionView } from "@/components/study/social/CaseMissionView";
import {
  ArchiveDexView,
  MockExamView,
  TimelineRestoreView,
  WrongAnswerQuarantineView,
} from "@/components/study/social/SocialSubModes";
import {
  ALL_ARCHIVE_CARDS,
  SOCIAL_CASE_FILES,
} from "@/lib/study/social-grade5-data";
import {
  type CaseStepProgress,
  useSocialProgress,
} from "@/lib/study/use-social-progress";
import { cn } from "@/lib/utils";

type HqTab = "cases" | "timeline" | "mock" | "archive" | "wrong";

const DEFAULT_CASE_STEP: CaseStepProgress = {
  guidelinesRead: false,
  fieldCleared: false,
  drillCleared: false,
  bestSealScore: 0,
};

export function SocialAnomalyHQ() {
  const { progress, rank, updateProgress, resetProgress } = useSocialProgress();
  const [activeTab, setActiveTab] = useState<HqTab>("cases");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  const selectedCase =
    SOCIAL_CASE_FILES.find((c) => c.id === selectedCaseId) ?? null;

  function handleStepUpdate(
    caseId: string,
    patch: Partial<CaseStepProgress>
  ) {
    updateProgress((prev) => {
      const current = prev.caseSteps[caseId] ?? DEFAULT_CASE_STEP;
      const updated = { ...current, ...patch };
      let addedXp = 0;
      if (patch.guidelinesRead && !current.guidelinesRead) addedXp += 20;
      if (patch.fieldCleared && !current.fieldCleared) addedXp += 40;
      if (patch.drillCleared && !current.drillCleared) addedXp += 40;
      return {
        ...prev,
        xp: prev.xp + addedXp,
        caseSteps: {
          ...prev.caseSteps,
          [caseId]: updated,
        },
      };
    });
  }

  function handleFinishSeal(
    caseId: string,
    score: number,
    total: number,
    missedIds: string[],
    solvedIds: string[]
  ) {
    const passThreshold = Math.ceil(total * 0.8);
    const passed = score >= passThreshold;

    updateProgress((prev) => {
      const current = prev.caseSteps[caseId] ?? DEFAULT_CASE_STEP;
      const alreadySealed = prev.sealedCases.includes(caseId);
      const nextSealed =
        passed && !alreadySealed
          ? [...prev.sealedCases, caseId]
          : prev.sealedCases;

      const wrongSet = new Set(prev.wrongQuestionIds);
      for (const id of solvedIds) wrongSet.delete(id);
      for (const id of missedIds) wrongSet.add(id);

      const addedXp = (passed && !alreadySealed ? 100 : 15) + score * 5;

      return {
        ...prev,
        xp: prev.xp + addedXp,
        sealedCases: nextSealed,
        wrongQuestionIds: Array.from(wrongSet),
        caseSteps: {
          ...prev.caseSteps,
          [caseId]: {
            ...current,
            bestSealScore: Math.max(current.bestSealScore, score),
          },
        },
      };
    });
  }

  function handleTimelineScore(score: number) {
    updateProgress((prev) => ({
      ...prev,
      xp: prev.xp + (score >= 80 ? 50 : 20),
      timelineBestScore: Math.max(prev.timelineBestScore, score),
    }));
  }

  function handleSubmitMock(
    score: number,
    total: number,
    missedIds: string[],
    solvedIds: string[]
  ) {
    updateProgress((prev) => {
      const wrongSet = new Set(prev.wrongQuestionIds);
      for (const id of solvedIds) wrongSet.delete(id);
      for (const id of missedIds) wrongSet.add(id);

      const now = new Date();
      const dateStr = `${now.getMonth() + 1}/${now.getDate()}`;
      return {
        ...prev,
        xp: prev.xp + score * 4,
        wrongQuestionIds: Array.from(wrongSet),
        mockExamHistory: [
          { date: dateStr, score, total },
          ...prev.mockExamHistory,
        ].slice(0, 12),
      };
    });
  }

  function handleToggleArchive(cardId: string) {
    updateProgress((prev) => {
      const exists = prev.checkedArchiveCards.includes(cardId);
      return {
        ...prev,
        checkedArchiveCards: exists
          ? prev.checkedArchiveCards.filter((id) => id !== cardId)
          : [...prev.checkedArchiveCards, cardId],
      };
    });
  }

  function handleClearWrong(questionId: string) {
    updateProgress((prev) => ({
      ...prev,
      xp: prev.xp + 15,
      wrongQuestionIds: prev.wrongQuestionIds.filter((id) => id !== questionId),
    }));
  }

  const tabs: Array<{
    key: HqTab;
    label: string;
    count?: string;
    icon: typeof FolderOpen;
  }> = [
    {
      key: "cases",
      label: "사건 파일",
      count: `${progress.sealedCases.length}/${SOCIAL_CASE_FILES.length}`,
      icon: FolderOpen,
    },
    {
      key: "timeline",
      label: "연표 복원실",
      count: progress.timelineBestScore > 0 ? `${progress.timelineBestScore}점` : undefined,
      icon: CalendarClock,
    },
    {
      key: "mock",
      label: "실전 모의고사",
      icon: ClipboardCheck,
    },
    {
      key: "archive",
      label: "기밀 아카이브",
      count: `${progress.checkedArchiveCards.length}/${ALL_ARCHIVE_CARDS.length}`,
      icon: Archive,
    },
    {
      key: "wrong",
      label: "재격리 오답실",
      count: `${progress.wrongQuestionIds.length}`,
      icon: ShieldAlert,
    },
  ];

  const sealedRatio = Math.round(
    (progress.sealedCases.length / SOCIAL_CASE_FILES.length) * 100
  );

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              한국사 이상현상 연구원 · 조선~대한제국 분소
            </h1>
            <p className="text-[14px] text-stone-600">
              담당 요원: 준선 · 기밀 문서 제5학년 2단원(70~99쪽) 왜곡 현장 정화 작전
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1 tabular-nums">
            <p className="text-[14px] font-bold text-[#1e3a5f]">
              현재 직위: {rank.title}
            </p>
            <p className="text-[13px] font-medium text-stone-500">
              연구 점수 {progress.xp} RP
              {rank.nextTitle && rank.nextMinXp
                ? ` · 다음 승급 '${rank.nextTitle}'까지 ${Math.max(0, rank.nextMinXp - progress.xp)} RP`
                : " · 최고 직위 달성"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="sm:col-span-2 space-y-2">
            <div className="flex items-center justify-between text-[13px] font-semibold tabular-nums">
              <span className="text-stone-700">
                전체 사적 현장 봉인율 ({progress.sealedCases.length} /{" "}
                {SOCIAL_CASE_FILES.length})
              </span>
              <span className="text-[#1e3a5f]">{sealedRatio}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1e3a5f] transition-[width] duration-300"
                style={{ width: `${sealedRatio}%` }}
              />
            </div>
          </div>

          <div className="flex sm:justify-end">
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "연구 점수와 봉인 기록을 모두 처음 상태로 초기화할까요?"
                  )
                ) {
                  resetProgress();
                  setSelectedCaseId(null);
                }
              }}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-stone-500 hover:text-[#9b2c2c] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>기록 초기화</span>
            </button>
          </div>
        </div>
      </section>

      {selectedCase && activeTab === "cases" ? (
        <CaseMissionView
          key={selectedCase.id}
          caseFile={selectedCase}
          stepProgress={
            progress.caseSteps[selectedCase.id] ?? DEFAULT_CASE_STEP
          }
          isSealed={progress.sealedCases.includes(selectedCase.id)}
          onBack={() => setSelectedCaseId(null)}
          onStepUpdate={(patch) => handleStepUpdate(selectedCase.id, patch)}
          onFinishSeal={(score, total, missedIds, solvedIds) =>
            handleFinishSeal(selectedCase.id, score, total, missedIds, solvedIds)
          }
        />
      ) : (
        <>
          <div
            role="tablist"
            aria-label="연구원 작전 구역"
            className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setActiveTab(tab.key);
                    setSelectedCaseId(null);
                  }}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-[14px] font-semibold transition-colors duration-150 tabular-nums",
                    active
                      ? "border-[#1e3a5f] bg-[#1e3a5f] text-white"
                      : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={cn(
                        "text-[13px]",
                        active ? "text-white/85" : "text-stone-500"
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTab === "cases" && (
            <section
              aria-label="7개 사적 이상 현장"
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              {SOCIAL_CASE_FILES.map((c) => {
                const isSealed = progress.sealedCases.includes(c.id);
                const step = progress.caseSteps[c.id] ?? DEFAULT_CASE_STEP;
                const started =
                  step.guidelinesRead || step.fieldCleared || step.drillCleared;
                const completedCount = [
                  step.guidelinesRead,
                  step.fieldCleared,
                  step.drillCleared,
                  isSealed,
                ].filter(Boolean).length;

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCaseId(c.id)}
                    className={cn(
                      "group text-left rounded-2xl border bg-white p-5 sm:p-6 flex flex-col justify-between gap-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5",
                      isSealed
                        ? "border-emerald-300 hover:border-emerald-500"
                        : "border-stone-200 hover:border-[#1e3a5f]"
                    )}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[13px] font-bold tabular-nums">
                        <span className="text-[#9b2c2c]">
                          {c.code} · {c.pageRange}
                        </span>
                        {isSealed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-800">
                            <Stamp className="h-3.5 w-3.5" />
                            <span>봉인 완료</span>
                          </span>
                        ) : started ? (
                          <span className="text-[#1e3a5f]">
                            조사 중 ({completedCount}/4)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-stone-500">
                            <FileWarning className="h-3.5 w-3.5" />
                            <span>미조사 · 위험도 {c.anomalyLevel}</span>
                          </span>
                        )}
                      </div>

                      <h2 className="font-serif text-xl font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                        {c.title}
                      </h2>
                      <p className="text-[13px] font-semibold text-stone-500">
                        {c.siteName}
                      </p>
                      <p className="text-[14px] leading-relaxed text-stone-600">
                        {c.briefing}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-stone-100 flex items-center justify-between text-[13px] font-semibold">
                      <span className="flex items-center gap-1.5 text-stone-500 tabular-nums">
                        {isSealed && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        )}
                        <span>
                          최고 심사 {step.bestSealScore} / {c.questions.length}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#1e3a5f]">
                        <span>{isSealed ? "복습 입장" : "현장 조사"}</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </section>
          )}

          {activeTab === "timeline" && (
            <TimelineRestoreView
              bestScore={progress.timelineBestScore}
              onScoreUpdate={handleTimelineScore}
            />
          )}

          {activeTab === "mock" && (
            <MockExamView
              history={progress.mockExamHistory}
              onSubmitMock={handleSubmitMock}
            />
          )}

          {activeTab === "archive" && (
            <ArchiveDexView
              checkedIds={progress.checkedArchiveCards}
              onToggleCheck={handleToggleArchive}
            />
          )}

          {activeTab === "wrong" && (
            <WrongAnswerQuarantineView
              wrongIds={progress.wrongQuestionIds}
              onClearWrong={handleClearWrong}
            />
          )}
        </>
      )}
    </div>
  );
}
