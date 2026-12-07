"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  DoorOpen,
  FileSearch,
  FileText,
  Gamepad2,
  LayoutList,
  Lock,
  LogOut,
  Maximize2,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stamp,
  UserCheck,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { CaseDrillRunner } from "@/components/study/social/CaseDrills";
import { ExpeditionField2D } from "@/components/study/social/ExpeditionField2D";
import { ExpeditionField3D } from "@/components/study/social/ExpeditionField3D";
import { RpgDialogueBox } from "@/components/study/social/RpgDialogueBox";
import { SeniorMarginNotes } from "@/components/study/social/SeniorMarginNotes";
import {
  QuizTextbookHint,
  TextbookStudyDrawer,
} from "@/components/study/social/TextbookStudyDrawer";
import { Button } from "@/components/ui/button";
import { SOCIAL_CASE_FILES } from "@/lib/study/social-grade5-data";
import {
  getJunseonSpeaker,
  getSeniorSpeaker,
} from "@/lib/study/social-portraits";
import {
  selectExpeditionQuizzes,
  type ExpeditionRunBundle,
} from "@/lib/study/social-rotation";
import type {
  CaseQuestion,
  PlayerExpeditionLogEntry,
  SocialCaseFile,
} from "@/lib/study/social-types";
import type {
  CaseStepProgress,
  SocialStudyProgress,
} from "@/lib/study/use-social-progress";
import { cn } from "@/lib/utils";

type ExpeditionStage = "briefing" | "entry" | "entity" | "rescue" | "complete";

interface NextCaseSummary {
  id: string;
  code: string;
  title: string;
  siteName: string;
}

interface CaseMissionViewProps {
  caseFile: SocialCaseFile;
  progress: SocialStudyProgress;
  stepProgress: CaseStepProgress;
  nextUnsealedCase: NextCaseSummary | null;
  onBack: () => void;
  onSelectCase: (caseId: string) => void;
  onReadGuidelines: () => void;
  onBonusRp?: (amount: number) => void;
  onDrillComplete: () => void;
  onUnlockFixedItem: (itemId: string) => void;
  onAnswerQuestion: (question: CaseQuestion, isCorrect: boolean) => void;
  onCompleteExpedition: (
    score: number,
    total: number,
    rescuedCount: number,
    runEntries: PlayerExpeditionLogEntry[]
  ) => void;
}

