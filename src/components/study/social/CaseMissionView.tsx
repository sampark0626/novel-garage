"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  FileText,
  Radio,
  ShieldCheck,
  Stamp,
} from "lucide-react";
import { useState } from "react";
import { CaseDrillRunner } from "@/components/study/social/CaseDrills";
import { Button } from "@/components/ui/button";
import type { SocialCaseFile } from "@/lib/study/social-grade5-data";
import type { CaseStepProgress } from "@/lib/study/use-social-progress";
import { cn } from "@/lib/utils";

type StageKey = "guidelines" | "field" | "drill" | "seal";

interface CaseMissionViewProps {
  caseFile: SocialCaseFile;
  stepProgress: CaseStepProgress;
  isSealed: boolean;
  onBack: () => void;
  onStepUpdate: (patch: Partial<CaseStepProgress>) => void;
  onFinishSeal: (score: number, total: number, missedIds: string[], solvedIds: string[]) => void;
}

export function CaseMissionView({
  caseFile,
  stepProgress,
  isSealed,
  onBack,
  onStepUpdate,
  onFinishSeal,
}: CaseMissionViewProps) {
  const [stage, setStage] = useState<StageKey>("guidelines");
  const [sceneAnswers, setSceneAnswers] = useState<Record<string, string>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const stages: Array<{ key: StageKey; label: string; done: boolean }> = [
    { key: "guidelines", label: "1. 탐사 지침서", done: stepProgress.guidelinesRead },
    { key: "field", label: "2. 현장 탐사", done: stepProgress.fieldCleared },
    { key: "drill", label: "3. 격리 프로토콜", done: stepProgress.drillCleared },
    { key: "seal", label: "4. 현장 봉인 심사", done: isSealed },
  ];

  const allFieldSolved = caseFile.fieldScenes.every((scene) => {
    const chosenId = sceneAnswers[scene.id];
    const choice = scene.choices.find((c) => c.id === chosenId);
    return Boolean(choice?.isCorrect);
  });

  function handleConfirmGuidelines() {
    onStepUpdate({ guidelinesRead: true });
    setStage("field");
  }

  function handleSelectSceneChoice(sceneId: string, choiceId: string) {
    const next = { ...sceneAnswers, [sceneId]: choiceId };
    setSceneAnswers(next);

    const completedAll = caseFile.fieldScenes.every((scene) => {
      const picked = scene.choices.find((c) => c.id === next[scene.id]);
      return Boolean(picked?.isCorrect);
    });
    if (completedAll && !stepProgress.fieldCleared) {
      onStepUpdate({ fieldCleared: true });
    }
  }

  function handleSubmitSealExam() {
    let correct = 0;
    const missedIds: string[] = [];
    const solvedIds: string[] = [];

    for (const q of caseFile.questions) {
      const picked = quizAnswers[q.id];
      if (picked === q.correctIndex) {
        correct += 1;
        solvedIds.push(q.id);
      } else {
        missedIds.push(q.id);
      }
    }

    setQuizSubmitted(true);
    onFinishSeal(correct, caseFile.questions.length, missedIds, solvedIds);
  }

  function handleRetrySealExam() {
    setQuizAnswers({});
    setQuizSubmitted(false);
  }

  const sealScore = caseFile.questions.reduce(
    (sum, q) => (quizAnswers[q.id] === q.correctIndex ? sum + 1 : sum),
    0
  );
  const sealPassThreshold = Math.ceil(caseFile.questions.length * 0.8);
  const passedThisRun = quizSubmitted && sealScore >= sealPassThreshold;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-5">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-stone-600 hover:text-[#1e3a5f] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>사건 목록으로 돌아가기</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
              {caseFile.code} · {caseFile.pageRange}
            </span>
            {isSealed && (
              <span className="inline-flex items-center gap-1 text-[13px] font-bold text-emerald-800">
                <Stamp className="h-3.5 w-3.5" />
                <span>[{caseFile.sealName} 획득]</span>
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
      </div>

      <div
        role="tablist"
        aria-label="사건 조사 단계"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
      >
        {stages.map((item) => {
          const active = stage === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStage(item.key)}
              className={cn(
                "rounded-xl border px-3.5 py-2.5 text-left text-[13px] font-semibold transition-colors duration-150 flex items-center justify-between gap-2",
                active
                  ? "border-[#1e3a5f] bg-[#1e3a5f] text-white"
                  : item.done
                    ? "border-emerald-300 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100/70"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              )}
            >
              <span>{item.label}</span>
              {item.done && !active && (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              )}
            </button>
          );
        })}
      </div>

      {stage === "guidelines" && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-6">
          <div className="border-b border-stone-200 pb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-[#1e3a5f]">
              <FileText className="h-5 w-5 shrink-0" />
              <h3 className="font-serif text-xl font-bold text-stone-900">
                탐사 요원 생존·해독 지침서
              </h3>
            </div>
            <span className="text-[13px] font-semibold text-[#9b2c2c]">
              기밀 등급 · {caseFile.anomalyLevel}
            </span>
          </div>

          <p className="text-[15px] leading-relaxed text-stone-700 bg-[#f7f7f5] rounded-xl border border-stone-200 px-4 py-3.5">
            {caseFile.briefing}
          </p>

          <div className="space-y-4">
            {caseFile.guidelines.map((rule) => (
              <article
                key={rule.ruleNo}
                className="rounded-xl border border-stone-200 p-4 sm:p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
                    {rule.ruleNo}
                  </span>
                  <h4 className="font-serif text-[17px] font-bold text-stone-900">
                    {rule.title}
                  </h4>
                </div>
                <p className="text-[15px] leading-relaxed text-stone-700">
                  {rule.body}
                </p>
                <p className="text-[13px] font-semibold text-[#1e3a5f]">
                  핵심 키워드: {rule.keywords.join(" · ")}
                </p>
                {rule.glossary && rule.glossary.length > 0 && (
                  <div className="border-t border-stone-100 pt-2.5 space-y-1">
                    {rule.glossary.map((g) => (
                      <p key={g.term} className="text-[13px] text-stone-600">
                        <strong className="text-stone-900">{g.term}:</strong>{" "}
                        {g.meaning}
                      </p>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="button"
              onClick={handleConfirmGuidelines}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              <span>지침 숙지 완료 · 현장 탐사 투입</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {stage === "field" && (
        <section className="space-y-5">
          {caseFile.fieldScenes.map((scene, idx) => {
            const pickedId = sceneAnswers[scene.id];
            const pickedChoice = scene.choices.find((c) => c.id === pickedId);
            return (
              <article
                key={scene.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#1e3a5f]">
                    <Radio className="h-4 w-4" />
                    <span>
                      현장 교신 {idx + 1} · {scene.speaker}
                    </span>
                  </span>
                  <span className="text-[13px] font-medium text-stone-500">
                    {scene.location}
                  </span>
                </div>

                <p className="text-[15px] leading-relaxed text-stone-800">
                  {scene.situation}
                </p>

                <div className="rounded-xl border border-[#9b2c2c]/30 bg-[#fdf3f3] px-4 py-3 flex items-start gap-2.5 text-[14px] text-[#9b2c2c] font-medium">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{scene.anomalyCue}</span>
                </div>

                <p className="text-[15px] font-bold text-stone-900">
                  {scene.prompt}
                </p>

                <div className="space-y-2.5">
                  {scene.choices.map((choice) => {
                    const active = pickedId === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleSelectSceneChoice(scene.id, choice.id)}
                        className={cn(
                          "w-full text-left rounded-xl border p-4 text-[14px] leading-relaxed transition-colors duration-150",
                          active
                            ? choice.isCorrect
                              ? "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold"
                              : "border-[#9b2c2c] bg-[#fdf3f3] text-[#9b2c2c] font-medium"
                            : "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f]"
                        )}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>

                {pickedChoice && (
                  <div
                    className={cn(
                      "rounded-xl border px-4 py-3.5 space-y-1 text-[14px]",
                      pickedChoice.isCorrect
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                        : "border-[#9b2c2c]/30 bg-[#fdf3f3] text-[#9b2c2c]"
                    )}
                  >
                    <p className="font-semibold">{pickedChoice.response}</p>
                    <p className="text-[13px] opacity-90">
                      비망록 기록: {pickedChoice.knowledgePoint}
                    </p>
                  </div>
                )}
              </article>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage("guidelines")}
              className="h-10 rounded-xl bg-white"
            >
              지침서 다시 보기
            </Button>

            <Button
              type="button"
              onClick={() => {
                if (allFieldSolved || stepProgress.fieldCleared) {
                  onStepUpdate({ fieldCleared: true });
                }
                setStage("drill");
              }}
              disabled={!allFieldSolved && !stepProgress.fieldCleared}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              <span>3단계 격리 프로토콜 시작</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {stage === "drill" && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-6">
          <CaseDrillRunner
            drill={caseFile.drill}
            completed={stepProgress.drillCleared}
            onComplete={() => onStepUpdate({ drillCleared: true })}
          />

          <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStage("field")}
              className="h-10 rounded-xl bg-white"
            >
              이전: 현장 탐사
            </Button>
            <Button
              type="button"
              onClick={() => setStage("seal")}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-6 font-semibold hover:bg-[#162c49]"
            >
              <span>4단계 현장 봉인 심사 보기</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </section>
      )}

      {stage === "seal" && (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-7 space-y-6">
          <div className="border-b border-stone-200 pb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#1e3a5f]" />
              <h3 className="font-serif text-xl font-bold text-stone-900">
                현장 봉인 심사 ({caseFile.questions.length}문항)
              </h3>
            </div>
            <span className="text-[13px] font-semibold text-stone-600 tabular-nums">
              통과 기준: {sealPassThreshold}문항 이상 정답
            </span>
          </div>

          <div className="space-y-5">
            {caseFile.questions.map((q, idx) => {
              const picked = quizAnswers[q.id];
              const isCorrect = picked === q.correctIndex;
              return (
                <article
                  key={q.id}
                  className="rounded-xl border border-stone-200 p-4 sm:p-5 space-y-3"
                >
                  <p className="text-[15px] font-bold text-stone-900 leading-snug">
                    <span className="text-[#1e3a5f] tabular-nums mr-1.5">
                      Q{idx + 1}.
                    </span>
                    {q.prompt}
                  </p>

                  {q.sourceQuote && (
                    <blockquote className="rounded-lg border-l-4 border-[#1e3a5f] bg-[#f7f7f5] px-4 py-2.5 text-[14px] leading-relaxed text-stone-700 font-serif">
                      {q.sourceQuote}
                    </blockquote>
                  )}

                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const chosen = picked === optIdx;
                      const showRight = quizSubmitted && optIdx === q.correctIndex;
                      const showWrong = quizSubmitted && chosen && !isCorrect;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() =>
                            setQuizAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={cn(
                            "w-full text-left rounded-xl border px-4 py-3 text-[14px] transition-colors duration-150",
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

                  {quizSubmitted && (
                    <p
                      className={cn(
                        "rounded-lg px-3.5 py-2.5 text-[13px] font-medium",
                        isCorrect
                          ? "bg-emerald-50 text-emerald-900"
                          : "bg-[#fdf3f3] text-[#9b2c2c]"
                      )}
                    >
                      {isCorrect ? "[정답] " : "[오답 · 재격리 보관함 등록] "}
                      {q.explanation}
                    </p>
                  )}
                </article>
              );
            })}
          </div>

          {!quizSubmitted ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-[13px] text-stone-500 tabular-nums">
                응답 완료 {Object.keys(quizAnswers).length} /{" "}
                {caseFile.questions.length}
              </p>
              <Button
                type="button"
                disabled={
                  Object.keys(quizAnswers).length < caseFile.questions.length
                }
                onClick={handleSubmitSealExam}
                className="h-11 rounded-xl bg-[#9b2c2c] text-white px-6 font-semibold hover:bg-[#7f2323]"
              >
                <Stamp className="h-4 w-4" />
                <span>봉인 심사 판정 받기</span>
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "rounded-2xl border p-5 space-y-4",
                passedThisRun
                  ? "border-emerald-300 bg-emerald-50"
                  : "border-[#9b2c2c]/40 bg-[#fdf3f3]"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-serif text-xl font-bold text-stone-900 tabular-nums">
                    심사 결과: {sealScore} / {caseFile.questions.length} 문항 정답
                  </h4>
                  <p className="text-[14px] text-stone-700 mt-1">
                    {passedThisRun
                      ? `${caseFile.sealName}이 발급되어 사건 현장이 완전히 봉인되었습니다`
                      : `봉인 기준(${sealPassThreshold}문항)에 조금 못 미쳤습니다. 틀린 문항은 재격리 오답실에 보관되었으며 다시 도전할 수 있습니다`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRetrySealExam}
                    className="h-10 rounded-xl bg-white"
                  >
                    다시 심사 보기
                  </Button>
                  <Button
                    type="button"
                    onClick={onBack}
                    className="h-10 rounded-xl bg-[#1e3a5f] text-white hover:bg-[#162c49]"
                  >
                    <BookOpenCheck className="h-4 w-4" />
                    <span>본부 목록으로</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
