/**
 * 원고지 변환 엔진
 *
 * 가로쓰기 원고지 쓰는 법(초·중등 국어 교과서 기준)에 맞춰 본문을 한 칸씩
 * 배치하고, 200자·400자 원고지 매수를 계산합니다. 화면 렌더링과 무관한 순수
 * 함수만 두어 집필실·원고지 변환실 어디서든 같은 결과를 얻도록 합니다.
 */

export type ManuscriptFormatId = "200" | "400";

export interface ManuscriptFormat {
  id: ManuscriptFormatId;
  label: string;
  shortLabel: string;
  gridLabel: string;
  cols: number;
  rows: number;
  /** 인쇄용 실제 크기(mm). 200자는 A4 가로, 400자는 A4 세로에 맞춥니다. */
  page: {
    width: number;
    height: number;
    cell: number;
    gap: number;
    orientation: "landscape" | "portrait";
  };
}

export const MANUSCRIPT_COLS = 20;

export const MANUSCRIPT_FORMATS: Record<ManuscriptFormatId, ManuscriptFormat> = {
  "200": {
    id: "200",
    label: "200자 원고지",
    shortLabel: "200자",
    gridLabel: "20×10",
    cols: MANUSCRIPT_COLS,
    rows: 10,
    page: {
      width: 297,
      height: 210,
      cell: 11,
      gap: 5.5,
      orientation: "landscape",
    },
  },
  "400": {
    id: "400",
    label: "400자 원고지",
    shortLabel: "400자",
    gridLabel: "20×20",
    cols: MANUSCRIPT_COLS,
    rows: 20,
    page: {
      width: 210,
      height: 297,
      cell: 8.5,
      gap: 3.4,
      orientation: "portrait",
    },
  },
};

/**
 * 칸에 들어가는 내용의 종류. 렌더러는 이 값으로 칸 안의 위치를 정합니다.
 * - char: 한 칸에 한 글자 (한글·한자·로마자 대문자·괄호 등)
 * - pair: 아라비아 숫자·로마자 소문자 두 자
 * - low: 마침표·쉼표 (칸의 왼쪽 아래)
 * - mid: 물음표·느낌표·쌍점 등 (칸의 가운데)
 * - quote-open / quote-close: 여는 따옴표(오른쪽 위) / 닫는 따옴표(왼쪽 위)
 * - ellipsis: 줄임표 한 칸(세 점)
 * - combo: 마침표·물음표 등과 닫는 따옴표를 한 칸에 함께 쓴 것
 */
export type ManuscriptCellKind =
  | "char"
  | "pair"
  | "low"
  | "mid"
  | "quote-open"
  | "quote-close"
  | "ellipsis"
  | "combo";

export interface ManuscriptCell {
  text: string;
  kind: ManuscriptCellKind;
  /** 줄의 첫 칸에 올 수 없는 부호 (앞 줄 끝 칸 밖 여백에 씁니다) */
  closing?: boolean;
  /** 줄의 마지막 칸에 홀로 두지 않는 부호 (다음 줄로 넘깁니다) */
  opening?: boolean;
}

export type ManuscriptLineRole = "blank" | "title" | "meta" | "body" | "scene";

export interface ManuscriptLine {
  cells: Array<ManuscriptCell | null>;
  /** 줄 끝 칸을 넘친 문장부호 (원고지 오른쪽 여백에 씁니다) */
  overflow: ManuscriptCell | null;
  role: ManuscriptLineRole;
}

export interface ManuscriptInput {
  title?: string;
  affiliation?: string;
  author?: string;
  body: string;
}

export interface ManuscriptOptions {
  cols?: number;
  /** 제목·소속·이름을 원고 첫머리에 씁니다. */
  showHeader?: boolean;
  /** 문단 사이 빈 줄을 원고지에서도 한 줄 비워 둡니다. */
  keepBlankLines?: boolean;
}

export interface ManuscriptStats {
  totalLines: number;
  headerLines: number;
  bodyLines: number;
  paragraphs: number;
  usedCells: number;
  charsWithSpaces: number;
  charsNoSpaces: number;
}

export interface ManuscriptLayout {
  cols: number;
  lines: ManuscriptLine[];
  stats: ManuscriptStats;
}