function QuizStageCard({
  caseFile,
  question,
  indexLabel,
  pickedOption,
  onSelectOption,
  rescueMode,
}: {
  caseFile: SocialCaseFile;
  question: CaseQuestion;
  indexLabel: string;
  pickedOption: number | undefined;
  onSelectOption: (optionIndex: number) => void;
  rescueMode?: boolean;
}) {
  const answered = pickedOption !== undefined;
  const isCorrect = answered && pickedOption === question.correctIndex;

  return (
    <article
      className={cn(
        "rounded-2xl border p-5 sm:p-6 space-y-3.5 transition-colors duration-150",
        answered
          ? isCorrect
            ? "border-emerald-300 bg-emerald-50/40"
            : "border-[#9b2c2c]/40 bg-[#fdf3f3]/50"
          : "border-stone-200 bg-white"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="space-y-0.5">
          <p className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
            {indexLabel}
            {rescueMode && question.trappedPerson
              ? ` · 실종자: ${question.trappedPerson}`
              : ""}
          </p>
          <h4 className="font-serif text-[18px] font-bold text-[#1e3a5f]">
            핵심 개념 · {question.conceptTitle}
          </h4>
        </div>
        {answered && (
          <span
            className={cn(
              "inline-flex items-center gap-1 text-[13px] font-bold",
              isCorrect ? "text-emerald-800" : "text-[#9b2c2c]"
            )}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{rescueMode ? "구조 성공" : "돌파 성공"}</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4" />
                <span>{rescueMode ? "왜곡 재확인" : "오답 기록됨"}</span>
              </>
            )}
          </span>
        )}
      </div>

      {question.sceneLead && (
        <p className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-3 text-[14px] leading-relaxed text-stone-700">
          {question.sceneLead}
        </p>
      )}

      <p className="text-[15px] font-bold text-stone-900 leading-snug">
        {question.prompt}
      </p>

      {question.sourceQuote && (
        <blockquote className="rounded-xl border-l-4 border-[#1e3a5f] bg-[#f7f7f5] px-4 py-3 text-[14px] leading-relaxed text-stone-700 font-serif">
          {question.sourceQuote}
        </blockquote>
      )}

      {!answered && (
        <QuizTextbookHint caseFile={caseFile} question={question} />
      )}

      <div className="space-y-2 pt-1">
        {question.options.map((opt, optIdx) => {
          const isPicked = pickedOption === optIdx;
          const showCorrect = answered && optIdx === question.correctIndex;
          const showWrong = answered && isPicked && !isCorrect;
          return (
            <button
              key={opt}
              type="button"
              disabled={answered}
              onClick={() => onSelectOption(optIdx)}
              className={cn(
                "w-full text-left rounded-xl border px-4 py-3 text-[14px] leading-relaxed transition-colors duration-150",
                showCorrect
                  ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-950"
                  : showWrong
                    ? "border-[#9b2c2c] bg-[#fdf3f3] text-[#9b2c2c] font-medium"
                    : "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f] hover:bg-[#f5f8fb]"
              )}
            >
              <span className="tabular-nums font-bold mr-2">{optIdx + 1}.</span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3.5 space-y-1.5 text-[14px]",
            isCorrect
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-[#9b2c2c]/30 bg-[#fdf3f3] text-[#9b2c2c]"
          )}
        >
          <p className="font-bold flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>이번 문제의 가르침: {question.teachingPoint}</span>
          </p>
          <p className="text-[13px] leading-relaxed opacity-95">
            {question.explanation}
          </p>
        </div>
      )}
    </article>
  );
}

export function CaseMissionView({
  caseFile,
  progress,
  stepProgress,
  nextUnsealedCase,
  onBack,
  onSelectCase,
  onReadGuidelines,
  onBonusRp,
  onDrillComplete,
  onUnlockFixedItem,
  onAnswerQuestion,
  onCompleteExpedition,
}: CaseMissionViewProps) {
  const completedRuns = progress.caseRunCounts[caseFile.id] ?? 0;
  const [runNumber, setRunNumber] = useState(() => completedRuns + 1);
  const [runSeed, setRunSeed] = useState(() => completedRuns * 101 + 17);
  const [bundle, setBundle] = useState<ExpeditionRunBundle>(() =>
    selectExpeditionQuizzes(
      caseFile.questions,
      progress,
      completedRuns * 101 + 17
    )
  );

  const [playMode, setPlayMode] = useState<"field3d" | "field2d" | "cards">(
    "field3d"
  );
  const [combo, setCombo] = useState(0);
  const [stage, setStage] = useState<ExpeditionStage>("briefing");
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [showTextbookDrawer, setShowTextbookDrawer] = useState(false);
  const [inspectedClueIds, setInspectedClueIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [entryRitualDone, setEntryRitualDone] = useState(false);
  const [entityItemActivated, setEntityItemActivated] = useState(false);
  const [exitRitualDone, setExitRitualDone] = useState(false);
  const [exitAttemptWarning, setExitAttemptWarning] = useState(false);
  const [replayDrillOpen, setReplayDrillOpen] = useState(
    () => !stepProgress.drillCleared
  );

  const [entryItem, entityItem, rescueItem] = caseFile.fixedItems;
  const { seniorLog } = caseFile;

  const caseMasteredCount = caseFile.questions.filter((q) =>
    progress.masteredQuestionIds.includes(q.id)
  ).length;
  const isSealed = progress.sealedCases.includes(caseFile.id);
  const answeredCount = Object.keys(answers).length;

  function scrollTopSmooth() {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleOptionSelect(q: CaseQuestion, optionIdx: number) {
    if (answers[q.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [q.id]: optionIdx }));
    const isCorrect = optionIdx === q.correctIndex;
    setCombo((prev) => (isCorrect ? prev + 1 : 0));
    onAnswerQuestion(q, isCorrect);
  }

  const entryQuizzesDone = bundle.entry.every(
    (q) => answers[q.id] !== undefined
  );
  const entryDone = entryQuizzesDone && entryRitualDone;
  const entityQuizzesDone = bundle.entity.every(
    (q) => answers[q.id] !== undefined
  );
  const drillDone = stepProgress.drillCleared;
  const entityReadyToAdvance = entityQuizzesDone && drillDone;
  const rescueQuizzesDone = bundle.rescue.every(
    (q) => answers[q.id] !== undefined
  );
  const rescueDone = rescueQuizzesDone && exitRitualDone;

  const exitChoices =
    runSeed % 2 === 0
      ? [
          { text: seniorLog.exitProtocol, isTrueExit: true },
          { text: seniorLog.exitTrapOption, isTrueExit: false },
        ]
      : [
          { text: seniorLog.exitTrapOption, isTrueExit: false },
          { text: seniorLog.exitProtocol, isTrueExit: true },
        ];

  const runScore = bundle.allSix.reduce(
    (sum, q) => (answers[q.id] === q.correctIndex ? sum + 1 : sum),
    0
  );
  const rescuedThisRun = bundle.rescue.reduce(
    (sum, q) => (answers[q.id] === q.correctIndex ? sum + 1 : sum),
    0
  );

  function requestBrowserFullscreen() {
    if (typeof document === "undefined") return;
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      }
    } catch {
      // Browsers without Fullscreen API support still use fixed full-viewport mode
    }
  }

  function exitBrowserFullscreen() {
    if (typeof document === "undefined") return;
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen exit errors
    }
  }

  function handleLaunchImmersive3D() {
    if (!stepProgress.guidelinesRead) onReadGuidelines();
    setPlayMode("field3d");
    setStage("entry");
    requestBrowserFullscreen();
  }

  function handleProceedToEntry() {
    if (!stepProgress.guidelinesRead) onReadGuidelines();
    setStage("entry");
    if (playMode === "field3d") {
      requestBrowserFullscreen();
    } else {
      scrollTopSmooth();
    }
  }

  function handleProceedToEntity() {
    onUnlockFixedItem(entryItem.id);
    if (!stepProgress.guidelinesRead) onReadGuidelines();
    setStage("entity");
    scrollTopSmooth();
  }

  function handleProceedToRescue() {
    onUnlockFixedItem(entityItem.id);
    setStage("rescue");
    scrollTopSmooth();
  }

  function handleFinishRun() {
    exitBrowserFullscreen();
    onUnlockFixedItem(rescueItem.id);
    const runEntries: PlayerExpeditionLogEntry[] = bundle.allSix.map((q) => ({
      phase: q.phase,
      conceptTitle: q.conceptTitle,
      teachingPoint: q.teachingPoint,
      isCorrect: answers[q.id] === q.correctIndex,
    }));
    onCompleteExpedition(
      runScore,
      bundle.allSix.length,
      rescuedThisRun,
      runEntries
    );
    setStage("complete");
    scrollTopSmooth();
  }

  function handleReplayWithFreshQuizzes() {
    const nextSeed = runSeed + 37;
    setRunNumber((n) => n + 1);
    setRunSeed(nextSeed);
    setBundle(selectExpeditionQuizzes(caseFile.questions, progress, nextSeed));
    setAnswers({});
    setCombo(0);
    setEntryRitualDone(false);
    setEntityItemActivated(false);
    setExitRitualDone(false);
    setExitAttemptWarning(false);
    setReplayDrillOpen(false);
    setStage("briefing");
    scrollTopSmooth();
  }

  const stageTabs: Array<{
    key: ExpeditionStage;
    label: string;
    unlocked: boolean;
  }> = [
    { key: "briefing", label: "0. 선배 탐사일지", unlocked: true },
    { key: "entry", label: "1. 구역 진입", unlocked: true },
    {
      key: "entity",
      label: "2. 발원지 · 개체",
      unlocked:
        stage === "entity" ||
        stage === "rescue" ||
        stage === "complete" ||
        entryDone,
    },
    {
      key: "rescue",
      label: "3. 구조 & 탈출",
      unlocked:
        stage === "rescue" || stage === "complete" || entityReadyToAdvance,
    },
    {
      key: "complete",
      label: "4. 내 탐사일지",
      unlocked: stage === "complete",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-stone-600 hover:text-[#1e3a5f] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>연구원 본부로 복귀</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-bold tabular-nums">
              <span className="text-[#9b2c2c]">
                {caseFile.code} · {caseFile.pageRange}
              </span>
              <span className="text-[#1e3a5f]">제 {runNumber}차 탐사 출동</span>
              {isSealed && (
                <span className="inline-flex items-center gap-1 text-emerald-800">
                  <Stamp className="h-3.5 w-3.5" />
                  <span>{caseFile.sealName}</span>
                </span>
              )}
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900">
              {caseFile.title}
            </h2>
            <p className="text-[14px] text-stone-600">
              {caseFile.siteName} · 이상 개체: {caseFile.entityName}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2 tabular-nums">
            <p className="text-[14px] font-bold text-[#1e3a5f]">
              유적지 개념 해독 {caseMasteredCount} / {caseFile.questions.length}문항
            </p>
            <p className="text-[13px] font-semibold text-stone-600">
              이번 출동: {answeredCount} / {bundle.allSix.length}문항 · 정답{" "}
              {runScore} (봉인 기준 5문항 이상)
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="진행 방식 전환"
                className="inline-flex flex-wrap rounded-xl border border-stone-200 bg-[#f7f7f5] p-0.5 gap-0.5"
              >
                <button
                  type="button"
                  onClick={() => setPlayMode("field3d")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-semibold transition-colors",
                    playMode === "field3d"
                      ? "bg-[#1e3a5f] text-white"
                      : "text-stone-700 hover:text-stone-900"
                  )}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>3D 탐험</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlayMode("field2d")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-semibold transition-colors",
                    playMode === "field2d"
                      ? "bg-[#1e3a5f] text-white"
                      : "text-stone-700 hover:text-stone-900"
                  )}
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>2D 맵</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlayMode("cards")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px] font-semibold transition-colors",
                    playMode === "cards"
                      ? "bg-[#1e3a5f] text-white"
                      : "text-stone-700 hover:text-stone-900"
                  )}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                  <span>카드 학습</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!stepProgress.guidelinesRead) onReadGuidelines();
                  setShowTextbookDrawer(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50/70 px-3 py-1.5 text-[13px] font-bold text-teal-900 hover:bg-teal-100/70 transition-colors tabular-nums"
              >
                <FileSearch className="h-3.5 w-3.5" />
                <span>교과서 꼼꼼 돋보기 ({inspectedClueIds.length}/4)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!stepProgress.guidelinesRead) onReadGuidelines();
                  setShowGuidelines((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#f7f7f5] px-3 py-1.5 text-[13px] font-semibold text-stone-800 hover:border-[#1e3a5f] transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-[#1e3a5f]" />
                <span>탐사 지침서 {showGuidelines ? "접기" : "열어보기"}</span>
                {showGuidelines ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[13px] font-bold text-stone-700">
            이 유적지의 고정 핵심 개념 아이템 (3종)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {caseFile.fixedItems.map((item) => {
              const owned = progress.collectedItemIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={cn(
                    "rounded-xl border p-3.5 space-y-1 transition-colors",
                    owned
                      ? "border-[#1e3a5f]/40 bg-[#f5f8fb]"
                      : "border-stone-200 bg-[#fafaf8]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[13px] font-bold">
                    <span className="text-[#9b2c2c]">{item.roleLabel}</span>
                    {owned ? (
                      <span className="inline-flex items-center gap-1 text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>장착 완료</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-stone-500">
                        <Lock className="h-3.5 w-3.5" />
                        <span>미획득</span>
                      </span>
                    )}
                  </div>
                  <p className="font-serif text-[15px] font-bold text-stone-900">
                    {item.name}
                  </p>
                  <p className="text-[13px] text-stone-600 leading-snug">
                    {item.examCore}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {showGuidelines && (
          <div className="rounded-xl border border-stone-200 bg-[#fafaf8] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-stone-200 pb-3">
              <p className="font-serif text-lg font-bold text-stone-900">
                탐사 요원 핵심 개념 지침서 ({caseFile.pageRange})
              </p>
              <span className="text-[13px] font-semibold text-[#1e3a5f]">
                출동 전·중 언제든 참고
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {caseFile.guidelines.map((rule) => (
                <div
                  key={rule.ruleNo}
                  className="rounded-xl border border-stone-200 bg-white p-4 space-y-1.5"
                >
                  <p className="text-[14px] font-bold text-stone-900">
                    <span className="text-[#9b2c2c] mr-2 tabular-nums">
                      {rule.ruleNo}
                    </span>
                    <span>{rule.title}</span>
                  </p>
                  <p className="text-[14px] leading-relaxed text-stone-700">
                    {rule.body}
                  </p>
                  <p className="text-[13px] font-semibold text-[#1e3a5f]">
                    핵심: {rule.keywords.join(" · ")}
                  </p>
                  {rule.glossary && rule.glossary.length > 0 && (
                    <div className="pt-1 space-y-0.5">
                      {rule.glossary.map((g) => (
                        <p key={g.term} className="text-[13px] text-stone-600">
                          <strong className="text-stone-900">{g.term}:</strong>{" "}
                          {g.meaning}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <div
        role="tablist"
        aria-label="유적지 탐사 5단계"
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
      >
        {stageTabs.map((t) => {
          const active = stage === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={!t.unlocked}
              onClick={() => {
                setStage(t.key);
                if (
                  playMode === "field3d" &&
                  t.key !== "briefing" &&
                  t.key !== "complete"
                ) {
                  requestBrowserFullscreen();
                } else {
                  exitBrowserFullscreen();
                }
              }}
              className={cn(
                "rounded-xl border px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors duration-150",
                active
                  ? "border-[#1e3a5f] bg-[#1e3a5f] text-white"
                  : t.unlocked
                    ? "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f]"
                    : "border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed"
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 0단계 · 선배 요원의 탐사일지 (출동 전 브리핑 & 진입·탈출 규칙) */}
      {stage === "briefing" && (
        <section className="space-y-5">
          <RpgDialogueBox
            speaker={getSeniorSpeaker(caseFile, "senior")}
            text={`준선 요원, 출동 준비 됐지? [${caseFile.siteName}]에 들어가기 전에 내가 먼저 남긴 요약 일지와 진입·탈출 수칙을 꼭 읽고 들어가야 안전해`}
            variant="light"
            compact
          />
          <div className="rounded-2xl border-2 border-[#1e3a5f]/30 bg-white p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#9b2c2c]">
                  <ScrollText className="h-4 w-4" />
                  <span>{seniorLog.logCode}</span>
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                  선배 요원의 사전 탐사일지 · {seniorLog.recordedPeriod}
                </h3>
                <p className="text-[13px] text-stone-600">
                  기록자: {seniorLog.author} · 탐사 전 일지를 읽으면 위기 대응과 진입·탈출 성공률이 높아집니다
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  onClick={handleLaunchImmersive3D}
                  className="h-9 rounded-xl bg-[#1e3a5f] text-white px-4 text-[13px] font-bold hover:bg-[#162c49] inline-flex items-center gap-1.5"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>바로 전체화면 3D 출동!</span>
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    if (!stepProgress.guidelinesRead) onReadGuidelines();
                    setShowTextbookDrawer(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-300 bg-teal-50/70 px-3 py-1.5 text-[13px] font-bold text-teal-900 hover:bg-teal-100/70 transition-colors tabular-nums"
                >
                  <FileSearch className="h-3.5 w-3.5" />
                  <span>교과서 꼼꼼 돋보기 ({inspectedClueIds.length}/4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!stepProgress.guidelinesRead) onReadGuidelines();
                    setShowGuidelines((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-[#f7f7f5] px-3 py-2 text-[13px] font-semibold text-stone-800 hover:border-[#1e3a5f] transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-[#1e3a5f]" />
                  <span>상세 교과서 지침 {showGuidelines ? "닫기" : "함께 보기"}</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200 bg-[#fafaf8] p-4 sm:p-5 space-y-2">
              <p className="text-[13px] font-bold text-[#1e3a5f]">
                사건 구역 핵심 요약
              </p>
              <p className="text-[15px] leading-relaxed text-stone-800 [word-break:keep-all]">
                {seniorLog.summaryNarrative}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="rounded-xl border border-[#1e3a5f]/30 bg-[#f5f8fb] p-4 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e3a5f]">
                  <DoorOpen className="h-4 w-4" />
                  <span>이상현상 구역 진입 수칙 (입구 열기)</span>
                </p>
                <p className="text-[14px] leading-relaxed font-medium text-stone-800 [word-break:keep-all]">
                  {seniorLog.entryProtocol}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-emerald-900">
                  <LogOut className="h-4 w-4" />
                  <span>이상현상 구역 탈출 수칙 (임무 완료 후 꼭 기억!)</span>
                </p>
                <p className="text-[14px] leading-relaxed font-medium text-stone-800 [word-break:keep-all]">
                  {seniorLog.exitProtocol}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-[14px] font-bold text-stone-900 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-[#9b2c2c]" />
                <span>선배가 남긴 3대 이상현상 위기 대응법</span>
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {seniorLog.crisisResponses.map((cr, idx) => (
                  <div
                    key={cr.threat}
                    className="rounded-xl border border-stone-200 bg-white p-4 space-y-1.5"
                  >
                    <p className="text-[13px] font-bold text-[#9b2c2c] [word-break:keep-all]">
                      위기 상황 {idx + 1}. {cr.threat}
                    </p>
                    <p className="text-[14px] font-medium text-stone-800 [word-break:keep-all]">
                      대응법: {cr.countermeasure}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <SeniorMarginNotes notes={seniorLog.marginNotes} />
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleProceedToEntry}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              <span>
                {playMode === "field3d"
                  ? "선배 일지 숙지 완료 · 전체화면 3D 탐험 출동!"
                  : playMode === "field2d"
                    ? "선배 일지 숙지 완료 · 2D 현장 탐험 출동!"
                    : "선배 일지 숙지 완료 · 1단계 구역 진입으로"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {/* 3D 1·3인칭 탐험 모드 (1~3단계 통합 현장 플레이) */}
      {playMode === "field3d" &&
        stage !== "briefing" &&
        stage !== "complete" && (
          <ExpeditionField3D
            caseFile={caseFile}
            bundle={bundle}
            answers={answers}
            entryRitualDone={entryRitualDone}
            entityItemActivated={entityItemActivated}
            drillDone={drillDone}
            exitRitualDone={exitRitualDone}
            exitAttemptWarning={exitAttemptWarning}
            exitChoices={exitChoices}
            inspectedClueIds={inspectedClueIds}
            runNumber={runNumber}
            runScore={runScore}
            rescuedThisRun={rescuedThisRun}
            combo={combo}
            onExecuteEntryRitual={() => setEntryRitualDone(true)}
            onActivateEntityItem={() => setEntityItemActivated(true)}
            onInspectClue={(clueId) => {
              if (!inspectedClueIds.includes(clueId)) {
                setInspectedClueIds((prev) => [...prev, clueId]);
                onBonusRp?.(15);
              }
            }}
            onOpenTextbookDrawer={() => setShowTextbookDrawer(true)}
            onSelectOption={handleOptionSelect}
            onDrillComplete={onDrillComplete}
            onTryExit={(isTrueExit) => {
              if (isTrueExit) {
                setExitAttemptWarning(false);
                setExitRitualDone(true);
              } else {
                setExitAttemptWarning(true);
              }
            }}
            onFinishRun={handleFinishRun}
            onUnlockFixedItem={onUnlockFixedItem}
            onSwitchTo2D={() => {
              exitBrowserFullscreen();
              setPlayMode("field2d");
            }}
            onExitField={() => {
              exitBrowserFullscreen();
              setStage("briefing");
              scrollTopSmooth();
            }}
          />
        )}

      {/* 2D 캐릭터 조종 탐험 모드 (1~3단계 통합 현장 플레이) */}
      {playMode === "field2d" &&
        stage !== "briefing" &&
        stage !== "complete" && (
          <ExpeditionField2D
            caseFile={caseFile}
            bundle={bundle}
            answers={answers}
            entryRitualDone={entryRitualDone}
            entityItemActivated={entityItemActivated}
            drillDone={drillDone}
            exitRitualDone={exitRitualDone}
            exitAttemptWarning={exitAttemptWarning}
            exitChoices={exitChoices}
            runNumber={runNumber}
            runScore={runScore}
            rescuedThisRun={rescuedThisRun}
            combo={combo}
            onExecuteEntryRitual={() => setEntryRitualDone(true)}
            onActivateEntityItem={() => setEntityItemActivated(true)}
            onSelectOption={handleOptionSelect}
            onDrillComplete={onDrillComplete}
            onTryExit={(isTrueExit) => {
              if (isTrueExit) {
                setExitAttemptWarning(false);
                setExitRitualDone(true);
              } else {
                setExitAttemptWarning(true);
              }
            }}
            onFinishRun={handleFinishRun}
            onUnlockFixedItem={onUnlockFixedItem}
          />
        )}

      {/* 카드형 빠른 학습 모드: 1단계 · 유적지 진입 관문 */}
      {playMode === "cards" && stage === "entry" && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e3a5f]">
                <Compass className="h-4 w-4" />
                <span>1단계 · 이상현상 구역 진입 관문</span>
              </span>
              <span className="text-[13px] font-semibold text-stone-500">
                보상 아이템: {entryItem.name}
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-stone-800 [word-break:keep-all]">
              {caseFile.entryBrief}
            </p>

            <div
              className={cn(
                "rounded-xl border p-4 space-y-3 transition-colors duration-150",
                entryRitualDone
                  ? "border-emerald-300 bg-emerald-50/70"
                  : "border-[#1e3a5f]/30 bg-[#f5f8fb]"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e3a5f]">
                  <DoorOpen className="h-4 w-4" />
                  <span>진입 절차 의식 (선배 탐사일지 수칙 실행)</span>
                </p>
                {entryRitualDone && (
                  <span className="inline-flex items-center gap-1 text-[13px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>구역 경계 통과 완료</span>
                  </span>
                )}
              </div>
              <p className="text-[14px] text-stone-800 font-medium [word-break:keep-all]">
                {seniorLog.entryProtocol}
              </p>
              {!entryRitualDone && (
                <Button
                  type="button"
                  onClick={() => setEntryRitualDone(true)}
                  className="h-10 rounded-xl bg-[#1e3a5f] text-white px-4 font-semibold hover:bg-[#162c49]"
                >
                  <DoorOpen className="h-4 w-4" />
                  <span>진입 절차 실행 · 구역 안으로 진입</span>
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {bundle.entry.map((q, idx) => (
              <QuizStageCard
                key={`${runSeed}-${q.id}`}
                caseFile={caseFile}
                question={q}
                indexLabel={`관문 문제 ${idx + 1} / 2`}
                pickedOption={answers[q.id]}
                onSelectOption={(optIdx) => handleOptionSelect(q, optIdx)}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage("briefing")}
              className="h-10 rounded-xl bg-white"
            >
              이전: 선배 탐사일지
            </Button>
            <Button
              type="button"
              disabled={!entryDone}
              onClick={handleProceedToEntity}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              <span>
                [{entryItem.name}] 장착 후 발원지 진입
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {/* 2단계 · 이상현상 발원지 · 개체 조우 */}
      {playMode === "cards" && stage === "entity" && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-[#9b2c2c]/30 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#9b2c2c]">
                <AlertTriangle className="h-4 w-4" />
                <span>
                  2단계 · 이상현상 발원지 ({caseFile.entityName} 조우)
                </span>
              </span>
              <span className="text-[13px] font-semibold text-stone-500">
                위험 등급 · {caseFile.anomalyLevel}
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-stone-800">
              {caseFile.entityBrief}
            </p>

            <div className="rounded-xl border border-[#1e3a5f]/30 bg-[#f5f8fb] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[13px] font-bold text-[#1e3a5f]">
                  대응 핵심 개념 아이템 · {entityItem.name}
                </p>
                <p className="text-[14px] text-stone-700">
                  {entityItemActivated ? entityItem.examCore : entityItem.lore}
                </p>
              </div>
              <Button
                type="button"
                variant={entityItemActivated ? "outline" : "default"}
                onClick={() => setEntityItemActivated(true)}
                className={cn(
                  "rounded-xl h-9 text-[13px] font-semibold shrink-0",
                  entityItemActivated
                    ? "bg-white text-emerald-800 border-emerald-300"
                    : "bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                )}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>
                  {entityItemActivated ? "개념 장비 가동 중" : "개념 장비 가동"}
                </span>
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            {bundle.entity.map((q, idx) => (
              <QuizStageCard
                key={`${runSeed}-${q.id}`}
                caseFile={caseFile}
                question={q}
                indexLabel={`개체 대결 ${idx + 1} / 2`}
                pickedOption={answers[q.id]}
                onSelectOption={(optIdx) => handleOptionSelect(q, optIdx)}
              />
            ))}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <span className="text-[13px] font-bold text-[#1e3a5f]">
                발원지 봉인 프로토콜 · 인터랙티브 개념 훈련
              </span>
              {stepProgress.drillCleared && (
                <button
                  type="button"
                  onClick={() => setReplayDrillOpen((v) => !v)}
                  className="text-[13px] font-semibold text-[#1e3a5f] hover:underline"
                >
                  {replayDrillOpen
                    ? "이전 완료 확인 · 접고 바로 넘어가기"
                    : "미니게임 다시 훈련하기"}
                </button>
              )}
            </div>

            {stepProgress.drillCleared && !replayDrillOpen ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center gap-2.5 text-[14px] font-semibold text-emerald-900">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
                <span>
                  이전 출동에서 완수한 격리 프로토콜입니다. 개체 대결 2문항을 풀면 바로 실종자 구조로 이동할 수 있습니다
                </span>
              </div>
            ) : (
              <CaseDrillRunner
                drill={caseFile.drill}
                completed={false}
                onComplete={onDrillComplete}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage("entry")}
              className="h-10 rounded-xl bg-white"
            >
              이전: 진입 관문
            </Button>
            <Button
              type="button"
              disabled={!entityReadyToAdvance}
              onClick={handleProceedToRescue}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              <span>
                [{entityItem.name}] 장착 · 실종자 구조 이동
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {/* 3단계 · 사라진 사람들 구조 작전 */}
      {playMode === "cards" && stage === "rescue" && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e3a5f]">
                <UserCheck className="h-4 w-4" />
                <span>3단계 · 사라진 사람들 구조 작전</span>
              </span>
              <span className="text-[13px] font-semibold text-stone-500">
                구조 장비: {rescueItem.name}
              </span>
            </div>
            <p className="text-[15px] leading-relaxed text-stone-800">
              {caseFile.rescueBrief}
            </p>
            <p className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-2.5 text-[13px] font-semibold text-[#1e3a5f]">
              구조 핵심 단서: {rescueItem.examCore}
            </p>
          </div>

          <div className="space-y-4">
            {bundle.rescue.map((q, idx) => (
              <QuizStageCard
                key={`${runSeed}-${q.id}`}
                caseFile={caseFile}
                question={q}
                indexLabel={`구조 요청 ${idx + 1} / 2`}
                pickedOption={answers[q.id]}
                onSelectOption={(optIdx) => handleOptionSelect(q, optIdx)}
                rescueMode
              />
            ))}
          </div>

          {rescueQuizzesDone && (
            <div
              className={cn(
                "rounded-2xl border-2 p-5 sm:p-6 space-y-4 transition-colors duration-150",
                exitRitualDone
                  ? "border-emerald-400 bg-emerald-50/70"
                  : exitAttemptWarning
                    ? "border-[#9b2c2c] bg-[#fdf3f3]/70"
                    : "border-[#1e3a5f]/40 bg-white"
              )}
            >
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e3a5f]">
                  <LogOut className="h-4 w-4" />
                  <span>이상현상 구역 탈출 관문 (소설의 최종 규칙)</span>
                </p>
                <h4 className="font-serif text-lg sm:text-xl font-bold text-stone-900">
                  구출한 사람들을 데리고 안전하게 현실 세계로 나가는 올바른 탈출법을 고르세요
                </h4>
                <p className="text-[13px] text-stone-600">
                  선배 탐사일지의 탈출 수칙을 어기고 잘못된 출구를 택하면 구역에 갇힐 위험이 있습니다
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {exitChoices.map((choice) => {
                  const pickedRight = exitRitualDone && choice.isTrueExit;
                  return (
                    <button
                      key={choice.text}
                      type="button"
                      disabled={exitRitualDone}
                      onClick={() => {
                        if (choice.isTrueExit) {
                          setExitAttemptWarning(false);
                          setExitRitualDone(true);
                        } else {
                          setExitAttemptWarning(true);
                        }
                      }}
                      className={cn(
                        "rounded-xl border p-4 text-left text-[14px] font-medium leading-relaxed transition-colors [word-break:keep-all]",
                        pickedRight
                          ? "border-emerald-500 bg-emerald-100/80 text-emerald-950 font-semibold"
                          : "border-stone-200 bg-[#fafaf8] text-stone-800 hover:border-[#1e3a5f]"
                      )}
                    >
                      {choice.text}
                    </button>
                  );
                })}
              </div>

              {exitAttemptWarning && !exitRitualDone && (
                <div className="rounded-xl border border-[#9b2c2c]/40 bg-white px-4 py-3 text-[13px] font-bold text-[#9b2c2c]">
                  경고! 그 방법은 이상현상 구역의 함정 출구입니다. 0단계 선배 탐사일지에 적힌 올바른 탈출 수칙을 다시 선택하세요
                </div>
              )}

              {exitRitualDone && (
                <div className="rounded-xl border border-emerald-300 bg-white px-4 py-3 text-[13px] font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    올바른 탈출 절차 확인 완료! 구출한 사람들과 함께 안전하게 구역 밖으로 빠져나갈 준비가 되었습니다
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage("entity")}
              className="h-10 rounded-xl bg-white"
            >
              이전: 발원지
            </Button>
            <Button
              type="button"
              disabled={!rescueDone}
              onClick={handleFinishRun}
              className="h-11 rounded-xl bg-[#9b2c2c] text-white px-6 font-semibold hover:bg-[#7f2323]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>[{rescueItem.name}] 획득 · 구역 탈출 & 내 탐사일지 작성</span>
            </Button>
          </div>
        </section>
      )}

      {/* 4단계 · 내 탐사일지 작성 & 복습 */}
      {stage === "complete" && (
        <section className="rounded-2xl border-2 border-[#1e3a5f] bg-white p-6 sm:p-8 space-y-6">
          <RpgDialogueBox
            speaker={getJunseonSpeaker("victory")}
            side="right"
            text={
              runScore >= 5
                ? `휴, 무사히 탈출했어! 실종자 ${rescuedThisRun}명도 안전하게 구출했고 [${caseFile.sealName}]까지 받았으니 내 탐사일지로 핵심 내용을 복습하자`
                : `구역에서 무사히 빠져나왔어! 이번에 놓친 개념은 오답실에 보관되었으니 내 탐사일지를 복습하고 다시 도전하자`
            }
            compact
          />
          <div className="border-b border-stone-200 pb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#9b2c2c]">
                <ScrollText className="h-4 w-4" />
                <span>요원 준선의 탐사일지 (제 {runNumber}차 출동 기록)</span>
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900">
                {caseFile.siteName} 무사 탈출 · 실종자 {rescuedThisRun}명 구조
              </h3>
              <p className="text-[14px] text-stone-600 tabular-nums">
                이번 탐사 정답: {runScore} / {bundle.allSix.length}문항 ·
                유적지 누적 개념 해독 {caseMasteredCount} /{" "}
                {caseFile.questions.length}문항 · 본부 [장비함·도감 &gt; 내 탐사일지]에 자동 보관됨
              </p>
            </div>

            {runScore >= 5 ? (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-[14px] font-bold text-emerald-900">
                [{caseFile.sealName}] 발급 완료
              </div>
            ) : (
              <div className="rounded-xl border border-[#9b2c2c]/30 bg-[#fdf3f3] px-4 py-3 text-[13px] font-semibold text-[#9b2c2c]">
                봉인 기준(5/6문항)까지 {5 - runScore}문항 남음 · 틀린 문제는 재격리 오답실에 보관됨
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-stone-200 bg-[#fafaf8] p-4 space-y-1">
              <p className="text-[13px] font-bold text-[#1e3a5f]">
                수행한 구역 진입법
              </p>
              <p className="text-[14px] text-stone-800 [word-break:keep-all]">
                {seniorLog.entryProtocol}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-1">
              <p className="text-[13px] font-bold text-emerald-900">
                수행한 구역 탈출법
              </p>
              <p className="text-[14px] text-stone-800 [word-break:keep-all]">
                {seniorLog.exitProtocol}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="font-serif text-lg font-bold text-stone-900 flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-[#1e3a5f]" />
              <span>내 탐사일지 핵심 복습 · 이번 출동에서 얻은 6가지 가르침</span>
            </h4>
            <ul className="space-y-2.5">
              {bundle.allSix.map((q) => {
                const ok = answers[q.id] === q.correctIndex;
                const phaseLabel =
                  q.phase === "entry"
                    ? "1단계 진입 관문"
                    : q.phase === "entity"
                      ? "2단계 발원지·개체"
                      : "3단계 구조";
                return (
                  <li
                    key={q.id}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-[14px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5",
                      ok
                        ? "border-emerald-200 bg-emerald-50/50"
                        : "border-[#9b2c2c]/30 bg-[#fdf3f3]/60"
                    )}
                  >
                    <div>
                      <span className="text-[13px] font-bold text-stone-500 mr-2">
                        {phaseLabel}
                      </span>
                      <span className="text-[13px] font-bold text-[#1e3a5f] mr-2">
                        [{q.conceptTitle}]
                      </span>
                      <span className="text-stone-800 font-medium [word-break:keep-all]">
                        {q.teachingPoint}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "text-[13px] font-bold shrink-0",
                        ok ? "text-emerald-800" : "text-[#9b2c2c]"
                      )}
                    >
                      {ok ? "해독 완료" : "오답실 등록"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onBack();
                  scrollTopSmooth();
                }}
                className="h-11 rounded-xl bg-white px-4 font-semibold"
              >
                연구원 본부로 돌아가기
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReplayWithFreshQuizzes}
                className="h-11 rounded-xl bg-white px-4 font-semibold text-[#1e3a5f] border-[#1e3a5f]/40 hover:bg-[#f5f8fb]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>
                  새로운 퀴즈로 재출동 (제 {runNumber + 1}차)
                </span>
              </Button>
            </div>

            {nextUnsealedCase ? (
              <Button
                type="button"
                onClick={() => {
                  onSelectCase(nextUnsealedCase.id);
                  scrollTopSmooth();
                }}
                className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
              >
                <span>
                  다음 유적지 출동: {nextUnsealedCase.code}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  onBack();
                  scrollTopSmooth();
                }}
                className="h-11 rounded-xl bg-emerald-800 text-white px-6 font-semibold hover:bg-emerald-900"
              >
                <Stamp className="h-4 w-4" />
                <span>{SOCIAL_CASE_FILES.length}개 유적지 전원 봉인 완료! 본부 수료증 확인</span>
              </Button>
            )}
          </div>
        </section>
      )}
      {showTextbookDrawer && (
        <TextbookStudyDrawer
          caseFile={caseFile}
          inspectedClueIds={inspectedClueIds}
          onClose={() => setShowTextbookDrawer(false)}
        />
      )}
    </div>
  );
}
