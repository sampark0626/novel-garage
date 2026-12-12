"use client";

import { CheckCircle2, CircleAlert, Info } from "lucide-react";
import {
  evaluatePageTarget,
  getPageCount,
  MANUSCRIPT_FORMATS,
  type ManuscriptFormatId,
  type ManuscriptLayout,
  type PageTarget,
} from "@/lib/manuscript";
import { cn } from "@/lib/utils";

interface ManuscriptSummaryProps {
  layout: ManuscriptLayout;
  formatId: ManuscriptFormatId;
  target?: PageTarget | null;
  className?: string;
}

export function ManuscriptSummary({
  layout,
  formatId,
  target,
  className,
}: ManuscriptSummaryProps) {
  const format = MANUSCRIPT_FORMATS[formatId];
  const otherFormat = MANUSCRIPT_FORMATS[formatId === "200" ? "400" : "200"];
  const count = getPageCount(layout, format);
  const otherCount = getPageCount(layout, otherFormat);
  const { stats } = layout;

  const targetFormat = target ? MANUSCRIPT_FORMATS[target.formatId] : null;
  const targetPages =
    target && targetFormat ? getPageCount(layout, targetFormat).pages : 0;
  const evaluation = target
    ? evaluatePageTarget(targetPages, target)
    : { status: "none" as const, diff: 0 };

  return (
    <section
      aria-label="원고지 분량"
      className={cn(
        "rounded-2xl border border-stone-200 bg-white p-4 sm:p-5 space-y-4",
        className
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <p className="text-[13px] font-semibold text-stone-500">
            {format.label} 기준 분량
          </p>
          <p className="mt-0.5 font-serif text-4xl font-bold tracking-tight text-[#1e3a5f] tabular-nums">
            {count.pages.toLocaleString()}
            <span className="ml-1 text-lg font-semibold">매</span>
          </p>
          <p className="mt-0.5 text-[12px] text-stone-500 tabular-nums">
            {count.pages > 0
              ? `마지막 장 ${count.lastPageLines}/${count.rows}줄 사용`
              : "아직 채워진 칸이 없습니다"}
          </p>
        </div>

        <dl className="grid grid-cols-3 gap-x-5 text-right">
          {[
            {
              term: `${otherFormat.shortLabel} 환산`,
              value: `${otherCount.pages.toLocaleString()}매`,
            },
            {
              term: "원고지 줄",
              value: `${stats.totalLines.toLocaleString()}줄`,
            },
            {
              term: "글자(공백 제외)",
              value: `${stats.charsNoSpaces.toLocaleString()}자`,
            },
          ].map((item) => (
            <div key={item.term} className="space-y-0.5">
              <dt className="text-[12px] font-medium text-stone-500">
                {item.term}
              </dt>
              <dd className="text-base font-bold text-stone-900 tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {target && targetFormat && evaluation.status !== "none" && (
        <TargetGauge
          pages={targetPages}
          min={target.min}
          max={target.max}
          unitLabel={targetFormat.shortLabel}
          label={target.label ?? null}
          status={evaluation.status}
          diff={evaluation.diff}
        />
      )}
    </section>
  );
}

function TargetGauge({
  pages,
  min,
  max,
  unitLabel,
  label,
  status,
  diff,
}: {
  pages: number;
  min: number | null;
  max: number | null;
  unitLabel: string;
  label: string | null;
  status: "under" | "within" | "over";
  diff: number;
}) {
  const scaleMax = Math.max(max ?? min ?? 1, pages, 1) * 1.15;
  const pct = (value: number) => `${Math.min(100, (value / scaleMax) * 100)}%`;
  const rangeLabel =
    min !== null && max !== null
      ? `${min}~${max}매`
      : min !== null
        ? `${min}매 이상`
        : `${max}매 이하`;

  const tone = {
    under: {
      bar: "bg-amber-500",
      chip: "border-amber-200 bg-amber-50 text-amber-800",
      icon: CircleAlert,
      message: `공모 기준까지 ${diff}매 더 필요해요`,
    },
    within: {
      bar: "bg-emerald-600",
      chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
      icon: CheckCircle2,
      message: "공모 기준 분량을 맞췄어요",
    },
    over: {
      bar: "bg-rose-500",
      chip: "border-rose-200 bg-rose-50 text-rose-700",
      icon: CircleAlert,
      message: `기준보다 ${diff}매 많아요 · 조금 줄여 보세요`,
    },
  }[status];
  const Icon = tone.icon;

  return (
    <div className="space-y-2 border-t border-stone-200 pt-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold",
            tone.chip
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{tone.message}</span>
        </span>
        <span className="text-[12px] font-medium text-stone-500 tabular-nums">
          {label ?? "공모"} 기준 {unitLabel} {rangeLabel} · 현재 {pages}매
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-stone-100">
        {min !== null && max !== null && (
          <div
            className="absolute inset-y-0 rounded-full bg-emerald-100"
            style={{ left: pct(min), width: `calc(${pct(max)} - ${pct(min)})` }}
          />
        )}
        <div
          className={cn("absolute inset-y-0 left-0 rounded-full", tone.bar)}
          style={{ width: pct(pages) }}
        />
        {[min, max].map((mark, i) =>
          mark !== null ? (
            <span
              key={i}
              className="absolute -top-1 h-4.5 w-0.5 rounded-full bg-stone-700/70"
              style={{ left: pct(mark) }}
            />
          ) : null
        )}
      </div>
      <p className="flex items-start gap-1 text-[11px] leading-relaxed text-stone-500">
        <Info className="mt-px h-3 w-3 shrink-0" />
        <span>
          빈칸·들여쓰기까지 원고지 규칙대로 채운 실제 매수입니다. 제출 전 공모
          요강의 분량 기준(200자/400자)을 꼭 다시 확인하세요.
        </span>
      </p>
    </div>
  );
}
