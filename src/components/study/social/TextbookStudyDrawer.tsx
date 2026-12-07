"use client";

import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSearch,
  Lightbulb,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  CaseQuestion,
  GuidelineRule,
  SocialCaseFile,
} from "@/lib/study/social-types";
import { cn } from "@/lib/utils";

/**
 * Splits a textbook paragraph around any of the provided keywords so
 * blank-memory mode can mask those exact keywords interactively.
 */
function renderMaskedBody(
  body: string,
  keywords: string[],
  maskOn: boolean,
  revealedSet: Set<string>,
  onReveal: (kw: string) => void
) {
  if (!maskOn || keywords.length === 0) {
    return <span>{body}</span>;
  }

  const cleanTerms = Array.from(
    new Set(
      keywords
        .map((k) => k.replace(/\([^)]*\)/g, "").trim())
        .filter((k) => k.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (cleanTerms.length === 0) {
    return <span>{body}</span>;
  }

  const escaped = cleanTerms.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "g");
  const parts = body.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isKw = cleanTerms.includes(part);
        if (!isKw) {
          return <span key={idx}>{part}</span>;
        }
        const revealed = revealedSet.has(part);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onReveal(part)}
            className={cn(
              "inline-flex items-center rounded-md px-1.5 py-0.5 mx-0.5 text-[13px] font-bold transition-colors",
              revealed
                ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                : "bg-[#1e3a5f] text-amber-200 border border-[#1e3a5f] hover:bg-[#162c49]"
            )}
          >
            {revealed ? part : "[ ? 눌러서 확인 ]"}
          </button>
        );
      })}
    </>
  );
}

/**
 * Matches a quiz question to the most relevant textbook guideline block.
 */
