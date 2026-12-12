"use client";

import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ManuscriptSheet,
  type ManuscriptInk,
  type ManuscriptTypeface,
} from "@/components/manuscript/ManuscriptSheet";
import { Button } from "@/components/ui/button";
import {
  paginateManuscript,
  type ManuscriptFormat,
  type ManuscriptLine,
} from "@/lib/manuscript";
import { cn } from "@/lib/utils";

interface ManuscriptViewerProps {
  lines: ManuscriptLine[];
  format: ManuscriptFormat;
  ink: ManuscriptInk;
  typeface: ManuscriptTypeface;
  footerTitle?: string;
  className?: string;
}

export function ManuscriptViewer({
  lines,
  format,
  ink,
  typeface,
  footerTitle,
  className,
}: ManuscriptViewerProps) {
  const [page, setPage] = useState(0);
  const [printing, setPrinting] = useState(false);

  const pages = useMemo(() => {
    const result = paginateManuscript(lines, format.rows);
    return result.length > 0 ? result : [[]];
  }, [lines, format.rows]);

  const total = pages.length;
  const current = Math.min(page, total - 1);
  const isEmpty = lines.length === 0;

  useEffect(() => {
    if (!printing) return;
    const body = document.body;
    body.classList.add("manuscript-printing");
    let cancelled = false;

    const finish = () => {
      if (!cancelled) setPrinting(false);
    };
    window.addEventListener("afterprint", finish);

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    void fontsReady.then(() => {
      if (cancelled) return;
      window.requestAnimationFrame(() => {
        if (!cancelled) window.print();
      });
    });

    return () => {
      cancelled = true;
      window.removeEventListener("afterprint", finish);
      body.classList.remove("manuscript-printing");
    };
  }, [printing]);

  function goTo(next: number) {
    setPage(Math.max(0, Math.min(total - 1, next)));
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-stone-200 bg-white overflow-hidden",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-200 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="이전 장"
            className="rounded-lg bg-white"
          >
            <ChevronLeft />
          </Button>
          <span
            className="min-w-[4.5rem] text-center text-[13px] font-semibold text-stone-700 tabular-nums"
            aria-live="polite"
          >
            {current + 1} / {total}장
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => goTo(current + 1)}
            disabled={current >= total - 1}
            aria-label="다음 장"
            className="rounded-lg bg-white"
          >
            <ChevronRight />
          </Button>
        </div>

        {total > 2 && (
          <input
            type="range"
            min={1}
            max={total}
            value={current + 1}
            onChange={(e) => goTo(Number(e.target.value) - 1)}
            aria-label="원고지 장 이동"
            className="order-last w-full accent-[#1e3a5f] sm:order-none sm:w-auto sm:flex-1 sm:max-w-56"
          />
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPrinting(true)}
          disabled={isEmpty || printing}
          className="h-8 rounded-lg bg-white px-3 text-xs font-semibold"
        >
          <Printer className="text-[#1e3a5f]" />
          <span>인쇄 · PDF 저장</span>
        </Button>
      </div>

      <div
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            goTo(current - 1);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            goTo(current + 1);
          }
        }}
        aria-label="원고지 미리보기 (좌우 방향키로 장 넘기기)"
        className="bg-stone-100/80 p-3 outline-none focus-visible:ring-3 focus-visible:ring-[#1e3a5f]/25 sm:p-5"
      >
        <div
          className={cn(
            "relative mx-auto overflow-hidden rounded-[3px] bg-white shadow-[0_1px_2px_rgba(28,25,23,0.06),0_10px_28px_-14px_rgba(30,58,95,0.35)]",
            format.page.orientation === "portrait" && "max-w-[520px]"
          )}
        >
          <ManuscriptSheet
            format={format}
            lines={pages[current]}
            pageNumber={current + 1}
            totalPages={total}
            footerTitle={footerTitle}
            ink={ink}
            typeface={typeface}
            className="h-auto w-full"
          />
          {isEmpty && (
            <div className="absolute inset-0 flex items-center justify-center">
              <p className="rounded-xl border border-stone-200 bg-white/95 px-4 py-2.5 text-[13px] font-medium text-stone-500 shadow-xs">
                본문을 입력하면 원고지에 한 칸씩 채워집니다.
              </p>
            </div>
          )}
        </div>
        <p className="mt-2.5 text-center text-[12px] text-stone-500">
          ← → 방향키로 장을 넘길 수 있어요 · 인쇄 창에서 &lsquo;PDF로 저장&rsquo;을
          고르면 제출용 파일이 만들어집니다.
        </p>
      </div>

      {printing &&
        createPortal(
          <div className="manuscript-print-root" aria-hidden="true">
            <style>{`@page { size: ${format.page.width}mm ${format.page.height}mm; margin: 0; }`}</style>
            {pages.map((pageLines, index) => (
              <div key={index} className="manuscript-print-page">
                <ManuscriptSheet
                  format={format}
                  lines={pageLines}
                  pageNumber={index + 1}
                  totalPages={total}
                  footerTitle={footerTitle}
                  ink={ink}
                  typeface={typeface}
                  printSize
                />
              </div>
            ))}
          </div>,
          document.body
        )}
    </div>
  );
}
