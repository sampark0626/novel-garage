"use client";

import Image from "next/image";
import { PenLine } from "lucide-react";
import { SENIOR_CAST } from "@/lib/study/social-portraits";
import type { MarginBanterNote } from "@/lib/study/social-types";
import { cn } from "@/lib/utils";

const INK_STYLES: Record<
  MarginBanterNote["inkColor"],
  { card: string; text: string; replyBg: string }
> = {
  navy: {
    card: "border-[#1e3a5f]/30 bg-[#f7f9fc]",
    text: "text-[#1e3a5f]",
    replyBg: "border-[#1e3a5f]/20 bg-white/85",
  },
  crimson: {
    card: "border-[#9b2c2c]/30 bg-[#fdf7f7]",
    text: "text-[#9b2c2c]",
    replyBg: "border-[#9b2c2c]/20 bg-white/85",
  },
  emerald: {
    card: "border-emerald-300 bg-emerald-50/55",
    text: "text-emerald-950",
    replyBg: "border-emerald-200 bg-white/85",
  },
  amber: {
    card: "border-amber-300 bg-amber-50/65",
    text: "text-amber-950",
    replyBg: "border-amber-200 bg-white/85",
  },
};

export function SeniorMarginNotes({ notes }: { notes: MarginBanterNote[] }) {
  if (!notes || notes.length === 0) return null;

  return (
    <div className="space-y-3 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[14px] font-bold text-stone-900">
          <PenLine className="h-4 w-4 text-[#1e3a5f]" />
          <span>선배들의 여백 손글씨 메모 · 사적인 낙서</span>
        </p>
        <span className="text-[13px] font-medium text-stone-500">
          공식 보고서 여백에 몰래 적어 둔 선배들의 수다와 암기 팁
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {notes.map((item, idx) => {
          const style = INK_STYLES[item.inkColor];
          const writer = SENIOR_CAST[item.writerKey];
          const replier = item.replyKey ? SENIOR_CAST[item.replyKey] : null;
          return (
            <div
              key={`${item.writerKey}-${idx}`}
              className={cn(
                "relative rounded-2xl border p-4 shadow-xs space-y-2.5",
                idx % 2 === 0 ? "md:-rotate-[0.6deg]" : "md:rotate-[0.6deg]",
                style.card
              )}
            >
              {/* Masking tape corner visual accent */}
              <div
                aria-hidden="true"
                className="mx-auto -mt-6 mb-1 h-3 w-16 rounded-xs bg-amber-200/70 border border-amber-300/60"
              />

              <div className="flex items-start gap-2.5">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-stone-300 bg-white">
                  <Image
                    src={writer.avatarSrc}
                    alt={item.writerName}
                    width={36}
                    height={36}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[13px] font-bold text-stone-700">
                    {item.writerName}의 손글씨
                  </p>
                  <p
                    className={cn(
                      "font-[family-name:var(--font-handwriting)] text-[19px] leading-snug [word-break:keep-all]",
                      style.text
                    )}
                  >
                    &ldquo;{item.note}&rdquo;
                  </p>
                </div>
              </div>

              {item.replyText && item.replyName && replier && (
                <div
                  className={cn(
                    "ml-4 sm:ml-6 rounded-xl border px-3 py-2.5 flex items-start gap-2",
                    style.replyBg
                  )}
                >
                  <div className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-stone-300 bg-white mt-0.5">
                    <Image
                      src={replier.avatarSrc}
                      alt={item.replyName}
                      width={28}
                      height={28}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[13px] font-bold text-stone-700 mr-1.5">
                      ↳ {item.replyName}:
                    </span>
                    <span className="font-[family-name:var(--font-handwriting)] text-[18px] leading-snug text-stone-800 [word-break:keep-all]">
                      {item.replyText}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