export function findMatchingGuideline(
  caseFile: SocialCaseFile,
  question: CaseQuestion
): GuidelineRule | null {
  if (caseFile.guidelines.length === 0) return null;
  const hay = `${question.conceptTitle} ${question.prompt} ${question.teachingPoint}`.toLowerCase();
  let best = caseFile.guidelines[0];
  let bestScore = -1;

  for (const rule of caseFile.guidelines) {
    let score = 0;
    for (const kw of rule.keywords) {
      const bare = kw.replace(/\([^)]*\)/g, "").trim().toLowerCase();
      if (bare.length >= 2 && hay.includes(bare)) {
        score += 3;
      }
    }
    const titleWords = rule.title.toLowerCase().split(/\s+/);
    for (const tw of titleWords) {
      if (tw.length >= 2 && hay.includes(tw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }
  return best;
}

export function FieldClueInspectorModal({
  caseFile,
  clueIndex,
  alreadyInspected,
  onMarkInspected,
  onClose,
}: {
  caseFile: SocialCaseFile;
  clueIndex: number;
  alreadyInspected: boolean;
  onMarkInspected: (clueId: string) => void;
  onClose: () => void;
}) {
  const clueId = `clue-${caseFile.id}-${clueIndex}`;
  const guidelines = caseFile.guidelines;
  const rule =
    guidelines[clueIndex % Math.max(1, guidelines.length)] ?? guidelines[0];
  const card =
    caseFile.archiveCards[
      clueIndex % Math.max(1, caseFile.archiveCards.length)
    ] ?? null;

  const [revealedKeywords, setRevealedKeywords] = useState<string[]>(() =>
    alreadyInspected && rule ? [...rule.keywords] : []
  );

  if (!rule) return null;

  const allRevealed = rule.keywords.every((k) => revealedKeywords.includes(k));

  function toggleKeyword(kw: string) {
    setRevealedKeywords((prev) =>
      prev.includes(kw) ? prev : [...prev, kw]
    );
  }

  function revealAll() {
    setRevealedKeywords([...rule.keywords]);
    onMarkInspected(clueId);
  }

  return (
    <div className="fixed inset-0 z-[70] bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-teal-600/40 bg-white p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-teal-800">
              <FileSearch className="h-4 w-4" />
              <span>
                현장 사료 돋보기 #{clueIndex + 1} · {caseFile.pageRange}
              </span>
            </p>
            <h3 className="font-serif text-xl font-bold text-stone-900">
              {rule.ruleNo} · {rule.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="사료 돋보기 닫기"
            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-stone-200 bg-[#fafaf8] p-4 space-y-2.5">
          <p className="text-[13px] font-bold text-[#1e3a5f]">
            교과서 정밀 지문 읽기
          </p>
          <p className="text-[15px] leading-relaxed text-stone-800 [word-break:keep-all]">
            {rule.body}
          </p>
        </div>

        {rule.glossary && rule.glossary.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-1.5">
            <p className="text-[13px] font-bold text-amber-950">
              사회책 핵심 낱말 풀이
            </p>
            {rule.glossary.map((g) => (
              <p key={g.term} className="text-[13px] text-stone-800">
                <strong className="text-[#9b2c2c]">{g.term}:</strong> {g.meaning}
              </p>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-bold text-teal-950">
              핵심어 빈칸 감식 (눌러서 단어를 확인하면 +15 RP 지급)
            </p>
            <button
              type="button"
              onClick={revealAll}
              className="text-[13px] font-bold text-teal-800 underline hover:text-teal-950"
            >
              모두 열기
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {rule.keywords.map((kw) => {
              const shown = revealedKeywords.includes(kw);
              return (
                <button
                  key={kw}
                  type="button"
                  onClick={() => toggleKeyword(kw)}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-[13px] font-bold transition-colors",
                    shown
                      ? "border-emerald-400 bg-white text-emerald-900"
                      : "border-teal-600 bg-teal-800 text-amber-200 hover:bg-teal-900"
                  )}
                >
                  {shown ? `✓ ${kw}` : "[ ? 눌러서 감식 ]"}
                </button>
              );
            })}
          </div>
        </div>

        {card && (
          <div className="rounded-xl border border-stone-200 bg-[#f7f7f5] p-3.5 space-y-1">
            <p className="text-[13px] font-bold text-[#1e3a5f]">
              연계 요약 카드 ({card.pageRef}) · {card.title}
            </p>
            <p className="text-[13px] text-stone-700">{card.summary}</p>
            <p className="text-[13px] font-bold text-[#9b2c2c]">
              시험 필수 포인트: {card.mustKnow}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-[13px] font-semibold text-stone-600 tabular-nums">
            감식 진행: {revealedKeywords.length}/{rule.keywords.length}
          </span>
          <Button
            type="button"
            onClick={() => {
              onMarkInspected(clueId);
              onClose();
            }}
            className="h-10 rounded-xl bg-teal-800 text-white px-5 font-bold hover:bg-teal-900"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {alreadyInspected
                ? "감식 완료됨 · 필드로 돌아가기"
                : allRevealed
                  ? "사료 감식 완료 (+15 RP 받기)"
                  : "사료 확인 완료 (+15 RP)"}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export function TextbookStudyDrawer({
  caseFile,
  inspectedClueIds,
  onClose,
}: {
  caseFile: SocialCaseFile;
  inspectedClueIds: string[];
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"notes" | "cards" | "clues">("notes");
  const [maskKeywords, setMaskKeywords] = useState(false);
  const [revealedSet, setRevealedSet] = useState<Set<string>>(() => new Set());

  function revealTerm(term: string) {
    setRevealedSet((prev) => {
      const next = new Set(prev);
      next.add(term);
      return next;
    });
  }

  return (
    <div className="fixed inset-0 z-[70] bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[#1e3a5f]/35 bg-white p-5 sm:p-6 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-3">
          <div className="space-y-0.5">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#9b2c2c]">
              <BookOpen className="h-4 w-4" />
              <span>
                교과서 꼼꼼 돋보기 · {caseFile.code} ({caseFile.pageRange})
              </span>
            </p>
            <h3 className="font-serif text-xl font-bold text-stone-900">
              {caseFile.title} 핵심 개념 정밀 학습실
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="교과서 돋보기 닫기"
            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-stone-200 bg-[#f7f7f5] p-1 gap-1">
            {[
              { key: "notes", label: `정밀 지문 (${caseFile.guidelines.length})` },
              { key: "cards", label: `요약 카드·장비 (${caseFile.archiveCards.length})` },
              { key: "clues", label: `현장 사료 (${inspectedClueIds.length}/4)` },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key as "notes" | "cards" | "clues")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[13px] font-bold transition-colors tabular-nums",
                  tab === item.key
                    ? "bg-[#1e3a5f] text-white"
                    : "text-stone-700 hover:text-stone-900"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === "notes" && (
            <button
              type="button"
              onClick={() => {
                setMaskKeywords((v) => !v);
                setRevealedSet(new Set());
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[13px] font-bold transition-colors",
                maskKeywords
                  ? "border-amber-400 bg-amber-50 text-amber-950"
                  : "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f]"
              )}
            >
              {maskKeywords ? (
                <EyeOff className="h-4 w-4 text-amber-700" />
              ) : (
                <Eye className="h-4 w-4 text-[#1e3a5f]" />
              )}
              <span>
                {maskKeywords ? "암기 테스트 ON (핵심어 가림)" : "핵심어 가리기 (암기 테스트)"}
              </span>
            </button>
          )}
        </div>

        {tab === "notes" && (
          <div className="space-y-3">
            {caseFile.guidelines.map((rule) => (
              <article
                key={rule.ruleNo}
                className="rounded-xl border border-stone-200 bg-[#fafaf8] p-4 space-y-2"
              >
                <h4 className="text-[15px] font-bold text-stone-900">
                  <span className="text-[#9b2c2c] mr-2 tabular-nums">
                    {rule.ruleNo}
                  </span>
                  <span>{rule.title}</span>
                </h4>
                <p className="text-[14px] leading-relaxed text-stone-800 [word-break:keep-all]">
                  {renderMaskedBody(
                    rule.body,
                    rule.keywords,
                    maskKeywords,
                    revealedSet,
                    revealTerm
                  )}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {rule.keywords.map((kw) => {
                    const bare = kw.replace(/\([^)]*\)/g, "").trim();
                    const revealed = !maskKeywords || revealedSet.has(kw) || revealedSet.has(bare);
                    return (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => revealTerm(kw)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-[13px] font-semibold",
                          revealed
                            ? "border-[#1e3a5f]/25 bg-white text-[#1e3a5f]"
                            : "border-[#1e3a5f] bg-[#1e3a5f] text-amber-200"
                        )}
                      >
                        {revealed ? `# ${kw}` : "# [ ? 암기 확인 ]"}
                      </button>
                    );
                  })}
                </div>
                {rule.glossary && rule.glossary.length > 0 && (
                  <div className="rounded-lg border border-stone-200 bg-white p-2.5 space-y-1 text-[13px]">
                    {rule.glossary.map((g) => (
                      <p key={g.term} className="text-stone-700">
                        <strong className="text-[#9b2c2c]">{g.term}:</strong>{" "}
                        {g.meaning}
                      </p>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {tab === "cards" && (
          <div className="space-y-3">
            {caseFile.archiveCards.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-stone-200 bg-[#f7f7f5] p-4 space-y-1.5"
              >
                <p className="text-[14px] font-bold text-[#1e3a5f]">
                  {c.pageRef} · {c.title}
                </p>
                <p className="text-[14px] text-stone-800">{c.summary}</p>
                <p className="text-[13px] font-bold text-[#9b2c2c]">
                  필수 암기: {c.mustKnow}
                </p>
              </div>
            ))}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {caseFile.fixedItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-1"
                >
                  <p className="text-[13px] font-bold text-[#9b2c2c]">
                    {item.roleLabel} · {item.pageRef}
                  </p>
                  <p className="text-[14px] font-bold text-stone-900">
                    {item.name}
                  </p>
                  <p className="text-[13px] text-stone-700">{item.examCore}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "clues" && (
          <div className="space-y-3">
            <p className="text-[14px] text-stone-700">
              넓어진 3D 유적지 곳곳에 놓인 <strong>사료 돋보기 전시대 4곳</strong>을
              직접 찾아 감식하면 문제 힌트도 얻고 각 +15 RP를 받을 수 있습니다.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((idx) => {
                const clueId = `clue-${caseFile.id}-${idx}`;
                const done = inspectedClueIds.includes(clueId);
                const g =
                  caseFile.guidelines[idx % caseFile.guidelines.length] ??
                  caseFile.guidelines[0];
                return (
                  <div
                    key={clueId}
                    className={cn(
                      "rounded-xl border p-3.5 space-y-1",
                      done
                        ? "border-emerald-300 bg-emerald-50/60"
                        : "border-stone-200 bg-white"
                    )}
                  >
                    <p className="text-[13px] font-bold text-stone-900">
                      사료 돋보기 #{idx + 1} · {done ? "감식 완료" : "미감식"}
                    </p>
                    <p className="text-[13px] text-stone-700">
                      {g ? `${g.ruleNo} · ${g.title}` : "교과서 핵심 사료"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function QuizTextbookHint({
  caseFile,
  question,
}: {
  caseFile: SocialCaseFile;
  question: CaseQuestion;
}) {
  const [open, setOpen] = useState(false);
  const rule = findMatchingGuideline(caseFile, question);
  if (!rule) return null;

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left text-[13px] font-bold text-amber-950"
      >
        <span className="inline-flex items-center gap-1.5">
          <Lightbulb className="h-4 w-4 text-amber-700 shrink-0" />
          <span>교과서 단서 힌트 보기 ({caseFile.pageRange})</span>
        </span>
        <span className="text-amber-800">{open ? "접기 ▲" : "펼치기 ▼"}</span>
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-amber-200 pt-2 text-[13px] text-stone-800">
          <p className="font-bold text-[#1e3a5f]">
            <Sparkles className="inline h-3.5 w-3.5 mr-1 text-amber-700" />
            {rule.ruleNo} · {rule.title}
          </p>
          <p className="leading-relaxed [word-break:keep-all]">{rule.body}</p>
          <p className="font-semibold text-teal-900">
            단서 키워드: {rule.keywords.join(" · ")}
          </p>
        </div>
      )}
    </div>
  );
}
