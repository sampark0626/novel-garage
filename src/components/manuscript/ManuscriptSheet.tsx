"use client";

import { memo, type ReactNode } from "react";
import type {
  ManuscriptCell,
  ManuscriptFormat,
  ManuscriptLine,
} from "@/lib/manuscript";

export type ManuscriptInk = "navy" | "vermilion";
export type ManuscriptTypeface = "serif" | "hand";

export const MANUSCRIPT_INKS: Record<
  ManuscriptInk,
  { label: string; title: string; line: string; swatch: string }
> = {
  navy: {
    label: "남색",
    title: "집필실 색에 맞춘 남색 격자",
    line: "#1e3a5f",
    swatch: "bg-[#1e3a5f]",
  },
  vermilion: {
    label: "주황",
    title: "전통 원고지 색의 주황 격자",
    line: "#c2410c",
    swatch: "bg-[#c2410c]",
  },
};

export const MANUSCRIPT_TYPEFACES: Record<
  ManuscriptTypeface,
  { label: string; family: string; scale: number; previewClass: string }
> = {
  serif: {
    label: "명조",
    family: "var(--font-noto-serif-kr), 'Noto Serif KR', serif",
    scale: 1,
    previewClass: "font-serif",
  },
  hand: {
    label: "손글씨",
    family: "var(--font-gaegu), 'Gaegu', var(--font-noto-sans-kr), cursive",
    scale: 1.2,
    previewClass: "font-handwriting",
  },
};

const TEXT_COLOR = "#1c1917";
const FOOTER_FAMILY = "var(--font-noto-sans-kr), 'Noto Sans KR', sans-serif";

interface ManuscriptSheetProps {
  format: ManuscriptFormat;
  lines: ManuscriptLine[];
  pageNumber: number;
  totalPages: number;
  footerTitle?: string;
  ink: ManuscriptInk;
  typeface: ManuscriptTypeface;
  /** 인쇄용: 실제 mm 크기로 그립니다. */
  printSize?: boolean;
  className?: string;
}

function renderCell(
  cell: ManuscriptCell,
  left: number,
  top: number,
  size: number,
  scale: number,
  key: string
): ReactNode {
  const fs = size * 0.64 * scale;
  const cx = left + size / 2;
  const cy = top + size / 2;

  switch (cell.kind) {
    case "pair":
      return (
        <text
          key={key}
          x={cx}
          y={cy}
          fontSize={size * 0.5 * scale}
          textAnchor="middle"
          dominantBaseline="central"
          letterSpacing={-size * 0.01}
        >
          {cell.text}
        </text>
      );
    case "low":
      return (
        <text
          key={key}
          x={left + size * 0.28}
          y={top + size * 0.8}
          fontSize={fs}
          textAnchor="middle"
        >
          {cell.text}
        </text>
      );
    case "quote-open":
      return (
        <text
          key={key}
          x={left + size * 0.7}
          y={top + size * 0.68}
          fontSize={fs}
          textAnchor="middle"
        >
          {cell.text}
        </text>
      );
    case "quote-close":
      return (
        <text
          key={key}
          x={left + size * 0.3}
          y={top + size * 0.68}
          fontSize={fs}
          textAnchor="middle"
        >
          {cell.text}
        </text>
      );
    case "ellipsis":
      return (
        <text
          key={key}
          x={cx}
          y={cy}
          fontSize={fs}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {cell.text}
        </text>
      );
    case "combo": {
      const mark = cell.text.slice(0, 1);
      const quote = cell.text.slice(1);
      const lowMark = mark === "." || mark === ",";
      return (
        <g key={key}>
          {lowMark ? (
            <text
              x={left + size * 0.26}
              y={top + size * 0.8}
              fontSize={fs}
              textAnchor="middle"
            >
              {mark}
            </text>
          ) : (
            <text
              x={left + size * 0.36}
              y={cy}
              fontSize={size * 0.54 * scale}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {mark}
            </text>
          )}
          <text
            x={left + size * 0.74}
            y={top + size * 0.68}
            fontSize={fs}
            textAnchor="middle"
          >
            {quote}
          </text>
        </g>
      );
    }
    case "mid":
      if (cell.text === "*") {
        // 별표는 글자 위쪽에 붙은 모양이라 칸 가운데로 내려 씁니다.
        return (
          <text
            key={key}
            x={cx}
            y={cy + size * 0.18}
            fontSize={fs}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {cell.text}
          </text>
        );
      }
      return (
        <text
          key={key}
          x={cx}
          y={cy}
          fontSize={size * 0.6 * scale}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {cell.text}
        </text>
      );
    case "char":
    default:
      return (
        <text
          key={key}
          x={cx}
          y={cy}
          fontSize={fs}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {cell.text}
        </text>
      );
  }
}

