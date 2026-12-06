"use client";

import {
  Archive,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  RotateCcw,
  ScrollText,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ALL_ARCHIVE_CARDS,
  ALL_FIXED_ITEMS,
  ALL_QUESTIONS,
  SOCIAL_CASE_FILES,
  TIMELINE_EVENTS,
  type CaseQuestion,
} from "@/lib/study/social-grade5-data";
import { shuffleQuestionOptions } from "@/lib/study/social-rotation";
import type { PlayerExpeditionLog } from "@/lib/study/social-types";
import type { MockExamRecord } from "@/lib/study/use-social-progress";
import { cn } from "@/lib/utils";

function shuffleTimelineList(seed: number) {
  return [...TIMELINE_EVENTS].sort((a, b) => {
    const scoreA =
      a.id.split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + seed), 0) %
      127;
    const scoreB =
      b.id.split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + seed), 0) %
      127;
    return scoreA - scoreB;
  });
}

/* 1. 연표 복원실 */
export function TimelineRestoreView({
  bestScore,
  onScoreUpdate,
}: {
  bestScore: number;
  onScoreUpdate: (score: number) => void;
}) {
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [quizEvents, setQuizEvents] = useState(() => shuffleTimelineList(1));
  const [pickedOrder, setPickedOrder] = useState<string[]>([]);
  const [mistakeMsg, setMistakeMsg] = useState<string | null>(null);
  const [mistakesCount, setMistakesCount] = useState(0);

  const completed = pickedOrder.length === TIMELINE_EVENTS.length;

  function handlePick(eventId: string) {
    if (pickedOrder.includes(eventId)) return;
    const expected = TIMELINE_EVENTS[pickedOrder.length];
    if (expected && expected.id === eventId) {
      const next = [...pickedOrder, eventId];
      setPickedOrder(next);
      setMistakeMsg(null);
      if (next.length === TIMELINE_EVENTS.length) {
        const finalScore = Math.max(0, 100 - mistakesCount * 5);
        onScoreUpdate(finalScore);
      }
    } else {
      const targetYear = expected?.yearLabel ?? "";
      setMistakesCount((c) => c + 1);
      setMistakeMsg(
        `순서가 어긋났습니다! 지금 복원할 ${pickedOrder.length + 1}번째 사건 시기: ${targetYear}`
      );
    }
  }

  function handleReset() {
    const nextSeed = shuffleSeed + 5;
    setShuffleSeed(nextSeed);
    setPickedOrder([]);
    setMistakeMsg(null);
    setMistakesCount(0);
    setQuizEvents(shuffleTimelineList(nextSeed));
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="h-5 w-5 text-[#1e3a5f]" />
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                연표 복원실 (1443 ~ 1909)
              </h2>
              <p className="text-[14px] text-stone-600">
                교과서 70~113쪽의 {TIMELINE_EVENTS.length}대 핵심 사건을 오래된 것부터 순서대로 눌러 시간축을 복원하세요
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-[13px] font-semibold tabular-nums">
            <span className="text-[#1e3a5f]">최고 점수 {bestScore}점</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="rounded-xl bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>처음부터</span>
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[13px] font-semibold text-stone-600 tabular-nums">
          <span>
            복원 진행: {pickedOrder.length} / {TIMELINE_EVENTS.length}
          </span>
          <span>오답 감점: {mistakesCount}회</span>
        </div>

        {mistakeMsg && (
          <div className="rounded-xl border border-[#9b2c2c]/30 bg-[#fdf3f3] px-4 py-3 text-[14px] font-medium text-[#9b2c2c]">
            {mistakeMsg}
          </div>
        )}

        {completed && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 flex items-center justify-between gap-3 text-[14px] font-semibold text-emerald-950">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-700 shrink-0" />
              <span>
                1443년 훈민정음부터 1909년 안중근 의거까지 전체 연표 복원 완료 (이번 점수{" "}
                {Math.max(0, 100 - mistakesCount * 5)}점)
              </span>
            </span>
          </div>
        )}

        <div
          className={cn(
            "grid grid-cols-1 gap-5 pt-2",
            completed ? "lg:grid-cols-1" : "lg:grid-cols-2"
          )}
        >
          {!completed && (
            <div className="space-y-2.5">
              <h3 className="text-[14px] font-bold text-stone-800">
                복원 대기 사건 카드 ({TIMELINE_EVENTS.length - pickedOrder.length}개 남음)
              </h3>
              {quizEvents
                .filter((ev) => !pickedOrder.includes(ev.id))
                .map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handlePick(ev.id)}
                    className="w-full text-left rounded-xl border border-stone-200 bg-white px-4 py-3 hover:border-[#1e3a5f] hover:bg-[#f5f8fb] transition-colors duration-150"
                  >
                    <p className="text-[15px] font-bold text-stone-900">
                      {ev.title}
                    </p>
                    <p className="text-[13px] text-stone-600 mt-0.5">
                      {ev.detail}
                    </p>
                  </button>
                ))}
            </div>
          )}

          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] p-4 space-y-2.5">
            <h3 className="text-[14px] font-bold text-stone-800">
              복원 완료된 시간축
            </h3>
            {pickedOrder.length === 0 ? (
              <p className="text-[14px] text-stone-500 py-6 text-center">
                왼쪽에서 가장 먼저 일어난 사건(1443년)을 눌러 시작하세요
              </p>
            ) : (
              <ol
                className={cn(
                  "gap-2",
                  completed
                    ? "grid grid-cols-1 md:grid-cols-2"
                    : "flex flex-col"
                )}
              >
                {pickedOrder.map((id) => {
                  const ev = TIMELINE_EVENTS.find((t) => t.id === id);
                  if (!ev) return null;
                  return (
                    <li
                      key={ev.id}
                      className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 flex items-start gap-3"
                    >
                      <span className="shrink-0 font-bold text-[13px] text-[#1e3a5f] tabular-nums pt-0.5">
                        {ev.yearLabel}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold text-stone-900">
                          {ev.title}
                        </p>
                        <p className="text-[13px] text-stone-600">{ev.detail}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 2. 실전 모의고사 (20문항) */
function pickMockQuestions(seed: number): CaseQuestion[] {
  const scored = ALL_QUESTIONS.map((q, index) => {
    const hash =
      q.id
        .split("")
        .reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + seed + 1), 0) +
      index * 17;
    return { q, hash };
  });
  scored.sort((a, b) => (a.hash % 193) - (b.hash % 193));
  return scored
    .slice(0, 20)
    .map((item, idx) => shuffleQuestionOptions(item.q, seed * 13 + idx * 7));
}

export function MockExamView({
  history,
  onSubmitMock,
}: {
  history: MockExamRecord[];
  onSubmitMock: (
    score: number,
    total: number,
    missedIds: string[],
    solvedIds: string[]
  ) => void;
}) {
  const [seed, setSeed] = useState(1);
  const examQuestions = useMemo(() => pickMockQuestions(seed), [seed]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = useMemo(() => {
    if (!submitted) return 0;
    return examQuestions.reduce(
      (sum, q) => (answers[q.id] === q.correctIndex ? sum + 1 : sum),
      0
    );
  }, [submitted, examQuestions, answers]);

  function handleSubmit() {
    let correct = 0;
    const missedIds: string[] = [];
    const solvedIds: string[] = [];

    for (const q of examQuestions) {
      if (answers[q.id] === q.correctIndex) {
        correct += 1;
        solvedIds.push(q.id);
      } else {
        missedIds.push(q.id);
      }
    }

    setSubmitted(true);
    onSubmitMock(correct, examQuestions.length, missedIds, solvedIds);
  }

  function handleNewExam() {
    setSeed((s) => s + 3);
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="h-5 w-5 text-[#1e3a5f]" />
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                실전 모의고사 (20문항 종합 평가)
              </h2>
              <p className="text-[14px] text-stone-600">
                {SOCIAL_CASE_FILES.length}개 사적 현장의 핵심 문제와 교과서 OX 함정에서 무작위로 20문항을 출제합니다
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleNewExam}
            className="rounded-xl bg-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>새 문제지 받기</span>
          </Button>
        </div>

        {history.length > 0 && (
          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] px-4 py-3 flex flex-wrap items-center gap-4 text-[13px] tabular-nums">
            <span className="font-bold text-stone-800">최근 응시 기록:</span>
            {history.slice(0, 4).map((h, i) => (
              <span key={`${h.date}-${i}`} className="text-stone-700 font-medium">
                {h.date} · {h.score}/{h.total}점 ({Math.round((h.score / h.total) * 100)}%)
              </span>
            ))}
          </div>
        )}

        <div className="space-y-5">
          {examQuestions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctIndex;
            return (
              <article
                key={q.id}
                className="rounded-xl border border-stone-200 p-4 sm:p-5 space-y-3"
              >
                <div className="space-y-1">
                  <span className="text-[13px] text-[#9b2c2c] font-bold tabular-nums">
                    문제 {idx + 1} · {q.caseCode}
                  </span>
                  <h3 className="font-serif text-[16px] font-bold text-[#1e3a5f]">
                    핵심 개념 · {q.conceptTitle}
                  </h3>
                </div>
                <p className="text-[15px] font-bold text-stone-900 leading-snug">
                  {q.prompt}
                </p>
                {q.sourceQuote && (
                  <blockquote className="rounded-lg border-l-4 border-[#1e3a5f] bg-[#f7f7f5] px-4 py-2.5 text-[14px] text-stone-700 font-serif">
                    {q.sourceQuote}
                  </blockquote>
                )}
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const chosen = picked === optIdx;
                    const showRight = submitted && optIdx === q.correctIndex;
                    const showWrong = submitted && chosen && !isCorrect;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={cn(
                          "w-full text-left rounded-xl border px-4 py-2.5 text-[14px] transition-colors duration-150",
                          showRight
                            ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-950"
                            : showWrong
                              ? "border-[#9b2c2c] bg-[#fdf3f3] text-[#9b2c2c]"
                              : chosen
                                ? "border-[#1e3a5f] bg-[#ebf0f5] font-semibold text-[#1e3a5f]"
                                : "border-stone-200 bg-white text-stone-800 hover:border-stone-300"
                        )}
                      >
                        <span className="tabular-nums font-bold mr-2">
                          {optIdx + 1}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {submitted && (
                  <div
                    className={cn(
                      "rounded-lg px-3.5 py-2.5 text-[13px] font-medium space-y-1",
                      isCorrect
                        ? "bg-emerald-50 text-emerald-900"
                        : "bg-[#fdf3f3] text-[#9b2c2c]"
                    )}
                  >
                    <p className="font-bold">
                      {isCorrect ? "[정답] " : "[오답 · 재격리 오답실 등록] "}
                      {q.teachingPoint}
                    </p>
                    <p>{q.explanation}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {!submitted ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-[13px] text-stone-500 tabular-nums">
              응답 현황 {Object.keys(answers).length} / {examQuestions.length}
            </span>
            <Button
              type="button"
              disabled={Object.keys(answers).length < examQuestions.length}
              onClick={handleSubmit}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              채점하고 성적표 확인
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-[#1e3a5f] bg-[#f5f8fb] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-serif text-2xl font-bold text-stone-900 tabular-nums">
                최종 점수: {Math.round((score / examQuestions.length) * 100)}점 ({score} /{" "}
                {examQuestions.length})
              </h3>
              <p className="text-[14px] text-stone-600 mt-1">
                틀린 문제는 자동으로 &apos;재격리 오답실&apos;에 모여 다시 풀어볼 수 있습니다
              </p>
            </div>
            <Button
              type="button"
              onClick={handleNewExam}
              className="h-10 rounded-xl bg-[#1e3a5f] text-white hover:bg-[#162c49]"
            >
              새 모의고사 다시 보기
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* 3. 핵심 개념 장비함 & 기밀 아카이브 도감 */
export function ArchiveDexView({
  collectedItemIds,
  checkedIds,
  expeditionLogs,
  onToggleCheck,
}: {
  collectedItemIds: string[];
  checkedIds: string[];
  expeditionLogs: PlayerExpeditionLog[];
  onToggleCheck: (cardId: string) => void;
}) {
  const [subMode, setSubMode] = useState<"items" | "logs" | "cards">("items");
  const [query, setQuery] = useState("");
  const [caseFilter, setCaseFilter] = useState("all");

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_FIXED_ITEMS.filter((item) => {
      if (caseFilter !== "all" && item.caseId !== caseFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.examCore.toLowerCase().includes(q) ||
        item.lore.toLowerCase().includes(q)
      );
    });
  }, [query, caseFilter]);

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_ARCHIVE_CARDS.filter((card) => {
      if (caseFilter !== "all" && card.caseId !== caseFilter) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.summary.toLowerCase().includes(q) ||
        card.mustKnow.toLowerCase().includes(q)
      );
    });
  }, [query, caseFilter]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expeditionLogs.filter((log) => {
      if (caseFilter !== "all" && log.caseId !== caseFilter) return false;
      if (!q) return true;
      return (
        log.siteName.toLowerCase().includes(q) ||
        log.caseTitle.toLowerCase().includes(q) ||
        log.entryProtocol.toLowerCase().includes(q) ||
        log.exitProtocol.toLowerCase().includes(q) ||
        log.entries.some(
          (entry) =>
            entry.conceptTitle.toLowerCase().includes(q) ||
            entry.teachingPoint.toLowerCase().includes(q)
        )
      );
    });
  }, [expeditionLogs, query, caseFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
          <div className="flex items-center gap-2.5">
            <Archive className="h-5 w-5 text-[#1e3a5f]" />
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                핵심 개념 장비함 · 내 탐사일지 · 기밀 도감
              </h2>
              <p className="text-[14px] text-stone-600">
                고정 개념 아이템 {ALL_FIXED_ITEMS.length}종, 내가 직접 완료한 탐사일지 기록, 시험 직전 기밀 개념 카드 {ALL_ARCHIVE_CARDS.length}장을 모아 복습합니다
              </p>
            </div>
          </div>
          <span className="text-[13px] font-semibold text-[#1e3a5f] tabular-nums">
            아이템 {collectedItemIds.length}/{ALL_FIXED_ITEMS.length} · 일지{" "}
            {expeditionLogs.length}건 · 암기 {checkedIds.length}/
            {ALL_ARCHIVE_CARDS.length}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="도감 보기 전환"
          className="inline-flex flex-wrap rounded-xl border border-stone-200 bg-[#f7f7f5] p-1 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subMode === "items"}
            onClick={() => setSubMode("items")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors tabular-nums",
              subMode === "items"
                ? "bg-[#1e3a5f] text-white"
                : "text-stone-700 hover:text-stone-900"
            )}
          >
            고정 개념 아이템 ({collectedItemIds.length}/{ALL_FIXED_ITEMS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === "logs"}
            onClick={() => setSubMode("logs")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors tabular-nums",
              subMode === "logs"
                ? "bg-[#1e3a5f] text-white"
                : "text-stone-700 hover:text-stone-900"
            )}
          >
            내 탐사일지 ({expeditionLogs.length}건)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === "cards"}
            onClick={() => setSubMode("cards")}
            className={cn(
              "rounded-lg px-3.5 py-2 text-[13px] font-semibold transition-colors tabular-nums",
              subMode === "cards"
                ? "bg-[#1e3a5f] text-white"
                : "text-stone-700 hover:text-stone-900"
            )}
          >
            기밀 개념 카드 ({checkedIds.length}/{ALL_ARCHIVE_CARDS.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="키워드 검색 (예: 탕평비, 공명첩, 삼전도비, 강화도)"
              className="pl-10 h-10 rounded-xl bg-white"
            />
          </div>
          <select
            value={caseFilter}
            onChange={(e) => setCaseFilter(e.target.value)}
            aria-label="사건 단원 필터"
            className="h-10 rounded-xl border border-stone-200 bg-white px-3 text-[14px] text-stone-800"
          >
            <option value="all">전체 {SOCIAL_CASE_FILES.length}개 현장 보기</option>
            {SOCIAL_CASE_FILES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.pageRange}
              </option>
            ))}
          </select>
        </div>

        {subMode === "items" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const owned = collectedItemIds.includes(item.id);
              const caseObj = SOCIAL_CASE_FILES.find(
                (c) => c.id === item.caseId
              );
              return (
                <article
                  key={item.id}
                  className={cn(
                    "rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors duration-150",
                    owned
                      ? "border-[#1e3a5f]/40 bg-[#f5f8fb]"
                      : "border-stone-200 bg-[#fafaf8]"
                  )}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[13px] font-bold tabular-nums">
                      <span className="text-[#9b2c2c]">
                        {caseObj?.code} · {item.roleLabel}
                      </span>
                      {owned ? (
                        <span className="inline-flex items-center gap-1 text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>보유 중</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-stone-500">
                          <Lock className="h-3.5 w-3.5" />
                          <span>탐사 획득</span>
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-[16px] font-bold text-stone-900">
                      {item.name}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-stone-600">
                      {item.lore}
                    </p>
                  </div>
                  <p className="border-t border-stone-200/80 pt-2 text-[13px] font-semibold text-[#1e3a5f]">
                    {item.pageRef} · {item.examCore}
                  </p>
                </article>
              );
            })}
          </div>
        ) : subMode === "logs" ? (
          filteredLogs.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-[#fafaf8] p-8 text-center space-y-2">
              <ScrollText className="h-8 w-8 text-[#1e3a5f] mx-auto" />
              <p className="font-serif text-lg font-bold text-stone-900">
                보관된 내 탐사일지가 아직 없습니다
              </p>
              <p className="text-[14px] text-stone-600">
                유적지 출동에서 진입·구조·탈출 절차를 모두 마치면 요원 준선의 탐사일지가 자동으로 이곳에 기록됩니다
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLogs.map((log) => (
                <article
                  key={log.id}
                  className="rounded-2xl border border-stone-200 bg-[#fafaf8] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                    <div className="space-y-0.5">
                      <p className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
                        {log.caseCode} · 제 {log.runNumber}차 출동 · {log.dateLabel}
                      </p>
                      <h3 className="font-serif text-lg font-bold text-stone-900">
                        {log.siteName} · {log.caseTitle}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold tabular-nums">
                      <span className="rounded-lg bg-white border border-stone-200 px-3 py-1 text-stone-800">
                        정답 {log.score}/{log.total} · 구조 {log.rescuedCount}명
                      </span>
                      <span
                        className={cn(
                          "rounded-lg px-3 py-1",
                          log.sealed
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-[#fdf3f3] text-[#9b2c2c]"
                        )}
                      >
                        {log.sealed ? "유적지 봉인 성공" : "재도전 기록"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-stone-200 bg-white p-3.5 space-y-1">
                      <p className="text-[13px] font-bold text-[#1e3a5f]">
                        실행한 진입법
                      </p>
                      <p className="text-[13px] text-stone-700 leading-relaxed [word-break:keep-all]">
                        {log.entryProtocol}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-1">
                      <p className="text-[13px] font-bold text-emerald-900">
                        실행한 탈출법
                      </p>
                      <p className="text-[13px] text-stone-700 leading-relaxed [word-break:keep-all]">
                        {log.exitProtocol}
                      </p>
                    </div>
                  </div>

                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {log.entries.map((entry, idx) => (
                      <li
                        key={`${log.id}-${idx}`}
                        className={cn(
                          "rounded-xl border px-3.5 py-2.5 text-[13px] flex items-start justify-between gap-2",
                          entry.isCorrect
                            ? "border-emerald-200 bg-white"
                            : "border-[#9b2c2c]/30 bg-[#fdf3f3]/60"
                        )}
                      >
                        <div className="[word-break:keep-all]">
                          <strong className="text-[#1e3a5f] mr-1.5">
                            [{entry.conceptTitle}]
                          </strong>
                          <span className="text-stone-700">
                            {entry.teachingPoint}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 font-bold",
                            entry.isCorrect ? "text-emerald-800" : "text-[#9b2c2c]"
                          )}
                        >
                          {entry.isCorrect ? "해독" : "오답"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCards.map((card) => {
              const done = checkedIds.includes(card.id);
              const caseObj = SOCIAL_CASE_FILES.find(
                (c) => c.id === card.caseId
              );
              return (
                <article
                  key={card.id}
                  className={cn(
                    "rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors duration-150",
                    done
                      ? "border-emerald-300 bg-emerald-50/50"
                      : "border-stone-200 bg-[#fafaf8]"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[13px] font-semibold">
                      <span className="text-[#9b2c2c] tabular-nums">
                        {caseObj?.code} · {card.pageRef}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleCheck(card.id)}
                        className={cn(
                          "inline-flex items-center gap-1 text-[13px] font-semibold transition-colors",
                          done
                            ? "text-emerald-800"
                            : "text-stone-500 hover:text-[#1e3a5f]"
                        )}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{done ? "암기 완료" : "암기 체크"}</span>
                      </button>
                    </div>
                    <h3 className="font-serif text-[17px] font-bold text-stone-900">
                      {card.title}
                    </h3>
                    <p className="text-[14px] leading-relaxed text-stone-700">
                      {card.summary}
                    </p>
                  </div>
                  <p className="border-t border-stone-200/80 pt-2.5 text-[13px] font-semibold text-[#1e3a5f]">
                    출제 포인트: {card.mustKnow}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* 4. 재격리 오답실 */
export function WrongAnswerQuarantineView({
  wrongIds,
  onClearWrong,
}: {
  wrongIds: string[];
  onClearWrong: (questionId: string) => void;
}) {
  const wrongQuestions = useMemo(
    () =>
      ALL_QUESTIONS.filter((q) => wrongIds.includes(q.id)).map((q, idx) =>
        shuffleQuestionOptions(q, 73 + idx * 11)
      ),
    [wrongIds]
  );
  const [attemptAnswers, setAttemptAnswers] = useState<Record<string, number>>(
    {}
  );
  const [feedback, setFeedback] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});
  const [lastClearedMsg, setLastClearedMsg] = useState<string | null>(null);

  function handleRetrySubmit(q: CaseQuestion) {
    const picked = attemptAnswers[q.id];
    if (picked === undefined) return;
    if (picked === q.correctIndex) {
      setLastClearedMsg(
        `재격리 완료 [${q.conceptTitle}]: ${q.teachingPoint}`
      );
      setFeedback((prev) => ({
        ...prev,
        [q.id]: {
          ok: true,
          text: `재격리 성공! ${q.explanation}`,
        },
      }));
      onClearWrong(q.id);
    } else {
      setFeedback((prev) => ({
        ...prev,
        [q.id]: {
          ok: false,
          text: `아직 오답입니다! 다시 확인: ${q.explanation}`,
        },
      }));
    }
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-4">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-5 w-5 text-[#9b2c2c]" />
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
              재격리 오답실
            </h2>
            <p className="text-[14px] text-stone-600">
              유적지 탐사나 실전 모의고사에서 틀렸던 문제만 모아 다시 격리합니다. 정답을 맞히면 즉시 해제됩니다
            </p>
          </div>
        </div>
        <span className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
          격리 대기 {wrongQuestions.length}문항
        </span>
      </div>

      {lastClearedMsg && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 flex items-center gap-2 text-[14px] font-semibold text-emerald-900">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
          <span>{lastClearedMsg}</span>
        </div>
      )}

      {wrongQuestions.length === 0 ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-8 text-center space-y-2">
          <Sparkles className="h-6 w-6 text-emerald-700 mx-auto" />
          <p className="font-serif text-lg font-bold text-stone-900">
            격리 대기 중인 오답이 없습니다
          </p>
          <p className="text-[14px] text-stone-600">
            유적지 탐사나 실전 모의고사에 도전하면 헷갈린 문제가 이곳에 자동 보관됩니다
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {wrongQuestions.map((q) => {
            const picked = attemptAnswers[q.id];
            const fb = feedback[q.id];
            return (
              <article
                key={q.id}
                className="rounded-xl border border-stone-200 p-4 sm:p-5 space-y-3"
              >
                <div className="space-y-1">
                  <p className="text-[13px] font-semibold text-[#9b2c2c]">
                    {q.caseCode}
                  </p>
                  <h3 className="font-serif text-[16px] font-bold text-[#1e3a5f]">
                    핵심 개념 · {q.conceptTitle}
                  </h3>
                </div>
                <p className="text-[15px] font-bold text-stone-900">
                  {q.prompt}
                </p>
                <div className="space-y-2">
                  {q.options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAttemptAnswers((prev) => ({ ...prev, [q.id]: idx }))
                      }
                      className={cn(
                        "w-full text-left rounded-xl border px-4 py-2.5 text-[14px] transition-colors",
                        picked === idx
                          ? "border-[#1e3a5f] bg-[#ebf0f5] font-semibold text-[#1e3a5f]"
                          : "border-stone-200 bg-white text-stone-800 hover:border-stone-300"
                      )}
                    >
                      <span className="font-bold mr-2 tabular-nums">
                        {idx + 1}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>

                {fb && (
                  <p
                    className={cn(
                      "rounded-lg px-3.5 py-2.5 text-[13px] font-medium",
                      fb.ok
                        ? "bg-emerald-50 text-emerald-900"
                        : "bg-[#fdf3f3] text-[#9b2c2c]"
                    )}
                  >
                    {fb.text}
                  </p>
                )}

                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={picked === undefined}
                    onClick={() => handleRetrySubmit(q)}
                    className="h-9 rounded-xl bg-[#1e3a5f] text-white px-4 text-sm font-semibold hover:bg-[#162c49]"
                  >
                    정답 확인
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
