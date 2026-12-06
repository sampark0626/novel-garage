"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { RpgMood, RpgSpeaker } from "@/lib/study/social-portraits";
import { cn } from "@/lib/utils";

interface RpgDialogueBoxProps {
  speaker: RpgSpeaker;
  text: string;
  side?: "left" | "right";
  variant?: "light" | "dark";
  compact?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

const MOOD_FRAME_LIGHT: Record<RpgMood, string> = {
  agent: "border-[#1e3a5f]/40 bg-[#f5f8fb] text-stone-900",
  senior: "border-[#1e3a5f]/35 bg-[#fafaf8] text-stone-900",
  entity: "border-[#9b2c2c]/50 bg-[#fdf3f3]/75 text-stone-900",
  rescue: "border-sky-400/60 bg-sky-50/75 text-stone-900",
  danger: "border-[#9b2c2c] bg-[#fdf3f3] text-[#7f1d1d]",
  victory: "border-emerald-400 bg-emerald-50/80 text-emerald-950",
};

const MOOD_FRAME_DARK: Record<RpgMood, string> = {
  agent: "border-[#93c5fd]/40 bg-[#142338] text-stone-100",
  senior: "border-amber-300/35 bg-[#182230] text-stone-100",
  entity: "border-rose-400/50 bg-[#2b141a] text-rose-50",
  rescue: "border-sky-300/45 bg-[#132939] text-sky-50",
  danger: "border-rose-400 bg-[#351319] text-rose-50",
  victory: "border-emerald-400/60 bg-[#122b23] text-emerald-50",
};

const MOOD_BADGE_LIGHT: Record<RpgMood, string> = {
  agent: "bg-[#1e3a5f] text-white",
  senior: "bg-stone-800 text-white",
  entity: "bg-[#9b2c2c] text-white",
  rescue: "bg-sky-700 text-white",
  danger: "bg-[#9b2c2c] text-white",
  victory: "bg-emerald-800 text-white",
};

const MOOD_BADGE_DARK: Record<RpgMood, string> = {
  agent: "bg-[#2563eb] text-white",
  senior: "bg-amber-600 text-white",
  entity: "bg-rose-700 text-white",
  rescue: "bg-sky-600 text-white",
  danger: "bg-rose-700 text-white",
  victory: "bg-emerald-700 text-white",
};

function TypewriterLine({ text }: { text: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setShown((prev) => {
        if (prev >= text.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 18);
    return () => window.clearInterval(timer);
  }, [text]);

  const done = shown >= text.length;

  return (
    <span
      onClick={() => {
        if (!done) setShown(text.length);
      }}
      title={done ? undefined : "클릭하면 대사를 한 번에 봅니다"}
      className="cursor-pointer"
    >
      {text.slice(0, shown)}
      {done ? (
        <span
          aria-hidden="true"
          className="inline-block ml-1.5 text-[11px] opacity-80 animate-bounce"
        >
          ▼
        </span>
      ) : (
        <span aria-hidden="true" className="inline-block ml-0.5 opacity-60">
          ▌
        </span>
      )}
    </span>
  );
}

export function RpgDialogueBox({
  speaker,
  text,
  side = "left",
  variant = "light",
  compact = false,
  actionLabel,
  onAction,
}: RpgDialogueBoxProps) {
  const isDark = variant === "dark";
  const frameStyle = isDark
    ? MOOD_FRAME_DARK[speaker.mood]
    : MOOD_FRAME_LIGHT[speaker.mood];
  const badgeStyle = isDark
    ? MOOD_BADGE_DARK[speaker.mood]
    : MOOD_BADGE_LIGHT[speaker.mood];

  return (
    <div
      className={cn(
        "w-full min-w-0 max-w-full rounded-2xl border-2 p-3.5 sm:p-4 shadow-sm transition-colors duration-150",
        frameStyle
      )}
    >
      <div
        className={cn(
          "flex items-start gap-3 sm:gap-4",
          side === "right" ? "flex-row-reverse" : "flex-row"
        )}
      >
        {/* Illustrated Manga Portrait Slot */}
        <div
          className={cn(
            "relative shrink-0 overflow-hidden rounded-xl border-2 shadow-sm",
            compact ? "h-16 w-16 sm:h-20 sm:w-20" : "h-20 w-20 sm:h-24 sm:w-24",
            isDark ? "border-white/25 bg-stone-900" : "border-stone-300 bg-white"
          )}
        >
          <Image
            src={speaker.avatarSrc}
            alt={speaker.name}
            width={112}
            height={112}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Classic RPG Nameplate + Typewriter Dialogue Area */}
        <div
          className={cn(
            "min-w-0 flex-1 space-y-1.5",
            side === "right" ? "text-right" : "text-left"
          )}
        >
          <div
            className={cn(
              "flex flex-wrap items-center gap-2",
              side === "right" ? "justify-end" : "justify-start"
            )}
          >
            <span
              className={cn(
                "inline-flex items-center rounded-md px-2.5 py-0.5 text-[13px] font-bold tracking-tight",
                badgeStyle
              )}
            >
              {speaker.name}
            </span>
            <span
              className={cn(
                "text-[13px] font-medium",
                isDark ? "text-stone-300" : "text-stone-600"
              )}
            >
              {speaker.role}
            </span>
          </div>

          <p
            className={cn(
              "leading-relaxed font-medium [word-break:keep-all]",
              compact ? "text-[14px]" : "text-[15px]"
            )}
          >
            <TypewriterLine key={`${speaker.avatarSrc}-${text}`} text={text} />
          </p>

          {actionLabel && onAction && (
            <div
              className={cn(
                "pt-1 flex",
                side === "right" ? "justify-end" : "justify-start"
              )}
            >
              <button
                type="button"
                onClick={onAction}
                className={cn(
                  "rounded-lg px-3 py-1 text-[13px] font-bold transition-colors",
                  isDark
                    ? "bg-white/15 text-white hover:bg-white/25"
                    : "bg-white border border-stone-300 text-stone-800 hover:border-[#1e3a5f]"
                )}
              >
                {actionLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