function ManuscriptSheetBase({
  format,
  lines,
  pageNumber,
  totalPages,
  footerTitle,
  ink,
  typeface,
  printSize = false,
  className,
}: ManuscriptSheetProps) {
  const { cols, rows } = format;
  const { width, height, cell, gap } = format.page;
  const pitch = cell + gap;
  const gridW = cols * cell;
  const gridH = rows * pitch + gap;
  const x0 = (width - gridW) / 2;
  const y0 = (height - gridH) / 2 - gap * 0.4;
  const color = MANUSCRIPT_INKS[ink].line;
  const face = MANUSCRIPT_TYPEFACES[typeface];

  let inner = "";
  for (let r = 0; r < rows; r += 1) {
    const top = y0 + gap + r * pitch;
    inner += `M${x0} ${top}H${x0 + gridW}M${x0} ${top + cell}H${x0 + gridW}`;
    for (let c = 1; c < cols; c += 1) {
      const x = x0 + c * cell;
      inner += `M${x} ${top}V${top + cell}`;
    }
  }

  const midX = x0 + (cols / 2) * cell;
  const tick = gap * 0.5;
  const ticks = `M${midX} ${y0 - tick}V${y0}M${midX} ${y0 + gridH}V${y0 + gridH + tick}`;
  const footerY = y0 + gridH + gap + 3.2;
  const footerSize = format.id === "200" ? 3.4 : 3;
  const shortTitle =
    footerTitle && footerTitle.length > 24
      ? `${footerTitle.slice(0, 23)}…`
      : footerTitle;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={printSize ? `${width - 0.5}mm` : undefined}
      height={printSize ? `${height - 0.5}mm` : undefined}
      role="img"
      aria-label={`${format.label} ${pageNumber}쪽 / 전체 ${totalPages}쪽`}
      className={className}
      style={{ display: "block" }}
    >
      <rect x={0} y={0} width={width} height={height} fill="#ffffff" />
      <g fill="none" stroke={color} strokeLinecap="square">
        <path d={inner} strokeWidth={0.22} strokeOpacity={0.62} />
        <rect
          x={x0}
          y={y0}
          width={gridW}
          height={gridH}
          strokeWidth={0.55}
          strokeOpacity={0.85}
        />
        <path d={ticks} strokeWidth={0.4} strokeOpacity={0.85} />
      </g>

      <g fill={TEXT_COLOR} fontFamily={face.family}>
        {lines.map((line, r) => {
          const top = y0 + gap + r * pitch;
          return (
            <g key={r}>
              {line.cells.map((value, c) =>
                value
                  ? renderCell(
                      value,
                      x0 + c * cell,
                      top,
                      cell,
                      face.scale,
                      `${r}-${c}`
                    )
                  : null
              )}
              {line.overflow &&
                renderCell(
                  line.overflow,
                  x0 + gridW,
                  top,
                  cell,
                  face.scale,
                  `${r}-overflow`
                )}
            </g>
          );
        })}
      </g>

      <g fontFamily={FOOTER_FAMILY} fontSize={footerSize} fill={color}>
        <text x={x0} y={footerY} fillOpacity={0.8}>
          {`${format.label} (${format.gridLabel})${shortTitle ? ` · ${shortTitle}` : ""}`}
        </text>
        <text
          x={x0 + gridW}
          y={footerY}
          textAnchor="end"
          fillOpacity={0.9}
          fontWeight={600}
        >
          {`${pageNumber} / ${totalPages}`}
        </text>
      </g>
    </svg>
  );
}

export const ManuscriptSheet = memo(ManuscriptSheetBase);
