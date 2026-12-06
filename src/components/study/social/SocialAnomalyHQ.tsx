"use client";

import {
  Archive,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  FolderOpen,
  Lock,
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
  ALL_FIXED_ITEMS,
  ALL_QUESTIONS,
  SOCIAL_CASE_FILES,
} from "@/lib/study/social-grade5-data";
import type {
  CaseQuestion,
  PlayerExpeditionLog,
  PlayerExpeditionLogEntry,
} from "@/lib/study/social-types";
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

  function handleReadGuidelines(caseId: string) {
    updateProgress((prev) => {
      const current = prev.caseSteps[caseId] ?? DEFAULT_CASE_STEP;
      if (current.guidelinesRead) return prev;
      return {
        ...prev,
        xp: prev.xp + 20,
        caseSteps: {
          ...prev.caseSteps,
          [caseId]: { ...current, guidelinesRead: true },
        },
      };
    });
  }

  function handleDrillComplete(caseId: string) {
    updateProgress((prev) => {
      const current = prev.caseSteps[caseId] ?? DEFAULT_CASE_STEP;
      const bonus = current.drillCleared ? 10 : 40;
      return {
        ...prev,
        xp: prev.xp + bonus,
        caseSteps: {
          ...prev.caseSteps,
          [caseId]: { ...current, drillCleared: true },
        },
      };
    });
  }

  function handleUnlockFixedItem(itemId: string) {
    updateProgress((prev) => {
      if (prev.collectedItemIds.includes(itemId)) return prev;
      return {
        ...prev,
        xp: prev.xp + 25,
        collectedItemIds: [...prev.collectedItemIds, itemId],
      };
    });
  }

  function handleAnswerQuestion(question: CaseQuestion, isCorrect: boolean) {
    updateProgress((prev) => {
      const seenSet = new Set(prev.seenQuestionIds);
      seenSet.add(question.id);

      const masteredSet = new Set(prev.masteredQuestionIds);
      const wrongSet = new Set(prev.wrongQuestionIds);
      let addedXp = 0;

      if (isCorrect) {
        wrongSet.delete(question.id);
        addedXp = masteredSet.has(question.id) ? 5 : 15;
        masteredSet.add(question.id);
      } else {
        wrongSet.add(question.id);
      }

      return {
        ...prev,
        xp: prev.xp + addedXp,
        seenQuestionIds: Array.from(seenSet),
        masteredQuestionIds: Array.from(masteredSet),
        wrongQuestionIds: Array.from(wrongSet),
      };
    });
  }

  function handleCompleteExpedition(
    caseId: string,
    score: number,
    total: number,
    rescuedCount: number,
    runEntries: PlayerExpeditionLogEntry[]
  ) {
    const passThreshold = Math.ceil(total * 0.8);
    const passed = score >= passThreshold;
    const targetCase = SOCIAL_CASE_FILES.find((c) => c.id === caseId);

    updateProgress((prev) => {
      const current = prev.caseSteps[caseId] ?? DEFAULT_CASE_STEP;
      const alreadySealed = prev.sealedCases.includes(caseId);
      const nextSealed =
        passed && !alreadySealed
          ? [...prev.sealedCases, caseId]
          : prev.sealedCases;

      const prevCount = prev.caseRunCounts[caseId] ?? 0;
      const nextRunNumber = prevCount + 1;
      const addedXp = (passed && !alreadySealed ? 80 : 25) + rescuedCount * 10;

      const newLog: PlayerExpeditionLog | null = targetCase
        ? {
            id: `${caseId}-run-${nextRunNumber}-${Date.now()}`,
            caseId: targetCase.id,
            caseCode: targetCase.code,
            siteName: targetCase.siteName,
            caseTitle: targetCase.title,
            runNumber: nextRunNumber,
            dateLabel: new Date().toLocaleDateString("ko-KR"),
            score,
            total,
            rescuedCount,
            sealed: passed,
            entryProtocol: targetCase.seniorLog.entryProtocol,
            exitProtocol: targetCase.seniorLog.exitProtocol,
            entries: runEntries,
          }
        : null;

      return {
        ...prev,
        xp: prev.xp + addedXp,
        sealedCases: nextSealed,
        rescuedPeopleTotal: prev.rescuedPeopleTotal + rescuedCount,
        caseRunCounts: {
          ...prev.caseRunCounts,
          [caseId]: nextRunNumber,
        },
        caseSteps: {
          ...prev.caseSteps,
          [caseId]: {
            ...current,
            fieldCleared: true,
            bestSealScore: Math.max(current.bestSealScore, score),
          },
        },
        expeditionLogs: newLog
          ? [newLog, ...prev.expeditionLogs].slice(0, 25)
          : prev.expeditionLogs,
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
      const masteredSet = new Set(prev.masteredQuestionIds);
      const seenSet = new Set([...prev.seenQuestionIds, ...solvedIds, ...missedIds]);
      for (const id of solvedIds) {
        wrongSet.delete(id);
        masteredSet.add(id);
      }
      for (const id of missedIds) wrongSet.add(id);

      const now = new Date();
      const dateStr = `${now.getMonth() + 1}/${now.getDate()}`;
      return {
        ...prev,
        xp: prev.xp + score * 4,
        seenQuestionIds: Array.from(seenSet),
        masteredQuestionIds: Array.from(masteredSet),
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

  function handleBonusRp(amount: number) {
    updateProgress((prev) => ({
      ...prev,
      xp: prev.xp + amount,
    }));
  }

  function handleClearWrong(questionId: string) {
    updateProgress((prev) => ({
      ...prev,
      xp: prev.xp + 15,
      masteredQuestionIds: Array.from(
        new Set([...prev.masteredQuestionIds, questionId])
      ),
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
      label: "유적지 출동",
      count: `${progress.sealedCases.length}/${SOCIAL_CASE_FILES.length}`,
      icon: FolderOpen,
    },
    {
      key: "timeline",
      label: "연표 복원실",
      count:
        progress.timelineBestScore > 0
          ? `${progress.timelineBestScore}점`
          : undefined,
      icon: CalendarClock,
    },
    {
      key: "mock",
      label: "실전 모의고사",
      icon: ClipboardCheck,
    },
    {
      key: "archive",
      label: "장비함 · 도감",
      count: `${progress.collectedItemIds.length}/${ALL_FIXED_ITEMS.length}`,
      icon: Archive,
    },
    {
      key: "wrong",
      label: "재격리 오답실",
      count: `${progress.wrongQuestionIds.length}`,
      icon: ShieldAlert,
    },
  ];

  const masteredPercent = Math.round(
    (progress.masteredQuestionIds.length / ALL_QUESTIONS.length) * 100
  );

  const allCasesSealed =
    progress.sealedCases.length === SOCIAL_CASE_FILES.length;

  const firstUnsealedCase =
    SOCIAL_CASE_FILES.find((c) => !progress.sealedCases.includes(c.id)) ?? null;

  const nextUnsealedAfterSelected = selectedCase
    ? SOCIAL_CASE_FILES.find(
        (c) =>
          c.id !== selectedCase.id && !progress.sealedCases.includes(c.id)
      ) ?? null
    : firstUnsealedCase;

  function openCase(caseId: string) {
    setActiveTab("cases");
    setSelectedCaseId(caseId);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div className="space-y-7">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-5">
          <div className="space-y-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              한국사 이상현상 연구원 · 조선~대한제국 분소
            </h1>
            <p className="text-[14px] text-stone-600">
              담당 요원: 준선 · 유적지 진입 관문 · 발원지 개체 조우 · 실종자 구조 출동 본부 (70~113쪽)
            </p>
          </div>

          <div className="text-left sm:text-right space-y-1 tabular-nums">
            <p className="text-[14px] font-bold text-[#1e3a5f]">
              현재 직위: {rank.title}
            </p>
            <p className="text-[13px] font-medium text-stone-500">
              연구 점수 {progress.xp} RP
              {rank.nextTitle && rank.nextMinXp
                ? ` · 다음 '${rank.nextTitle}'까지 ${Math.max(0, rank.nextMinXp - progress.xp)} RP`
                : " · 최고 직위 달성"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-[13px] tabular-nums">
          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-3">
            <p className="text-stone-500">봉인된 유적지</p>
            <p className="text-[17px] font-bold text-stone-900 mt-0.5">
              {progress.sealedCases.length} / {SOCIAL_CASE_FILES.length}곳
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-3">
            <p className="text-stone-500">고정 개념 아이템</p>
            <p className="text-[17px] font-bold text-[#1e3a5f] mt-0.5">
              {progress.collectedItemIds.length} / {ALL_FIXED_ITEMS.length}종
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-3">
            <p className="text-stone-500">구조한 실종자</p>
            <p className="text-[17px] font-bold text-emerald-800 mt-0.5">
              {progress.rescuedPeopleTotal}명
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-3">
            <p className="text-stone-500">다회차 개념 해독률</p>
            <p className="text-[17px] font-bold text-[#9b2c2c] mt-0.5">
              {progress.masteredQuestionIds.length} / {ALL_QUESTIONS.length}문항 ({masteredPercent}%)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-stone-600">
            유적지를 다시 출동할 때마다 퀴즈 문제와 실종자가 새롭게 바뀌며 핵심 개념 아이템 {ALL_FIXED_ITEMS.length}종을 모을 수 있습니다
          </p>
          <div className="flex items-center gap-3">
            {firstUnsealedCase && !selectedCase && (
              <button
                type="button"
                onClick={() => openCase(firstUnsealedCase.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3a5f] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#162c49] transition-colors"
              >
                <span>다음 출동 추천: {firstUnsealedCase.code}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "연구 점수, 아이템, 다회차 해독 기록을 모두 초기화할까요?"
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

      {allCasesSealed && !selectedCase && (
        <section
          aria-label="전체 유적지 봉인 명예 수료증"
          className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/70 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald-900">
              <Stamp className="h-4 w-4" />
              <span>한국사 이상현상 연구원 · 조선~항일의병 분소 명예 수료증</span>
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              {SOCIAL_CASE_FILES.length}개 사적 유적지 전원 봉인 및 {progress.collectedItemIds.length}종 핵심 개념 장비 수집 완료
            </h2>
            <p className="text-[14px] text-stone-700 tabular-nums">
              지금까지 {progress.rescuedPeopleTotal}명의 실종자를 구조했고, 전체 {ALL_QUESTIONS.length}문항 중 {progress.masteredQuestionIds.length}문항을 해독했습니다. 남은 미해독 개념에 재출동하거나 연표·실전 모의고사로 100점을 다져 보세요
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("timeline")}
              className="rounded-xl border border-emerald-400 bg-white px-4 py-2 text-[13px] font-semibold text-emerald-900 hover:bg-emerald-100/60 transition-colors"
            >
              연표 복원실 도전
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("mock")}
              className="rounded-xl bg-[#1e3a5f] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#162c49] transition-colors"
            >
              실전 모의고사 20문항
            </button>
          </div>
        </section>
      )}

      {selectedCase && activeTab === "cases" ? (
        <CaseMissionView
          key={selectedCase.id}
          caseFile={selectedCase}
          progress={progress}
          stepProgress={
            progress.caseSteps[selectedCase.id] ?? DEFAULT_CASE_STEP
          }
          nextUnsealedCase={
            nextUnsealedAfterSelected
              ? {
                  id: nextUnsealedAfterSelected.id,
                  code: nextUnsealedAfterSelected.code,
                  title: nextUnsealedAfterSelected.title,
                  siteName: nextUnsealedAfterSelected.siteName,
                }
              : null
          }
          onBack={() => setSelectedCaseId(null)}
          onSelectCase={openCase}
          onReadGuidelines={() => handleReadGuidelines(selectedCase.id)}
          onBonusRp={handleBonusRp}
          onDrillComplete={() => handleDrillComplete(selectedCase.id)}
          onUnlockFixedItem={handleUnlockFixedItem}
          onAnswerQuestion={handleAnswerQuestion}
          onCompleteExpedition={(score, total, rescuedCount, runEntries) =>
            handleCompleteExpedition(
              selectedCase.id,
              score,
              total,
              rescuedCount,
              runEntries
            )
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
              aria-label={`${SOCIAL_CASE_FILES.length}개 사적 이상 유적지`}
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              {SOCIAL_CASE_FILES.map((c) => {
                const isSealed = progress.sealedCases.includes(c.id);
                const runCount = progress.caseRunCounts[c.id] ?? 0;
                const masteredInCase = c.questions.filter((q) =>
                  progress.masteredQuestionIds.includes(q.id)
                ).length;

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
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[13px] font-bold tabular-nums">
                        <span className="text-[#9b2c2c]">
                          {c.code} · {c.pageRange}
                        </span>
                        {isSealed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-800">
                            <Stamp className="h-3.5 w-3.5" />
                            <span>봉인 완료 ({runCount}회 출동)</span>
                          </span>
                        ) : runCount > 0 ? (
                          <span className="text-[#1e3a5f]">
                            {runCount}회 출동 완료
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-stone-500">
                            <FileWarning className="h-3.5 w-3.5" />
                            <span>미출동 · 위험도 {c.anomalyLevel}</span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h2 className="font-serif text-xl font-bold text-stone-900 group-hover:text-[#1e3a5f] transition-colors">
                          {c.title}
                        </h2>
                        <p className="text-[13px] font-semibold text-stone-500 mt-0.5">
                          {c.siteName}
                        </p>
                      </div>

                      <p className="text-[14px] leading-relaxed text-stone-600">
                        {c.briefing}
                      </p>

                      <ul className="space-y-1 border-t border-stone-100 pt-3">
                        {c.fixedItems.map((item) => {
                          const owned = progress.collectedItemIds.includes(
                            item.id
                          );
                          return (
                            <li
                              key={item.id}
                              className="flex items-center gap-2 text-[13px]"
                            >
                              {owned ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                              ) : (
                                <Lock className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                              )}
                              <span
                                className={cn(
                                  "truncate",
                                  owned
                                    ? "font-semibold text-stone-800"
                                    : "text-stone-500"
                                )}
                              >
                                {item.name}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="pt-3.5 border-t border-stone-100 flex items-center justify-between text-[13px] font-semibold">
                      <span className="text-stone-600 tabular-nums">
                        개념 해독 {masteredInCase} / {c.questions.length}문항
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#1e3a5f]">
                        <span>
                          {runCount > 0 ? "새 퀴즈로 재출동" : "유적지 출동"}
                        </span>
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
              collectedItemIds={progress.collectedItemIds}
              checkedIds={progress.checkedArchiveCards}
              expeditionLogs={progress.expeditionLogs}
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