const OPEN_QUOTES = new Set(["“", "‘"]);
const CLOSE_QUOTES = new Set(["”", "’"]);
const OPEN_BRACKETS = new Set(["(", "[", "{", "「", "『", "《", "〈", "【"]);
const CLOSE_BRACKETS = new Set([")", "]", "}", "」", "』", "》", "〉", "】"]);
const LOW_MARKS = new Set([".", ","]);
const MID_CLOSING_MARKS = new Set(["?", "!", ":", ";", "·"]);

const DIALOGUE_OPENER = /^[“‘「『]/;
const SCENE_BREAK = /^(?:[*＊✦✧◆◇○●※]\s*){3,}$/;

const isDigit = (ch: string) => ch >= "0" && ch <= "9";
const isLowerLatin = (ch: string) => ch >= "a" && ch <= "z";

/** 줄바꿈·공백·줄임표·전각 부호를 원고지에 쓰기 좋은 형태로 맞춥니다. */
export function normalizeManuscriptText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\t  - 　]/g, " ")
    .replace(/[​﻿]/g, "")
    .replace(/[．。]/g, ".")
    .replace(/[，、]/g, ",")
    .replace(/？/g, "?")
    .replace(/！/g, "!")
    .replace(/⋯/g, "…")
    .replace(/(?:\.{3,}|…+)/g, "……");
}

