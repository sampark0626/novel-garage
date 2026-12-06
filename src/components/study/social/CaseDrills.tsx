"use client";

import { CheckCircle2, RotateCcw, ShieldAlert, Stamp } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { DrillSpec } from "@/lib/study/social-grade5-data";
import { cn } from "@/lib/utils";

interface CaseDrillProps {
  drill: DrillSpec;
  completed: boolean;
  onComplete: () => void;
}

function deterministicShuffle<T extends { id: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const scoreA = a.id.split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0) % 97;
    const scoreB = b.id.split("").reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0) % 97;
    return scoreA - scoreB;
  });
}

function MatchDrill({
  drill,
  completed,
  onComplete,
}: {
  drill: Extract<DrillSpec, { type: "match" }>;
  completed: boolean;
  onComplete: () => void;
}) {
  const shuffledRight = useMemo(() => deterministicShuffle(drill.pairs), [drill.pairs]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>(() =>
    completed ? drill.pairs.map((p) => p.id) : []
  );
  const [wrongFeedback, setWrongFeedback] = useState<string | null>(null);

  const allDone = matchedIds.length === drill.pairs.length;

  function handleRightClick(rightId: string) {
    if (!selectedLeft || matchedIds.includes(rightId)) return;
    if (selectedLeft === rightId) {
      const next = [...matchedIds, rightId];
      setMatchedIds(next);
      setSelectedLeft(null);
      setWrongFeedback(null);
      if (next.length === drill.pairs.length) {
        onComplete();
      }
    } else {
      const leftItem = drill.pairs.find((p) => p.id === selectedLeft);
      setWrongFeedback(
        `'${leftItem?.left ?? ""}' 기록과 맞지 않습니다. 수칙을 떠올리며 다시 짝지어 보세요`
      );
      setSelectedLeft(null);
    }
  }

  function handleReset() {
    setMatchedIds([]);
    setSelectedLeft(null);
    setWrongFeedback(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-bold text-stone-900">
            {drill.title}
          </h3>
          <p className="text-[14px] text-stone-600 mt-1">{drill.instruction}</p>
        </div>
        <div className="flex items-center gap-3 text-[13px] font-semibold tabular-nums">
          <span className="text-[#1e3a5f]">
            연결 {matchedIds.length} / {drill.pairs.length}
          </span>
          {matchedIds.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>다시하기</span>
            </button>
          )}
        </div>
      </div>

      {wrongFeedback && (
        <div className="rounded-xl border border-[#9b2c2c]/30 bg-[#fdf3f3] px-4 py-3 text-[14px] font-medium text-[#9b2c2c]">
          {wrongFeedback}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          {drill.pairs.map((pair) => {
            const isMatched = matchedIds.includes(pair.id);
            const isSelected = selectedLeft === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  setSelectedLeft(isSelected ? null : pair.id);
                  setWrongFeedback(null);
                }}
                className={cn(
                  "w-full text-left rounded-xl border px-4 py-3 text-[14px] font-semibold transition-colors duration-150",
                  isMatched
                    ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
                    : isSelected
                      ? "border-[#1e3a5f] bg-[#ebf0f5] text-[#1e3a5f]"
                      : "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f]/50"
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span>{pair.left}</span>
                  {isMatched && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {shuffledRight.map((pair) => {
            const isMatched = matchedIds.includes(pair.id);
            return (
              <button
                key={pair.id}
                type="button"
                disabled={isMatched || !selectedLeft}
                onClick={() => handleRightClick(pair.id)}
                className={cn(
                  "w-full text-left rounded-xl border px-4 py-3 text-[14px] leading-snug transition-colors duration-150",
                  isMatched
                    ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
                    : selectedLeft
                      ? "border-stone-300 bg-white text-stone-800 hover:border-[#1e3a5f] hover:bg-[#f5f8fb]"
                      : "border-stone-200 bg-stone-50 text-stone-600"
                )}
              >
                {pair.right}
              </button>
            );
          })}
        </div>
      </div>

      {allDone && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 flex items-center gap-2.5 text-[14px] font-semibold text-emerald-900">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
          <span>격리 프로토콜 완료 · 이제 3단계 사라진 사람들 구조로 이동하세요</span>
        </div>
      )}
    </div>
  );
}

function SortDrill({
  drill,
  completed,
  onComplete,
}: {
  drill: Extract<DrillSpec, { type: "sort" }>;
  completed: boolean;
  onComplete: () => void;
}) {
  const [placed, setPlaced] = useState<Record<string, string>>(() => {
    if (!completed) return {};
    const init: Record<string, string> = {};
    for (const item of drill.items) init[item.id] = item.correctBin;
    return init;
  });
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  const remaining = drill.items.filter((i) => !placed[i.id]);
  const currentItem = remaining[0] ?? null;

  function handleBinSelect(binId: string) {
    if (!currentItem) return;
    if (currentItem.correctBin === binId) {
      const next = { ...placed, [currentItem.id]: binId };
      setPlaced(next);
      setFeedback({ ok: true, text: `정확합니다: ${currentItem.note}` });
      if (Object.keys(next).length === drill.items.length) {
        onComplete();
      }
    } else {
      setFeedback({
        ok: false,
        text: `앗, 다른 보관함입니다! 힌트: ${currentItem.note}`,
      });
    }
  }

  function handleReset() {
    setPlaced({});
    setFeedback(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-bold text-stone-900">
            {drill.title}
          </h3>
          <p className="text-[14px] text-stone-600 mt-1">{drill.instruction}</p>
        </div>
        <div className="flex items-center gap-3 text-[13px] font-semibold tabular-nums">
          <span className="text-[#1e3a5f]">
            분류 {Object.keys(placed).length} / {drill.items.length}
          </span>
          {Object.keys(placed).length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>초기화</span>
            </button>
          )}
        </div>
      </div>

      {currentItem ? (
        <div className="rounded-xl border-2 border-[#1e3a5f] bg-[#f7f9fc] p-5 space-y-4">
          <p className="text-[13px] font-semibold text-[#1e3a5f]">
            분류 대상 사료 ({Object.keys(placed).length + 1} / {drill.items.length})
          </p>
          <p className="font-serif text-lg font-bold text-stone-900 leading-snug">
            {currentItem.text}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {drill.bins.map((bin) => (
              <button
                key={bin.id}
                type="button"
                onClick={() => handleBinSelect(bin.id)}
                className="rounded-xl border border-stone-300 bg-white p-4 text-left hover:border-[#1e3a5f] hover:bg-[#ebf0f5]/50 transition-colors duration-150"
              >
                <p className="text-[15px] font-bold text-stone-900">{bin.label}</p>
                <p className="text-[13px] text-stone-500 mt-0.5">{bin.hint}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 flex items-center gap-2.5 text-[14px] font-semibold text-emerald-900">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
          <span>격리 프로토콜 완료 · 이제 3단계 사라진 사람들 구조로 이동하세요</span>
        </div>
      )}

      {feedback && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3 text-[14px] font-medium",
            feedback.ok
              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
              : "border-[#9b2c2c]/30 bg-[#fdf3f3] text-[#9b2c2c]"
          )}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {drill.bins.map((bin) => {
          const binItems = drill.items.filter((i) => placed[i.id] === bin.id);
          return (
            <div
              key={bin.id}
              className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-2"
            >
              <p className="text-[14px] font-bold text-stone-800 border-b border-stone-200 pb-2">
                {bin.label} ({binItems.length})
              </p>
              {binItems.length === 0 ? (
                <p className="text-[13px] text-stone-400 py-2">
                  아직 담은 기록이 없습니다
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {binItems.map((it) => (
                    <li
                      key={it.id}
                      className="text-[13px] leading-snug text-stone-700 bg-white rounded-lg border border-stone-200 px-3 py-2"
                    >
                      {it.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderDrill({
  drill,
  completed,
  onComplete,
}: {
  drill: Extract<DrillSpec, { type: "order" }>;
  completed: boolean;
  onComplete: () => void;
}) {
  const shuffledSteps = useMemo(() => deterministicShuffle(drill.steps), [drill.steps]);
  const [selectedOrder, setSelectedOrder] = useState<string[]>(() =>
    completed ? drill.steps.map((s) => s.id) : []
  );
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  const allDone = selectedOrder.length === drill.steps.length;

  function handleStepPick(stepId: string) {
    if (selectedOrder.includes(stepId)) return;
    const expectedStep = drill.steps[selectedOrder.length];
    if (expectedStep && expectedStep.id === stepId) {
      const next = [...selectedOrder, stepId];
      setSelectedOrder(next);
      setWrongMsg(null);
      if (next.length === drill.steps.length) {
        onComplete();
      }
    } else {
      setWrongMsg(
        `아직 그 사건 차례가 아닙니다! 다음 단서: '${expectedStep?.hint ?? ""}'`
      );
    }
  }

  function handleReset() {
    setSelectedOrder([]);
    setWrongMsg(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-bold text-stone-900">
            {drill.title}
          </h3>
          <p className="text-[14px] text-stone-600 mt-1">{drill.instruction}</p>
        </div>
        <div className="flex items-center gap-3 text-[13px] font-semibold tabular-nums">
          <span className="text-[#1e3a5f]">
            복원 {selectedOrder.length} / {drill.steps.length}
          </span>
          {selectedOrder.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>다시 맞추기</span>
            </button>
          )}
        </div>
      </div>

      {wrongMsg && (
        <div className="rounded-xl border border-[#9b2c2c]/30 bg-[#fdf3f3] px-4 py-3 text-[14px] font-medium text-[#9b2c2c]">
          {wrongMsg}
        </div>
      )}

      {selectedOrder.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-2">
          <p className="text-[13px] font-semibold text-stone-500">
            복원된 시간 순서
          </p>
          <ol className="space-y-2">
            {selectedOrder.map((id, idx) => {
              const item = drill.steps.find((s) => s.id === id);
              return (
                <li
                  key={id}
                  className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[14px] text-emerald-950"
                >
                  <span className="font-bold tabular-nums shrink-0 text-emerald-700">
                    {idx + 1}.
                  </span>
                  <span>{item?.text}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {!allDone ? (
        <div className="space-y-2">
          <p className="text-[13px] font-semibold text-stone-600">
            다음으로 일어난 사건({selectedOrder.length + 1}번째)을 고르세요
          </p>
          <div className="space-y-2">
            {shuffledSteps
              .filter((s) => !selectedOrder.includes(s.id))
              .map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleStepPick(step.id)}
                  className="w-full text-left rounded-xl border border-stone-200 bg-white px-4 py-3 text-[14px] font-medium text-stone-800 hover:border-[#1e3a5f] hover:bg-[#f5f8fb] transition-colors duration-150"
                >
                  {step.text}
                </button>
              ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 flex items-center gap-2.5 text-[14px] font-semibold text-emerald-900">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
          <span>격리 프로토콜 완료 · 이제 3단계 사라진 사람들 구조로 이동하세요</span>
        </div>
      )}
    </div>
  );
}

function RedlineDrill({
  drill,
  completed,
  onComplete,
}: {
  drill: Extract<DrillSpec, { type: "redline" }>;
  completed: boolean;
  onComplete: () => void;
}) {
  const anomalyIds = useMemo(
    () => drill.clauses.filter((c) => c.isAnomaly).map((c) => c.id),
    [drill.clauses]
  );
  const [selected, setSelected] = useState<string[]>(() =>
    completed ? anomalyIds : []
  );
  const [checked, setChecked] = useState(completed);

  const isAllCorrect =
    checked &&
    selected.length === anomalyIds.length &&
    anomalyIds.every((id) => selected.includes(id));

  function toggleClause(id: string) {
    setChecked(false);
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleInspect() {
    setChecked(true);
    const exactMatch =
      selected.length === anomalyIds.length &&
      anomalyIds.every((id) => selected.includes(id));
    if (exactMatch) {
      onComplete();
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-serif text-xl font-bold text-stone-900">
          {drill.title}
        </h3>
        <p className="text-[14px] text-stone-600 mt-1">{drill.instruction}</p>
      </div>

      <div className="space-y-3">
        {drill.clauses.map((clause) => {
          const picked = selected.includes(clause.id);
          return (
            <button
              key={clause.id}
              type="button"
              onClick={() => toggleClause(clause.id)}
              className={cn(
                "w-full text-left rounded-xl border p-4 transition-colors duration-150 space-y-2",
                picked
                  ? "border-[#9b2c2c] bg-[#fdf3f3]"
                  : "border-stone-200 bg-white hover:border-stone-300"
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-[13px] font-bold text-stone-700">
                  {clause.code}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[13px] font-semibold",
                    picked ? "text-[#9b2c2c]" : "text-stone-400"
                  )}
                >
                  <Stamp className="h-3.5 w-3.5" />
                  <span>{picked ? "이상 조항 체크됨" : "검수 선택"}</span>
                </span>
              </div>
              <p className="text-[15px] leading-relaxed text-stone-900">
                {clause.text}
              </p>
              {checked && (
                <p
                  className={cn(
                    "text-[13px] font-medium pt-1",
                    clause.isAnomaly === picked
                      ? "text-emerald-800"
                      : "text-[#9b2c2c]"
                  )}
                >
                  {clause.isAnomaly ? "[이상 항목] " : "[정상 기록] "}
                  {clause.reason}
                </p>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          onClick={handleInspect}
          className="h-10 rounded-xl bg-[#1e3a5f] text-white px-5 font-semibold hover:bg-[#162c49]"
        >
          검수 결과 제출
        </Button>

        {checked && (
          <p
            className={cn(
              "text-[14px] font-semibold flex items-center gap-1.5",
              isAllCorrect ? "text-emerald-800" : "text-[#9b2c2c]"
            )}
          >
            {isAllCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>불평등·왜곡 항목을 모두 정확히 찾아냈습니다</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4" />
                <span>
                  일부 항목이 틀렸습니다. 아래 해설을 보고 다시 선택해 제출하세요
                </span>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}

export function CaseDrillRunner({
  drill,
  completed,
  onComplete,
}: CaseDrillProps) {
  switch (drill.type) {
    case "match":
      return (
        <MatchDrill drill={drill} completed={completed} onComplete={onComplete} />
      );
    case "sort":
      return (
        <SortDrill drill={drill} completed={completed} onComplete={onComplete} />
      );
    case "order":
      return (
        <OrderDrill drill={drill} completed={completed} onComplete={onComplete} />
      );
    case "redline":
      return (
        <RedlineDrill
          drill={drill}
          completed={completed}
          onComplete={onComplete}
        />
      );
  }
}