/** 곧은 따옴표(" ')를 원고지용 둥근 따옴표(“ ” ‘ ’)로 바꿉니다. */
function curlStraightQuotes(text: string): string {
  let out = "";
  for (const ch of text) {
    if (ch === '"' || ch === "'") {
      const prev = out.slice(-1);
      const opening = prev === "" || /[\s([{「『《〈“‘—–-]/.test(prev);
      if (ch === '"') {
        out += opening ? "“" : "”";
      } else {
        out += opening ? "‘" : "’";
      }
    } else {
      out += ch;
    }
  }
  return out;
}

type Token = { space: true } | { space: false; cell: ManuscriptCell };

function tokenize(text: string): Token[] {
  const chars = Array.from(text);
  const tokens: Token[] = [];
  let skipNextSpace = false;

  const push = (cell: ManuscriptCell) => {
    tokens.push({ space: false, cell });
  };

  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];

    if (ch === " " || ch === "\n") {
      const last = tokens[tokens.length - 1];
      if (!skipNextSpace && last && !last.space) {
        tokens.push({ space: true });
      }
      i += 1;
      continue;
    }
    skipNextSpace = false;

    // 아라비아 숫자·로마자 소문자는 한 칸에 두 자씩
    if (isDigit(ch) || isLowerLatin(ch)) {
      const test = isDigit(ch) ? isDigit : isLowerLatin;
      let j = i;
      while (j < chars.length && test(chars[j])) j += 1;
      for (let k = i; k < j; k += 2) {
        const chunk = chars.slice(k, Math.min(k + 2, j)).join("");
        push({ text: chunk, kind: chunk.length === 2 ? "pair" : "char" });
      }
      i = j;
      continue;
    }

    if (LOW_MARKS.has(ch) || ch === "?" || ch === "!") {
      const next = chars[i + 1];
      // 문장부호와 닫는 따옴표는 한 칸에 함께 씁니다.
      if (next !== undefined && CLOSE_QUOTES.has(next)) {
        push({ text: ch + next, kind: "combo", closing: true });
        i += 2;
        continue;
      }
      const low = LOW_MARKS.has(ch);
      push({ text: ch, kind: low ? "low" : "mid", closing: true });
      // 마침표·쉼표 다음 칸은 비우지 않습니다. (물음표·느낌표 다음은 한 칸 비움)
      if (low) skipNextSpace = true;
      i += 1;
      continue;
    }

    if (ch === "…") {
      push({ text: ch, kind: "ellipsis" });
    } else if (MID_CLOSING_MARKS.has(ch)) {
      push({ text: ch, kind: "mid", closing: true });
    } else if (OPEN_QUOTES.has(ch)) {
      push({ text: ch, kind: "quote-open", opening: true });
    } else if (CLOSE_QUOTES.has(ch)) {
      push({ text: ch, kind: "quote-close", closing: true });
    } else if (OPEN_BRACKETS.has(ch)) {
      push({ text: ch, kind: "char", opening: true });
    } else if (CLOSE_BRACKETS.has(ch)) {
      push({ text: ch, kind: "char", closing: true });
    } else {
      push({ text: ch, kind: "char" });
    }
    i += 1;
  }

  while (tokens.length > 0 && tokens[tokens.length - 1].space) tokens.pop();
  return tokens;
}

function emptyLine(cols: number, role: ManuscriptLineRole): ManuscriptLine {
  return { cells: new Array<ManuscriptCell | null>(cols).fill(null), overflow: null, role };
}

/**
 * 문단 하나를 줄 단위로 배치합니다.
 * - 첫 줄은 첫 칸을 비우고(들여쓰기) 둘째 칸부터 씁니다.
 * - 대화 글은 둘째 줄 이후에도 첫 칸을 비웁니다.
 * - 줄 첫머리에 오는 띄어쓰기 빈칸은 두지 않습니다.
 * - 줄 첫 칸에 와야 할 문장부호는 앞 줄 끝 칸 밖에 씁니다.
 */
function layoutParagraph(
  tokens: Token[],
  cols: number,
  firstIndent: number,
  continuationIndent: number
): ManuscriptLine[] {
  const out: ManuscriptLine[] = [];
  let line = emptyLine(cols, "body");
  let col = firstIndent;
  let lineHasContent = false;

  const breakLine = () => {
    out.push(line);
    line = emptyLine(cols, "body");
    col = continuationIndent;
    lineHasContent = false;
  };

  for (let t = 0; t < tokens.length; t += 1) {
    const token = tokens[t];

    if (token.space) {
      if (col >= cols) {
        breakLine();
        continue;
      }
      if (!lineHasContent && out.length > 0) continue;
      col += 1;
      continue;
    }

    const { cell } = token;
    if (col >= cols) {
      if (cell.closing && !line.overflow) {
        line.overflow = cell;
        continue;
      }
      breakLine();
    } else if (cell.opening && col === cols - 1 && t < tokens.length - 1) {
      breakLine();
    }

    line.cells[col] = cell;
    col += 1;
    lineHasContent = true;
  }

  out.push(line);
  return out;
}

function cellsOf(text: string): Array<ManuscriptCell | null> {
  return tokenize(curlStraightQuotes(normalizeManuscriptText(text).trim())).map(
    (token) => (token.space ? null : token.cell)
  );
}

/** 띄어쓰기 단위로 줄을 나눕니다. 한 줄보다 긴 낱말만 중간에서 자릅니다. */
function wrapByWords(
  cells: Array<ManuscriptCell | null>,
  width: number
): Array<Array<ManuscriptCell | null>> {
  const words: ManuscriptCell[][] = [];
  let word: ManuscriptCell[] = [];
  for (const cell of cells) {
    if (cell === null) {
      if (word.length > 0) words.push(word);
      word = [];
    } else {
      word.push(cell);
    }
  }
  if (word.length > 0) words.push(word);

  const lines: Array<Array<ManuscriptCell | null>> = [];
  let line: Array<ManuscriptCell | null> = [];
  for (let rest of words) {
    while (rest.length > width) {
      if (line.length > 0) lines.push(line);
      line = [];
      lines.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
    const needed = line.length === 0 ? rest.length : line.length + 1 + rest.length;
    if (needed > width) {
      lines.push(line);
      line = [...rest];
    } else {
      if (line.length > 0) line.push(null);
      line.push(...rest);
    }
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

/** 제목(가운데)·소속/이름(오른쪽 끝 두 칸 비움)을 정렬해 배치합니다. */
function placeAligned(
  cells: Array<ManuscriptCell | null>,
  cols: number,
  align: "center" | "right",
  role: ManuscriptLineRole
): ManuscriptLine[] {
  const rightPadding = 2;
  const chunks = wrapByWords(cells, cols - 2);

  return chunks.map((chunk) => {
    const line = emptyLine(cols, role);
    const start =
      align === "center"
        ? Math.floor((cols - chunk.length) / 2)
        : cols - rightPadding - chunk.length;
    chunk.forEach((cell, k) => {
      line.cells[start + k] = cell;
    });
    return line;
  });
}

function sceneBreakLine(cols: number): ManuscriptLine {
  const line = emptyLine(cols, "scene");
  const start = Math.floor((cols - 5) / 2);
  for (let k = 0; k < 3; k += 1) {
    line.cells[start + k * 2] = { text: "*", kind: "mid" };
  }
  return line;
}

export function layoutManuscript(
  input: ManuscriptInput,
  options: ManuscriptOptions = {}
): ManuscriptLayout {
  const cols = options.cols ?? MANUSCRIPT_COLS;
  const showHeader = options.showHeader ?? true;
  const lines: ManuscriptLine[] = [];

  const title = input.title?.trim() ?? "";
  const metas = [input.affiliation, input.author]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean);

  // 첫 줄 비우기 → 제목(가운데) → 한 줄 비우기 → 소속·이름(오른쪽) → 한 줄 비우기 → 본문
  if (showHeader && (title || metas.length > 0)) {
    lines.push(emptyLine(cols, "blank"));
    if (title) {
      lines.push(...placeAligned(cellsOf(title), cols, "center", "title"));
      lines.push(emptyLine(cols, "blank"));
    }
    if (metas.length > 0) {
      for (const meta of metas) {
        lines.push(...placeAligned(cellsOf(meta), cols, "right", "meta"));
      }
      lines.push(emptyLine(cols, "blank"));
    }
  }
  const headerLines = lines.length;

  let paragraphs = 0;
  let pendingBlank = false;
  const body = normalizeManuscriptText(input.body);

  for (const rawLine of body.split("\n")) {
    const text = rawLine.replace(/ {2,}/g, " ").trim();
    if (!text) {
      if (lines.length > headerLines) pendingBlank = true;
      continue;
    }
    if (pendingBlank && options.keepBlankLines) {
      lines.push(emptyLine(cols, "blank"));
    }
    pendingBlank = false;

    if (SCENE_BREAK.test(text)) {
      lines.push(sceneBreakLine(cols));
      continue;
    }

    const curled = curlStraightQuotes(text);
    const isDialogue = DIALOGUE_OPENER.test(curled);
    lines.push(...layoutParagraph(tokenize(curled), cols, 1, isDialogue ? 1 : 0));
    paragraphs += 1;
  }

  while (lines.length > 0 && lines[lines.length - 1].role === "blank") {
    lines.pop();
  }

  let usedCells = 0;
  for (const line of lines) {
    for (const cell of line.cells) if (cell) usedCells += 1;
    if (line.overflow) usedCells += 1;
  }

  const flat = input.body.replace(/\r?\n/g, "");

  return {
    cols,
    lines,
    stats: {
      totalLines: lines.length,
      headerLines: Math.min(headerLines, lines.length),
      bodyLines: Math.max(0, lines.length - headerLines),
      paragraphs,
      usedCells,
      charsWithSpaces: flat.length,
      charsNoSpaces: flat.replace(/\s/g, "").length,
    },
  };
}

export function paginateManuscript(
  lines: ManuscriptLine[],
  rows: number
): ManuscriptLine[][] {
  const pages: ManuscriptLine[][] = [];
  for (let i = 0; i < lines.length; i += rows) {
    pages.push(lines.slice(i, i + rows));
  }
  return pages;
}

export function countManuscriptPages(totalLines: number, rows: number): number {
  return totalLines === 0 ? 0 : Math.ceil(totalLines / rows);
}

export interface ManuscriptPageCount {
  pages: number;
  lastPageLines: number;
  rows: number;
}

export function getPageCount(
  layout: ManuscriptLayout,
  format: ManuscriptFormat
): ManuscriptPageCount {
  const pages = countManuscriptPages(layout.stats.totalLines, format.rows);
  const lastPageLines =
    pages === 0 ? 0 : layout.stats.totalLines - (pages - 1) * format.rows;
  return { pages, lastPageLines, rows: format.rows };
}

export type PageTargetStatus = "none" | "under" | "within" | "over";

export interface PageTarget {
  min: number | null;
  max: number | null;
  formatId: ManuscriptFormatId;
  /** 프리셋과 일치할 때 게이지에 보여 줄 기준 이름 (예: "사계절문학상") */
  label?: string | null;
}

export function evaluatePageTarget(
  pages: number,
  target: PageTarget
): { status: PageTargetStatus; diff: number } {
  const { min, max } = target;
  if (min === null && max === null) return { status: "none", diff: 0 };
  if (min !== null && pages < min) return { status: "under", diff: min - pages };
  if (max !== null && pages > max) return { status: "over", diff: pages - max };
  return { status: "within", diff: 0 };
}

/** 공모 요강에서 자주 보이는 분량 예시 (200자 원고지 기준) */
export const PAGE_TARGET_PRESETS: readonly {
  label: string;
  min: number;
  max: number;
}[] = [
  { label: "수필", min: 15, max: 20 },
  { label: "콩트·엽편", min: 20, max: 30 },
  { label: "동화", min: 30, max: 50 },
  { label: "단편소설", min: 70, max: 80 },
];

/** 요강의 "N매 내외"를 게이지용 범위로 바꿀 때 쓰는 여유 폭 (±10%) */
export const AROUND_TOLERANCE = 0.1;

function aroundRange(nominal: number): { min: number; max: number } {
  return {
    min: Math.round(nominal * (1 - AROUND_TOLERANCE)),
    max: Math.round(nominal * (1 + AROUND_TOLERANCE)),
  };
}

export interface ContestTargetPreset {
  id: string;
  /** 공모전 이름 */
  name: string;
  /** 칩에 함께 보이는 짧은 갈래 */
  genre: string;
  /** 요강에 적힌 매수 ("N매 내외"의 N) */
  nominal: number;
  /** 게이지에 쓰는 범위 (nominal ±10%) */
  min: number;
  max: number;
  /** 근거가 된 요강 회차 */
  edition: string;
  /** 요강의 분량 조건 요약 */
  rule: string;
}

/**
 * 공모전 요강 프리셋 (200자 원고지 기준).
 * 요강은 회차마다 바뀔 수 있으므로 근거 회차를 함께 적어 둡니다.
 */
export const CONTEST_TARGET_PRESETS: readonly ContestTargetPreset[] = [
  {
    id: "sakyejul-literature",
    name: "사계절문학상",
    genre: "청소년 장편",
    nominal: 500,
    ...aroundRange(500),
    edition: "제25회(2026) 요강",
    rule: "단행본 한 권 분량의 청소년 장편소설 또는 소설집, 원고지 500매 내외",
  },
  {
    id: "sakyejul-children",
    name: "사계절어린이문학상",
    genre: "동화",
    nominal: 300,
    ...aroundRange(300),
    edition: "제7회(2026) 요강",
    rule: "단행본 한 권 분량의 동화 또는 동화집(저학년·고학년 구분 없음), 원고지 300매 내외",
  },
];

/** 원고지 변환에 적용하는 규칙 (화면 안내용) */
export const MANUSCRIPT_RULES: readonly { title: string; detail: string }[] = [
  {
    title: "제목과 이름",
    detail:
      "첫 줄은 비우고 둘째 줄 가운데에 제목을 씁니다. 한 줄 띄운 뒤 소속·이름은 오른쪽 끝 두 칸을 비우고 씁니다.",
  },
  {
    title: "문단 첫 칸 비우기",
    detail:
      "문단을 시작할 때는 첫 칸을 비웁니다. 원고지에서는 빈 줄 대신 줄 바꿈과 들여쓰기로 문단을 나눕니다.",
  },
  {
    title: "대화 글",
    detail:
      "따옴표로 시작하는 대화는 줄을 바꿔 첫 칸을 비우고, 두 줄 이상 이어지면 둘째 줄도 첫 칸을 비웁니다.",
  },
  {
    title: "숫자·로마자 소문자",
    detail: "아라비아 숫자와 로마자 소문자는 한 칸에 두 자씩 씁니다.",
  },
  {
    title: "문장부호",
    detail:
      "마침표·쉼표는 칸의 왼쪽 아래에 쓰고 다음 칸을 비우지 않습니다. 물음표·느낌표 다음에는 한 칸을 비웁니다.",
  },
  {
    title: "따옴표와 줄임표",
    detail:
      "여는 따옴표는 칸의 오른쪽 위, 닫는 따옴표는 왼쪽 위에 씁니다. 마침표와 닫는 따옴표는 한 칸에 함께 쓰고, 줄임표(……)는 두 칸에 나눠 씁니다.",
  },
  {
    title: "줄 끝과 줄 첫머리",
    detail:
      "줄 첫 칸에는 띄어쓰기 빈칸을 두지 않습니다. 줄 끝에서 문장부호가 넘치면 다음 줄로 넘기지 않고 칸 밖 여백에 씁니다.",
  },
];
