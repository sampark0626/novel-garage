"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Compass,
  DoorOpen,
  Flame,
  LogOut,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CaseDrillRunner } from "@/components/study/social/CaseDrills";
import { RpgDialogueBox } from "@/components/study/social/RpgDialogueBox";
import { SeniorMarginNotes } from "@/components/study/social/SeniorMarginNotes";
import { Button } from "@/components/ui/button";
import {
  BARRIER_1_X,
  BARRIER_2_X,
  getSiteMapTheme,
  MAP_NODES,
  type SiteMapTheme,
  WORLD_H,
  WORLD_W,
} from "@/lib/study/social-map-data";
import {
  getEntitySpeaker,
  getJunseonSpeaker,
  getSeniorSpeaker,
  getTrappedSpeaker,
  type RpgSpeaker,
} from "@/lib/study/social-portraits";
import type { ExpeditionRunBundle } from "@/lib/study/social-rotation";
import { playSocialSfx } from "@/lib/study/social-sfx";
import type { CaseQuestion, SocialCaseFile } from "@/lib/study/social-types";
import { cn } from "@/lib/utils";

interface ExpeditionField2DProps {
  caseFile: SocialCaseFile;
  bundle: ExpeditionRunBundle;
  answers: Record<string, number>;
  entryRitualDone: boolean;
  entityItemActivated: boolean;
  drillDone: boolean;
  exitRitualDone: boolean;
  exitAttemptWarning: boolean;
  exitChoices: Array<{ text: string; isTrueExit: boolean }>;
  runNumber: number;
  runScore: number;
  rescuedThisRun: number;
  combo: number;
  onExecuteEntryRitual: () => void;
  onActivateEntityItem: () => void;
  onSelectOption: (q: CaseQuestion, optionIdx: number) => void;
  onDrillComplete: () => void;
  onTryExit: (isTrueExit: boolean) => void;
  onFinishRun: () => void;
  onUnlockFixedItem: (itemId: string) => void;
}

type NodeKind =
  | "seniorBoard"
  | "entryAltar"
  | "gateQuiz1"
  | "gateQuiz2"
  | "itemPedestal"
  | "entityQuiz1"
  | "entityQuiz2"
  | "drillConsole"
  | "rescue1"
  | "rescue2"
  | "portalA"
  | "portalB";

interface InteractiveNode {
  id: NodeKind;
  x: number;
  y: number;
  label: string;
  badge: string;
  zone: 1 | 2 | 3;
  unlocked: boolean;
  completed: boolean;
  isObjective: boolean;
}

type ActiveModal =
  | { kind: "seniorLog" }
  | { kind: "entryRitual" }
  | { kind: "itemPedestal" }
  | { kind: "quiz"; question: CaseQuestion; titleLabel: string; rescueMode?: boolean }
  | { kind: "drill" }
  | { kind: "portal"; portalIndex: 0 | 1 }
  | null;

interface CanvasParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface BeamProjectile {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  progress: number;
  color: string;
}

interface AmbientSpec {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  glyph: string;
}

const HANGUL_GLYPHS = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅏ", "ㅗ", "ㅎ"];

function createAmbientParticles(caseId: string): AmbientSpec[] {
  const list: AmbientSpec[] = [];
  for (let i = 0; i < 24; i++) {
    list.push({
      x: ((i * 173 + caseId.length * 41) % WORLD_W),
      y: ((i * 97 + caseId.charCodeAt(caseId.length - 1) * 19) % WORLD_H),
      vx: -14 - (i % 4) * 5,
      vy: 16 + (i % 5) * 6,
      size: 3 + (i % 3) * 1.5,
      phase: i * 0.6,
      glyph: HANGUL_GLYPHS[i % HANGUL_GLYPHS.length],
    });
  }
  return list;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  theme: SiteMapTheme,
  time: number
) {
  ctx.fillStyle = theme.groundBg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Zone background tints
  ctx.fillStyle = theme.zone1Tint;
  ctx.fillRect(0, 0, BARRIER_1_X, WORLD_H);
  ctx.fillStyle = theme.zone2Tint;
  ctx.fillRect(BARRIER_1_X, 0, BARRIER_2_X - BARRIER_1_X, WORLD_H);
  ctx.fillStyle = theme.zone3Tint;
  ctx.fillRect(BARRIER_2_X, 0, WORLD_W - BARRIER_2_X, WORLD_H);

  // Subtle courtyard grid lines
  ctx.strokeStyle = "rgba(28, 25, 23, 0.045)";
  ctx.lineWidth = 1;
  for (let gx = 40; gx < WORLD_W; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, WORLD_H);
    ctx.stroke();
  }
  for (let gy = 40; gy < WORLD_H; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(WORLD_W, gy);
    ctx.stroke();
  }

  // Main winding stone path across the 3 zones
  ctx.fillStyle = theme.pathColor;
  drawRoundedRect(ctx, 42, 232, WORLD_W - 84, 76, 26);
  ctx.fill();
  drawRoundedRect(ctx, 212, 132, 72, 276, 20);
  ctx.fill();
  drawRoundedRect(ctx, 444, 130, 82, 290, 22);
  ctx.fill();
  drawRoundedRect(ctx, 706, 142, 188, 256, 24);
  ctx.fill();

  // Outer perimeter courtyard border & historic roofs
  ctx.strokeStyle = "rgba(28, 25, 23, 0.16)";
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 18, 22, WORLD_W - 36, WORLD_H - 44, 18);
  ctx.stroke();

  // Top & bottom architectural eaves silhouettes
  ctx.fillStyle = theme.roofColor;
  ctx.globalAlpha = 0.18;
  for (let rx = 44; rx < WORLD_W - 70; rx += 140) {
    ctx.beginPath();
    ctx.moveTo(rx, 24);
    ctx.lineTo(rx + 18, 8);
    ctx.lineTo(rx + 92, 8);
    ctx.lineTo(rx + 110, 24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Landmark silhouette motif in Zone 2 floor
  ctx.save();
  ctx.translate(MAP_NODES.entityBoss.x, MAP_NODES.entityBoss.y);
  ctx.strokeStyle = theme.accentColor;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 68, 0, Math.PI * 2);
  ctx.stroke();

  if (theme.landmarkStyle === "harbor") {
    for (let w = -2; w <= 2; w++) {
      ctx.beginPath();
      ctx.arc(w * 28, 92 + Math.sin(time * 2 + w) * 3, 18, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else if (theme.landmarkStyle === "independence") {
    ctx.strokeRect(-28, -94, 56, 18);
  } else if (theme.landmarkStyle === "tramway") {
    ctx.beginPath();
    ctx.moveTo(-220, 48);
    ctx.lineTo(220, 48);
    ctx.moveTo(-220, 62);
    ctx.lineTo(220, 62);
    ctx.stroke();
  } else if (theme.landmarkStyle === "memorial") {
    ctx.strokeRect(-44, -104, 88, 22);
    ctx.strokeRect(-28, -82, 56, 16);
  }
  ctx.restore();

  // Zone header plaques on map floor
  const zoneLabels = [
    { x: 158, text: theme.zone1Title },
    { x: 480, text: theme.zone2Title },
    { x: 800, text: theme.zone3Title },
  ];
  ctx.font = "700 12px 'Noto Sans KR', sans-serif";
  ctx.textAlign = "center";
  for (const zl of zoneLabels) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.78)";
    drawRoundedRect(ctx, zl.x - 95, 34, 190, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#1c1917";
    ctx.fillText(zl.text, zl.x, 50);
  }
}

function drawBarrier(
  ctx: CanvasRenderingContext2D,
  x: number,
  isOpen: boolean,
  time: number,
  label: string
) {
  if (isOpen) {
    ctx.save();
    ctx.strokeStyle = "rgba(31, 81, 63, 0.35)";
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.lineTo(x, WORLD_H - 36);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  const pulse = 0.55 + Math.sin(time * 4) * 0.2;
  const grad = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
  grad.addColorStop(0, "rgba(155, 44, 44, 0)");
  grad.addColorStop(0.5, `rgba(155, 44, 44, ${pulse * 0.45})`);
  grad.addColorStop(1, "rgba(155, 44, 44, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(x - 16, 54, 32, WORLD_H - 92);

  ctx.strokeStyle = "#9b2c2c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 58);
  ctx.lineTo(x, WORLD_H - 40);
  ctx.stroke();

  // Animated barrier lock emblem
  ctx.fillStyle = "#fdf3f3";
  ctx.strokeStyle = "#9b2c2c";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, x - 44, WORLD_H / 2 - 18, 88, 36, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#9b2c2c";
  ctx.font = "700 11px 'Noto Sans KR', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, WORLD_H / 2 + 4);
  ctx.restore();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dirX: number,
  dirY: number,
  moving: boolean,
  time: number,
  ownedItemsCount: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Subtle lantern aura under feet
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
  aura.addColorStop(0, "rgba(30, 58, 95, 0.25)");
  aura.addColorStop(1, "rgba(30, 58, 95, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  // Orbiting fixed-concept item orbs
  for (let i = 0; i < ownedItemsCount; i++) {
    const angle = time * 2.4 + (i * Math.PI * 2) / Math.max(1, ownedItemsCount);
    const ox = Math.cos(angle) * 24;
    const oy = Math.sin(angle) * 14 - 8;
    ctx.fillStyle = i === 0 ? "#1e3a5f" : i === 1 ? "#b45309" : "#1f513f";
    ctx.beginPath();
    ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Shadow
  ctx.fillStyle = "rgba(28, 25, 23, 0.24)";
  ctx.beginPath();
  ctx.ellipse(0, 15, 13, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  const walkSwing = moving ? Math.sin(time * 15) * 4 : 0;
  const bob = moving ? Math.abs(Math.sin(time * 15)) * 2.5 : Math.sin(time * 3) * 1;

  ctx.translate(0, -bob);

  // Legs
  ctx.fillStyle = "#1c1917";
  drawRoundedRect(ctx, -7, 4 + walkSwing * 0.4, 5, 11, 2);
  ctx.fill();
  drawRoundedRect(ctx, 2, 4 - walkSwing * 0.4, 5, 11, 2);
  ctx.fill();

  // Field Backpack (visible cleanly)
  ctx.fillStyle = "#78350f";
  drawRoundedRect(ctx, -12, -8, 6, 14, 2);
  ctx.fill();

  // Investigator Coat (navy blue)
  ctx.fillStyle = "#1e3a5f";
  drawRoundedRect(ctx, -10, -10, 20, 18, 6);
  ctx.fill();

  // Crimson Investigator Scarf / Badge
  ctx.fillStyle = "#9b2c2c";
  drawRoundedRect(ctx, -6, -9, 12, 4, 2);
  ctx.fill();

  // Head
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(0, -17, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1e3a5f";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Hair & Cap visor shifted slightly in facing direction
  ctx.fillStyle = "#1c1917";
  ctx.beginPath();
  ctx.arc(0, -20, 10.5, Math.PI, Math.PI * 2);
  ctx.fill();

  const lookX = Math.max(-3, Math.min(3, dirX * 3));
  const lookY = Math.max(-2, Math.min(2, dirY * 2));
  ctx.fillStyle = "#1c1917";
  ctx.beginPath();
  ctx.arc(-3 + lookX * 0.6, -16 + lookY * 0.5, 1.5, 0, Math.PI * 2);
  ctx.arc(3 + lookX * 0.6, -16 + lookY * 0.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Name tag
  ctx.fillStyle = "rgba(30, 58, 95, 0.9)";
  drawRoundedRect(ctx, -26, 20, 52, 16, 8);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 10px 'Noto Sans KR', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("요원 준선", 0, 31);

  ctx.restore();
}

export function ExpeditionField2D({
  caseFile,
  bundle,
  answers,
  entryRitualDone,
  entityItemActivated,
  drillDone,
  exitRitualDone,
  exitAttemptWarning,
  exitChoices,
  runNumber,
  runScore,
  rescuedThisRun,
  combo,
  onExecuteEntryRitual,
  onActivateEntityItem,
  onSelectOption,
  onDrillComplete,
  onTryExit,
  onFinishRun,
  onUnlockFixedItem,
}: ExpeditionField2DProps) {
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [drillJustDone, setDrillJustDone] = useState(false);
  const [fieldChatter, setFieldChatter] = useState<{
    speaker: RpgSpeaker;
    text: string;
    side: "left" | "right";
  }>(() => ({
    speaker: getSeniorSpeaker(caseFile, "senior"),
    text: `준선 요원, [${caseFile.siteName}] 도착 확인! 먼저 구역 진입 제단에서 선배 일지의 진입 수칙부터 실행해 줘`,
    side: "left",
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef<{
    x: number;
    y: number;
    dirX: number;
    dirY: number;
    moving: boolean;
    stepTimer: number;
  }>({
    x: MAP_NODES.spawn.x,
    y: MAP_NODES.spawn.y,
    dirX: 1,
    dirY: 0,
    moving: false,
    stepTimer: 0,
  });
  const targetPointRef = useRef<{
    x: number;
    y: number;
    autoNode?: NodeKind;
  } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dpadDirRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const particlesRef = useRef<CanvasParticle[]>([]);
  const popupsRef = useRef<FloatingText[]>([]);
  const beamsRef = useRef<BeamProjectile[]>([]);
  const ringsRef = useRef<Array<{ x: number; y: number; r: number; color: string; life: number }>>([]);
  const shakeRef = useRef(0);
  const bossFlashRef = useRef(0);
  const trailRef = useRef<Array<{ x: number; y: number }>>([]);
  const ambientRef = useRef<AmbientSpec[]>(createAmbientParticles(caseFile.id));
  const prevUnlockStateRef = useRef<{
    barrier1: boolean;
    barrier2: boolean;
    bossCleared: boolean;
  }>({
    barrier1: false,
    barrier2: false,
    bossCleared: false,
  });

  const [entryItem, entityItem, rescueItem] = caseFile.fixedItems;
  const { seniorLog } = caseFile;
  const theme = getSiteMapTheme(caseFile.id);

  const gateQ1 = bundle.entry[0];
  const gateQ2 = bundle.entry[1];
  const entityQ1 = bundle.entity[0];
  const entityQ2 = bundle.entity[1];
  const rescueQ1 = bundle.rescue[0];
  const rescueQ2 = bundle.rescue[1];

  const entryQuizzesDone = bundle.entry.every((q) => answers[q.id] !== undefined);
  const barrier1Open = entryRitualDone && entryQuizzesDone;

  const entityQuizzesDone = bundle.entity.every(
    (q) => answers[q.id] !== undefined
  );
  const barrier2Open = entityQuizzesDone && (drillDone || drillJustDone);

  const rescueQuizzesDone = bundle.rescue.every(
    (q) => answers[q.id] !== undefined
  );

  const ownedItemsCount =
    (barrier1Open ? 1 : 0) + (barrier2Open ? 1 : 0) + (exitRitualDone ? 1 : 0);

  const interactiveNodes = useMemo<InteractiveNode[]>(() => {
    const firstObjective: NodeKind | null = !entryRitualDone
      ? "entryAltar"
      : answers[gateQ1.id] === undefined
        ? "gateQuiz1"
        : answers[gateQ2.id] === undefined
          ? "gateQuiz2"
          : !entityItemActivated
            ? "itemPedestal"
            : answers[entityQ1.id] === undefined
              ? "entityQuiz1"
              : answers[entityQ2.id] === undefined
                ? "entityQuiz2"
                : !(drillDone || drillJustDone)
                  ? "drillConsole"
                  : answers[rescueQ1.id] === undefined
                    ? "rescue1"
                    : answers[rescueQ2.id] === undefined
                      ? "rescue2"
                      : !exitRitualDone
                        ? "portalA"
                        : null;

    return [
      {
        id: "seniorBoard",
        x: MAP_NODES.seniorBoard.x,
        y: MAP_NODES.seniorBoard.y,
        label: "선배 탐사일지 게시판",
        badge: "일지 열람",
        zone: 1,
        unlocked: true,
        completed: true,
        isObjective: false,
      },
      {
        id: "entryAltar",
        x: MAP_NODES.entryAltar.x,
        y: MAP_NODES.entryAltar.y,
        label: "구역 진입 제단",
        badge: entryRitualDone ? "진입 의식 완료" : "진입 절차 실행",
        zone: 1,
        unlocked: true,
        completed: entryRitualDone,
        isObjective: firstObjective === "entryAltar",
      },
      {
        id: "gateQuiz1",
        x: MAP_NODES.gateQuiz1.x,
        y: MAP_NODES.gateQuiz1.y,
        label: `진입 관문 ① ${gateQ1.conceptTitle}`,
        badge: answers[gateQ1.id] !== undefined ? "해독 완료" : "관문 퀴즈 1",
        zone: 1,
        unlocked: true,
        completed: answers[gateQ1.id] !== undefined,
        isObjective: firstObjective === "gateQuiz1",
      },
      {
        id: "gateQuiz2",
        x: MAP_NODES.gateQuiz2.x,
        y: MAP_NODES.gateQuiz2.y,
        label: `진입 관문 ② ${gateQ2.conceptTitle}`,
        badge: answers[gateQ2.id] !== undefined ? "해독 완료" : "관문 퀴즈 2",
        zone: 1,
        unlocked: true,
        completed: answers[gateQ2.id] !== undefined,
        isObjective: firstObjective === "gateQuiz2",
      },
      {
        id: "itemPedestal",
        x: MAP_NODES.itemPedestal.x,
        y: MAP_NODES.itemPedestal.y,
        label: `핵심 장비 제단 · ${entityItem.name}`,
        badge: entityItemActivated ? "장비 가동 중" : "개념 장비 획득",
        zone: 2,
        unlocked: barrier1Open,
        completed: entityItemActivated,
        isObjective: firstObjective === "itemPedestal",
      },
      {
        id: "entityQuiz1",
        x: MAP_NODES.entityBoss.x - 42,
        y: MAP_NODES.entityBoss.y - 26,
        label: `개체 격돌 ① ${entityQ1.conceptTitle}`,
        badge: answers[entityQ1.id] !== undefined ? "파동 약화" : "이상 개체 1차",
        zone: 2,
        unlocked: barrier1Open,
        completed: answers[entityQ1.id] !== undefined,
        isObjective: firstObjective === "entityQuiz1",
      },
      {
        id: "entityQuiz2",
        x: MAP_NODES.entityBoss.x + 42,
        y: MAP_NODES.entityBoss.y + 22,
        label: `개체 격돌 ② ${entityQ2.conceptTitle}`,
        badge: answers[entityQ2.id] !== undefined ? "파동 약화" : "이상 개체 2차",
        zone: 2,
        unlocked: barrier1Open,
        completed: answers[entityQ2.id] !== undefined,
        isObjective: firstObjective === "entityQuiz2",
      },
      {
        id: "drillConsole",
        x: MAP_NODES.drillConsole.x,
        y: MAP_NODES.drillConsole.y,
        label: caseFile.drill.title,
        badge: drillDone || drillJustDone ? "격리 완료" : "최종 격리 드릴",
        zone: 2,
        unlocked: barrier1Open,
        completed: drillDone || drillJustDone,
        isObjective: firstObjective === "drillConsole",
      },
      {
        id: "rescue1",
        x: MAP_NODES.rescue1.x,
        y: MAP_NODES.rescue1.y,
        label: `실종자: ${rescueQ1.trappedPerson ?? "첫 번째 연구원"}`,
        badge: answers[rescueQ1.id] !== undefined ? "구조 처리 완료" : "구조 요청 1",
        zone: 3,
        unlocked: barrier2Open,
        completed: answers[rescueQ1.id] !== undefined,
        isObjective: firstObjective === "rescue1",
      },
      {
        id: "rescue2",
        x: MAP_NODES.rescue2.x,
        y: MAP_NODES.rescue2.y,
        label: `실종자: ${rescueQ2.trappedPerson ?? "두 번째 연구원"}`,
        badge: answers[rescueQ2.id] !== undefined ? "구조 처리 완료" : "구조 요청 2",
        zone: 3,
        unlocked: barrier2Open,
        completed: answers[rescueQ2.id] !== undefined,
        isObjective: firstObjective === "rescue2",
      },
      {
        id: "portalA",
        x: MAP_NODES.portalA.x,
        y: MAP_NODES.portalA.y,
        label: "탈출 포털 A",
        badge: rescueQuizzesDone ? "탈출구 확인" : "구조 후 개방",
        zone: 3,
        unlocked: barrier2Open && rescueQuizzesDone,
        completed: exitRitualDone && exitChoices[0]?.isTrueExit,
        isObjective: firstObjective === "portalA",
      },
      {
        id: "portalB",
        x: MAP_NODES.portalB.x,
        y: MAP_NODES.portalB.y,
        label: "탈출 포털 B",
        badge: rescueQuizzesDone ? "탈출구 확인" : "구조 후 개방",
        zone: 3,
        unlocked: barrier2Open && rescueQuizzesDone,
        completed: exitRitualDone && exitChoices[1]?.isTrueExit,
        isObjective: false,
      },
    ];
  }, [
    answers,
    barrier1Open,
    barrier2Open,
    caseFile.drill.title,
    drillDone,
    drillJustDone,
    entityItem.name,
    entityItemActivated,
    entityQ1,
    entityQ2,
    entryRitualDone,
    exitChoices,
    exitRitualDone,
    gateQ1,
    gateQ2,
    rescueQ1,
    rescueQ2,
    rescueQuizzesDone,
  ]);

  const currentObjectiveText = useMemo(() => {
    if (!entryRitualDone) return "구역 진입 제단에서 진입 수칙을 실행하세요";
    if (!entryQuizzesDone) return "진입 관문 퀴즈 2개를 풀어 1차 결계를 여세요";
    if (!entityItemActivated) return `2구역 [${entityItem.name}] 제단을 가동하세요`;
    if (!entityQuizzesDone) return `이상 개체(${caseFile.entityName})에게 다가가 퀴즈 2문항을 해결하세요`;
    if (!(drillDone || drillJustDone)) return "격리 드릴 장치에서 최종 이상현상을 격리하세요";
    if (!rescueQuizzesDone) return "3구역에 갇힌 실종자 2명을 모두 구출하세요";
    if (!exitRitualDone) return "출구 A/B 중 선배 일지의 진짜 탈출 포털로 탈출하세요";
    return "탈출 준비 완료! [내 탐사일지 작성] 버튼을 누르세요";
  }, [
    caseFile.entityName,
    drillDone,
    drillJustDone,
    entityItem.name,
    entityItemActivated,
    entityQuizzesDone,
    entryQuizzesDone,
    entryRitualDone,
    exitRitualDone,
    rescueQuizzesDone,
  ]);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count: number, speed = 130) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (i % 3) * 0.2;
        const mag = speed * (0.4 + ((i * 7) % 10) / 14);
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: 0,
          maxLife: 0.65 + (i % 4) * 0.14,
          size: 3 + (i % 3) * 1.5,
          color,
        });
      }
    },
    []
  );

  const addPopup = useCallback((x: number, y: number, text: string, color: string) => {
    popupsRef.current.push({
      x,
      y,
      vy: -34,
      text,
      color,
      life: 0,
      maxLife: 1.5,
    });
  }, []);

  const openNodeModal = useCallback(
    (nodeId: NodeKind) => {
      playSocialSfx("interact", sfxEnabled);
      switch (nodeId) {
        case "seniorBoard":
          setActiveModal({ kind: "seniorLog" });
          break;
        case "entryAltar":
          setActiveModal({ kind: "entryRitual" });
          break;
        case "gateQuiz1":
          setActiveModal({
            kind: "quiz",
            question: gateQ1,
            titleLabel: "1단계 진입 관문 · 문제 1",
          });
          break;
        case "gateQuiz2":
          setActiveModal({
            kind: "quiz",
            question: gateQ2,
            titleLabel: "1단계 진입 관문 · 문제 2",
          });
          break;
        case "itemPedestal":
          setActiveModal({ kind: "itemPedestal" });
          break;
        case "entityQuiz1":
          setActiveModal({
            kind: "quiz",
            question: entityQ1,
            titleLabel: "2단계 이상 개체 대결 · 1차",
          });
          break;
        case "entityQuiz2":
          setActiveModal({
            kind: "quiz",
            question: entityQ2,
            titleLabel: "2단계 이상 개체 대결 · 2차",
          });
          break;
        case "drillConsole":
          setActiveModal({ kind: "drill" });
          break;
        case "rescue1":
          setActiveModal({
            kind: "quiz",
            question: rescueQ1,
            titleLabel: "3단계 실종자 구조 · 1",
            rescueMode: true,
          });
          break;
        case "rescue2":
          setActiveModal({
            kind: "quiz",
            question: rescueQ2,
            titleLabel: "3단계 실종자 구조 · 2",
            rescueMode: true,
          });
          break;
        case "portalA":
          setActiveModal({ kind: "portal", portalIndex: 0 });
          break;
        case "portalB":
          setActiveModal({ kind: "portal", portalIndex: 1 });
          break;
      }
    },
    [
      entityQ1,
      entityQ2,
      gateQ1,
      gateQ2,
      rescueQ1,
      rescueQ2,
      sfxEnabled,
    ]
  );

  // Latest state snapshot for the animation frame loop
  const latestStateRef = useRef({
    interactiveNodes,
    barrier1Open,
    barrier2Open,
    rescueQuizzesDone,
    exitRitualDone,
    answers,
    rescueQ1,
    rescueQ2,
    entityQ1,
    entityQ2,
    drillDone: drillDone || drillJustDone,
    ownedItemsCount,
    theme,
    caseFile,
    activeModal,
    sfxEnabled,
    entryItem,
    entityItem,
  });

  useEffect(() => {
    latestStateRef.current = {
      interactiveNodes,
      barrier1Open,
      barrier2Open,
      rescueQuizzesDone,
      exitRitualDone,
      answers,
      rescueQ1,
      rescueQ2,
      entityQ1,
      entityQ2,
      drillDone: drillDone || drillJustDone,
      ownedItemsCount,
      theme,
      caseFile,
      activeModal,
      sfxEnabled,
      entryItem,
      entityItem,
    };
  }, [
    interactiveNodes,
    barrier1Open,
    barrier2Open,
    rescueQuizzesDone,
    exitRitualDone,
    answers,
    rescueQ1,
    rescueQ2,
    entityQ1,
    entityQ2,
    drillDone,
    drillJustDone,
    ownedItemsCount,
    theme,
    caseFile,
    activeModal,
    sfxEnabled,
    entryItem,
    entityItem,
  ]);

  // Keyboard listener
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const code = e.code;
      if (code === "Escape") {
        setActiveModal(null);
        return;
      }
      if (latestStateRef.current.activeModal) return;

      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "KeyW" ||
        code === "KeyA" ||
        code === "KeyS" ||
        code === "KeyD"
      ) {
        e.preventDefault();
        keysRef.current.add(code);
        targetPointRef.current = null;
      } else if (code === "Space" || code === "Enter" || code === "KeyE") {
        e.preventDefault();
        const p = playerRef.current;
        const nodes = latestStateRef.current.interactiveNodes;
        let best: InteractiveNode | null = null;
        let bestDist = 76;
        for (const n of nodes) {
          if (!n.unlocked) continue;
          const d = Math.hypot(n.x - p.x, n.y - p.y);
          if (d < bestDist) {
            bestDist = d;
            best = n;
          }
        }
        if (best) {
          openNodeModal(best.id);
        } else {
          const obj = nodes.find((n) => n.unlocked && n.isObjective);
          if (obj) {
            targetPointRef.current = { x: obj.x, y: obj.y, autoNode: obj.id };
          }
        }
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      keysRef.current.delete(e.code);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [openNodeModal]);

  // Main 60fps canvas simulation & rendering loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    function frame(now: number) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;
      const state = latestStateRef.current;

      // Detect newly broken barriers cleanly inside RAF loop
      if (state.barrier1Open && !prevUnlockStateRef.current.barrier1) {
        prevUnlockStateRef.current.barrier1 = true;
        playSocialSfx("barrier", state.sfxEnabled);
        spawnBurst(BARRIER_1_X, WORLD_H / 2, "#f59e0b", 34, 170);
        spawnBurst(BARRIER_1_X, WORLD_H / 2 - 90, "#1e3a5f", 18, 120);
        spawnBurst(BARRIER_1_X, WORLD_H / 2 + 90, "#1f513f", 18, 120);
        shakeRef.current = 9;
        addPopup(BARRIER_1_X, WORLD_H / 2 - 36, "1차 결계 해체! 발원지 개방", "#1e3a5f");
        onUnlockFixedItem(state.entryItem.id);
      }
      if (state.barrier2Open && !prevUnlockStateRef.current.barrier2) {
        prevUnlockStateRef.current.barrier2 = true;
        playSocialSfx("barrier", state.sfxEnabled);
        spawnBurst(BARRIER_2_X, WORLD_H / 2, "#10b981", 38, 180);
        shakeRef.current = 11;
        addPopup(BARRIER_2_X, WORLD_H / 2 - 36, "개체 격리 성공! 구조 구역 개방", "#1f513f");
        onUnlockFixedItem(state.entityItem.id);
      }

      // Movement physics (only when modal is closed)
      const p = playerRef.current;
      let vx = 0;
      let vy = 0;

      if (!state.activeModal) {
        const keys = keysRef.current;
        if (keys.has("ArrowLeft") || keys.has("KeyA")) vx -= 1;
        if (keys.has("ArrowRight") || keys.has("KeyD")) vx += 1;
        if (keys.has("ArrowUp") || keys.has("KeyW")) vy -= 1;
        if (keys.has("ArrowDown") || keys.has("KeyS")) vy += 1;

        vx += dpadDirRef.current.dx;
        vy += dpadDirRef.current.dy;

        if (vx === 0 && vy === 0 && targetPointRef.current) {
          const dx = targetPointRef.current.x - p.x;
          const dy = targetPointRef.current.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 10) {
            vx = dx / dist;
            vy = dy / dist;
          } else {
            const arriveNode = targetPointRef.current.autoNode;
            targetPointRef.current = null;
            if (arriveNode) {
              const found = state.interactiveNodes.find((n) => n.id === arriveNode && n.unlocked);
              if (found) {
                openNodeModal(found.id);
              }
            }
          }
        }
      }

      const mag = Math.hypot(vx, vy);
      if (mag > 0.05) {
        const speed = 225;
        const nx = (vx / mag) * speed * dt;
        const ny = (vy / mag) * speed * dt;
        let nextX = Math.max(40, Math.min(WORLD_W - 40, p.x + nx));
        const nextY = Math.max(66, Math.min(WORLD_H - 44, p.y + ny));

        // Zone barrier collisions
        if (!state.barrier1Open && nextX > BARRIER_1_X - 24) {
          nextX = BARRIER_1_X - 24;
          targetPointRef.current = null;
        }
        if (!state.barrier2Open && nextX > BARRIER_2_X - 24) {
          nextX = BARRIER_2_X - 24;
          targetPointRef.current = null;
        }

        p.x = nextX;
        p.y = nextY;
        p.dirX = vx / mag;
        p.dirY = vy / mag;
        p.moving = true;

        trailRef.current.unshift({ x: p.x, y: p.y });
        if (trailRef.current.length > 44) trailRef.current.pop();

        p.stepTimer += dt;
        if (p.stepTimer >= 0.24) {
          p.stepTimer = 0;
          playSocialSfx("step", state.sfxEnabled);
          particlesRef.current.push({
            x: p.x,
            y: p.y + 13,
            vx: -p.dirX * 18,
            vy: -4,
            life: 0,
            maxLife: 0.35,
            size: 3.5,
            color: "rgba(120, 113, 108, 0.35)",
          });
        }
      } else {
        p.moving = false;
      }

      // Update ambient particles
      for (const ap of ambientRef.current) {
        ap.x += ap.vx * dt;
        ap.y += ap.vy * dt;
        if (ap.x < -10) ap.x = WORLD_W + 10;
        if (ap.y > WORLD_H + 10) ap.y = -10;
      }

      // Update particles
      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.life += dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        return pt.life < pt.maxLife;
      });

      // Update popups
      popupsRef.current = popupsRef.current.filter((pp) => {
        pp.life += dt;
        pp.y += pp.vy * dt;
        return pp.life < pp.maxLife;
      });

      // Update beams
      const remainingBeams: BeamProjectile[] = [];
      for (const b of beamsRef.current) {
        b.progress += dt * 3.4;
        if (b.progress >= 1) {
          playSocialSfx("bossHit", state.sfxEnabled);
          bossFlashRef.current = 0.45;
          shakeRef.current = 8;
          spawnBurst(b.tx, b.ty, b.color, 26, 160);
          ringsRef.current.push({ x: b.tx, y: b.ty, r: 10, color: b.color, life: 0 });
        } else {
          remainingBeams.push(b);
        }
      }
      beamsRef.current = remainingBeams;

      // Update rings
      ringsRef.current = ringsRef.current.filter((rg) => {
        rg.life += dt;
        rg.r += dt * 115;
        return rg.life < 0.45;
      });

      if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - dt * 28);
      if (bossFlashRef.current > 0) bossFlashRef.current = Math.max(0, bossFlashRef.current - dt);

      // Render frame
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = Math.floor(WORLD_W * dpr);
        const targetH = Math.floor(WORLD_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (shakeRef.current > 0) {
          const sx = (Math.sin(now * 0.4) * shakeRef.current) | 0;
          const sy = (Math.cos(now * 0.5) * shakeRef.current) | 0;
          ctx.translate(sx, sy);
        }

        drawBackdrop(ctx, state.theme, timeSec);
        drawBarrier(
          ctx,
          BARRIER_1_X,
          state.barrier1Open,
          timeSec,
          "1차 결계 · 진입 필요"
        );
        drawBarrier(
          ctx,
          BARRIER_2_X,
          state.barrier2Open,
          timeSec,
          "2차 결계 · 개체 격리"
        );

        // Ambient atmosphere layer
        ctx.fillStyle = state.theme.particleColor;
        ctx.font = "700 12px 'Noto Serif KR', serif";
        ctx.textAlign = "center";
        for (const ap of ambientRef.current) {
          if (state.theme.particleKind === "hangul") {
            ctx.fillText(ap.glyph, ap.x, ap.y);
          } else if (
            state.theme.particleKind === "paper" ||
            state.theme.particleKind === "newspaper"
          ) {
            ctx.save();
            ctx.translate(ap.x, ap.y);
            ctx.rotate(timeSec + ap.phase);
            ctx.fillRect(-4, -3, 8, 6);
            ctx.restore();
          } else {
            ctx.beginPath();
            ctx.arc(ap.x, ap.y, ap.size * 0.65, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Expanding rings
        for (const rg of ringsRef.current) {
          ctx.save();
          ctx.strokeStyle = rg.color;
          ctx.globalAlpha = Math.max(0, 1 - rg.life / 0.45);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Zone 2 Boss Vortex Entity
        {
          const bx = MAP_NODES.entityBoss.x;
          const by = MAP_NODES.entityBoss.y;
          const entityHits =
            (state.answers[state.entityQ1.id] !== undefined ? 1 : 0) +
            (state.answers[state.entityQ2.id] !== undefined ? 1 : 0) +
            (state.drillDone ? 1 : 0);

          ctx.save();
          ctx.translate(bx, by);
          const spin = timeSec * (state.barrier2Open ? 0.5 : 2.1);
          const scalePulse = state.barrier2Open
            ? 0.55
            : 1 + Math.sin(timeSec * 3.2) * 0.08;
          ctx.scale(scalePulse, scalePulse);

          // Distortion rings
          ctx.strokeStyle = state.barrier2Open
            ? "#1f513f"
            : bossFlashRef.current > 0
              ? "#fbbf24"
              : state.theme.entityCoreColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 48, 30, spin, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(0, 0, 40, 24, -spin * 1.4, 0, Math.PI * 2);
          ctx.stroke();

          // Boss core
          const bossGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
          bossGrad.addColorStop(
            0,
            bossFlashRef.current > 0
              ? "#ffffff"
              : state.barrier2Open
                ? "#34d399"
                : "#dc2626"
          );
          bossGrad.addColorStop(
            1,
            state.barrier2Open ? "rgba(31,81,63,0.1)" : "rgba(155,44,44,0.15)"
          );
          ctx.fillStyle = bossGrad;
          ctx.beginPath();
          ctx.arc(0, 0, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Boss label + 3-segment HP/stability bar
          ctx.save();
          ctx.textAlign = "center";
          ctx.font = "700 11px 'Noto Sans KR', sans-serif";
          ctx.fillStyle = state.barrier2Open ? "#1f513f" : "#9b2c2c";
          ctx.fillText(
            state.barrier2Open ? "이상 개체 봉인 완료" : state.caseFile.entityName,
            bx,
            by - 50
          );
          for (let seg = 0; seg < 3; seg++) {
            const filled = seg < 3 - entityHits;
            ctx.fillStyle = filled ? "#dc2626" : "#d6d3d1";
            drawRoundedRect(ctx, bx - 36 + seg * 25, by - 44, 22, 6, 3);
            ctx.fill();
          }
          ctx.restore();
        }

        // Draw Interactive Nodes (pedestals, boards, NPC cages, portals)
        const nearestDistThreshold = 76;
        for (const n of state.interactiveNodes) {
          const dist = Math.hypot(n.x - p.x, n.y - p.y);
          const near = n.unlocked && dist < nearestDistThreshold;

          ctx.save();
          ctx.translate(n.x, n.y);
          if (!n.unlocked) ctx.globalAlpha = 0.42;

          // Highlight ring on current primary objective
          if (n.unlocked && n.isObjective) {
            const r = 24 + Math.sin(timeSec * 5) * 4;
            ctx.strokeStyle = "#d97706";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (n.id === "portalA" || n.id === "portalB") {
            const portalColor = state.exitRitualDone
              ? n.completed
                ? "#059669"
                : "#78716c"
              : "#1e3a5f";
            ctx.strokeStyle = portalColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 22, timeSec * 2, timeSec * 2 + Math.PI * 1.55);
            ctx.stroke();
            ctx.fillStyle = n.unlocked ? "rgba(30, 58, 95, 0.16)" : "rgba(120,113,108,0.12)";
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = portalColor;
            ctx.font = "700 12px 'Noto Sans KR', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(n.id === "portalA" ? "출구 A" : "출구 B", 0, 4);
          } else if (n.id === "rescue1" || n.id === "rescue2") {
            const q = n.id === "rescue1" ? state.rescueQ1 : state.rescueQ2;
            const ans = state.answers[q.id];
            if (ans === undefined) {
              // Trapped NPC inside glowing time-freeze cage
              ctx.fillStyle = "#475569";
              ctx.beginPath();
              ctx.arc(0, 2, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#fde68a";
              ctx.beginPath();
              ctx.arc(0, -10, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = "#0ea5e9";
              ctx.lineWidth = 2;
              drawRoundedRect(ctx, -17, -21, 34, 34, 6);
              ctx.stroke();
            } else {
              // Cage burst indicator spot
              ctx.strokeStyle = "#1f513f";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(0, 0, 14, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else {
            // Standard pediments / quiz sigils / boards / drill console
            const fillCol = n.completed
              ? "#ecfdf5"
              : near
                ? "#eff6ff"
                : "#ffffff";
            const borderCol = n.completed
              ? "#15803d"
              : n.id === "entityQuiz1" || n.id === "entityQuiz2"
                ? "#9b2c2c"
                : "#1e3a5f";
            ctx.fillStyle = fillCol;
            ctx.strokeStyle = borderCol;
            ctx.lineWidth = near ? 3 : 2;
            ctx.beginPath();
            ctx.arc(0, 0, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = borderCol;
            ctx.font = "700 13px 'Noto Sans KR', sans-serif";
            ctx.textAlign = "center";
            const iconText = n.completed
              ? "✓"
              : n.id === "seniorBoard"
                ? "일지"
                : n.id === "entryAltar"
                  ? "진입"
                  : n.id === "itemPedestal"
                    ? "장비"
                    : n.id === "drillConsole"
                      ? "드릴"
                      : "?";
            ctx.fillText(iconText, 0, 4.5);
          }

          // Floating pill caption below/above node
          ctx.fillStyle = n.completed
            ? "rgba(21, 128, 61, 0.9)"
            : n.isObjective
              ? "rgba(180, 83, 9, 0.94)"
              : "rgba(28, 25, 23, 0.82)";
          drawRoundedRect(ctx, -46, 22, 92, 17, 8);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "700 10px 'Noto Sans KR', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(n.badge, 0, 33.5);

          ctx.restore();
        }

        // Rescued followers trailing behind 요원 준선!
        const rescuedFollowers: string[] = [];
        if (state.answers[state.rescueQ1.id] === state.rescueQ1.correctIndex) {
          rescuedFollowers.push(state.rescueQ1.trappedPerson ?? "연구원 1");
        }
        if (state.answers[state.rescueQ2.id] === state.rescueQ2.correctIndex) {
          rescuedFollowers.push(state.rescueQ2.trappedPerson ?? "연구원 2");
        }
        rescuedFollowers.forEach((personName, idx) => {
          const trailPt =
            trailRef.current[(idx + 1) * 14] ?? {
              x: p.x - (idx + 1) * 26,
              y: p.y + 8,
            };
          ctx.save();
          ctx.translate(trailPt.x, trailPt.y);
          ctx.fillStyle = "#1f513f";
          drawRoundedRect(ctx, -8, -7, 16, 15, 5);
          ctx.fill();
          ctx.fillStyle = "#fef3c7";
          ctx.beginPath();
          ctx.arc(0, -13, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#1f513f";
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = "#1f513f";
          ctx.font = "700 10px 'Noto Sans KR', sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(personName.split(" ")[0], 0, 20);
          ctx.restore();
        });

        // Player character
        drawPlayer(
          ctx,
          p.x,
          p.y,
          p.dirX,
          p.dirY,
          p.moving,
          timeSec,
          state.ownedItemsCount
        );

        // Objective directional chevron floating near player
        const activeObj = state.interactiveNodes.find(
          (n) => n.unlocked && n.isObjective
        );
        if (activeObj && Math.hypot(activeObj.x - p.x, activeObj.y - p.y) > 74) {
          const ang = Math.atan2(activeObj.y - p.y, activeObj.x - p.x);
          const ax = p.x + Math.cos(ang) * 34;
          const ay = p.y + Math.sin(ang) * 34;
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = "#d97706";
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-4, -5);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-4, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Light beams
        for (const b of beamsRef.current) {
          const cx = b.sx + (b.tx - b.sx) * b.progress;
          const cy = b.sy + (b.ty - b.sy) * b.progress;
          ctx.save();
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(b.sx, b.sy);
          ctx.lineTo(cx, cy);
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(cx, cy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Burst & dust particles
        for (const pt of particlesRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Floating combat/progress popups
        for (const pp of popupsRef.current) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - pp.life / pp.maxLife);
          ctx.fillStyle = pp.color;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 3;
          ctx.font = "800 13px 'Noto Sans KR', sans-serif";
          ctx.textAlign = "center";
          ctx.strokeText(pp.text, pp.x, pp.y);
          ctx.fillText(pp.text, pp.x, pp.y);
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    }

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [addPopup, onUnlockFixedItem, openNodeModal, spawnBurst]);

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (activeModal) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * WORLD_W;
    const ly = ((e.clientY - rect.top) / rect.height) * WORLD_H;

    ringsRef.current.push({
      x: lx,
      y: ly,
      r: 4,
      color: "rgba(30, 58, 95, 0.45)",
      life: 0,
    });

    // Check if user clicked an interactive node
    let clickedNode: InteractiveNode | null = null;
    let bestD = 48;
    for (const n of interactiveNodes) {
      if (!n.unlocked) continue;
      const d = Math.hypot(n.x - lx, n.y - ly);
      if (d < bestD) {
        bestD = d;
        clickedNode = n;
      }
    }

    if (clickedNode) {
      const distFromPlayer = Math.hypot(
        clickedNode.x - playerRef.current.x,
        clickedNode.y - playerRef.current.y
      );
      if (distFromPlayer < 76) {
        openNodeModal(clickedNode.id);
      } else {
        targetPointRef.current = {
          x: clickedNode.x,
          y: clickedNode.y,
          autoNode: clickedNode.id,
        };
      }
      return;
    }

    targetPointRef.current = { x: lx, y: ly };
  }

  function handleSmartActionButton() {
    const p = playerRef.current;
    let nearest: InteractiveNode | null = null;
    let bestDist = 76;
    for (const n of interactiveNodes) {
      if (!n.unlocked) continue;
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = n;
      }
    }
    if (nearest) {
      openNodeModal(nearest.id);
      return;
    }
    const obj = interactiveNodes.find((n) => n.unlocked && n.isObjective);
    if (obj) {
      targetPointRef.current = { x: obj.x, y: obj.y, autoNode: obj.id };
    }
  }

  const handleOptionAnswerInModal = useCallback(
    (q: CaseQuestion, optIdx: number) => {
      const wasAnswered = answers[q.id] !== undefined;
      if (wasAnswered) return;
      onSelectOption(q, optIdx);
      const isCorrect = optIdx === q.correctIndex;
      playSocialSfx(isCorrect ? "correct" : "wrong", sfxEnabled);

      if (q.phase === "entity") {
        const p = playerRef.current;
        beamsRef.current.push({
          sx: p.x,
          sy: p.y - 10,
          tx: MAP_NODES.entityBoss.x,
          ty: MAP_NODES.entityBoss.y,
          progress: 0,
          color: isCorrect ? "#f59e0b" : "#94a3b8",
        });
        addPopup(
          MAP_NODES.entityBoss.x,
          MAP_NODES.entityBoss.y - 60,
          isCorrect ? "이상 파동 정화! (+콤보)" : "부분 타격 (오답실 기록)",
          isCorrect ? "#b45309" : "#9b2c2c"
        );
        setFieldChatter(
          isCorrect
            ? {
                speaker: getJunseonSpeaker("victory"),
                text: `좋았어! [${q.conceptTitle}] 빛으로 이상 개체를 약화시켰어!`,
                side: "right",
              }
            : {
                speaker: getSeniorSpeaker(caseFile, "danger"),
                text: `앗, 아깝다! 핵심 포인트 [${q.teachingPoint}], 꼭 기억해 두자!`,
                side: "left",
              }
        );
      } else if (q.phase === "rescue") {
        const targetPos =
          q.id === rescueQ1.id ? MAP_NODES.rescue1 : MAP_NODES.rescue2;
        const idx: 0 | 1 = q.id === rescueQ1.id ? 0 : 1;
        if (isCorrect) {
          playSocialSfx("rescue", sfxEnabled);
          spawnBurst(targetPos.x, targetPos.y, "#10b981", 28, 130);
          addPopup(targetPos.x, targetPos.y - 26, "실종자 구출 합류!", "#1f513f");
          setFieldChatter({
            speaker: getTrappedSpeaker(idx, q.trappedPerson, true),
            text: `구해주셔서 정말 고마워요, 준선 요원! 안전하게 뒤따라갈게요!`,
            side: "left",
          });
        } else {
          addPopup(targetPos.x, targetPos.y - 26, "긴급 후송 (오답실 복습)", "#9b2c2c");
          setFieldChatter({
            speaker: getSeniorSpeaker(caseFile, "senior"),
            text: `다행히 긴급 후송했어. [${q.teachingPoint}] 내용은 오답실에서 다시 확인하자!`,
            side: "left",
          });
        }
      } else {
        const targetPos =
          q.id === gateQ1.id ? MAP_NODES.gateQuiz1 : MAP_NODES.gateQuiz2;
        spawnBurst(
          targetPos.x,
          targetPos.y,
          isCorrect ? "#1e3a5f" : "#9b2c2c",
          20,
          110
        );
        addPopup(
          targetPos.x,
          targetPos.y - 26,
          isCorrect ? "관문 해독 성공!" : "오답실 기록 완료",
          isCorrect ? "#1e3a5f" : "#9b2c2c"
        );
        setFieldChatter(
          isCorrect
            ? {
                speaker: getJunseonSpeaker("victory"),
                text: `관문 해독 성공! (${q.teachingPoint})`,
                side: "right",
              }
            : {
                speaker: getSeniorSpeaker(caseFile, "danger"),
                text: `조금 헷갈렸지? 핵심 기억: ${q.teachingPoint}`,
                side: "left",
              }
        );
      }
    },
    [
      addPopup,
      answers,
      caseFile,
      gateQ1.id,
      onSelectOption,
      rescueQ1.id,
      sfxEnabled,
      spawnBurst,
    ]
  );

  const handlePortalChoice = useCallback(
    (isTrueExit: boolean) => {
      if (isTrueExit) {
        playSocialSfx("victory", sfxEnabled);
        spawnBurst(MAP_NODES.portalA.x, MAP_NODES.portalA.y, "#f59e0b", 40, 180);
        spawnBurst(MAP_NODES.portalB.x, MAP_NODES.portalB.y, "#10b981", 32, 160);
        addPopup(
          playerRef.current.x,
          playerRef.current.y - 34,
          "올바른 탈출 성공!",
          "#1f513f"
        );
        setFieldChatter({
          speaker: getJunseonSpeaker("victory"),
          text: "해냈어! 선배 일지의 올바른 탈출 수칙으로 구출한 분들과 안전하게 현실로 돌아가자!",
          side: "right",
        });
        onTryExit(true);
      } else {
        playSocialSfx("trap", sfxEnabled);
        shakeRef.current = 12;
        spawnBurst(
          playerRef.current.x,
          playerRef.current.y,
          "#dc2626",
          32,
          150
        );
        playerRef.current.x = Math.max(
          BARRIER_2_X + 35,
          playerRef.current.x - 58
        );
        addPopup(
          playerRef.current.x,
          playerRef.current.y - 34,
          "함정 출구! 다시 확인하세요",
          "#9b2c2c"
        );
        setFieldChatter({
          speaker: getSeniorSpeaker(caseFile, "danger"),
          text: "위험해 준선! 그건 이상현상 함정 출구야! 선배 일지에 적힌 진짜 탈출법을 다시 확인해!",
          side: "left",
        });
        onTryExit(false);
        setActiveModal(null);
      }
    },
    [addPopup, caseFile, onTryExit, sfxEnabled, spawnBurst]
  );

  const handleDpadPress = useCallback((dx: number, dy: number) => {
    targetPointRef.current = null;
    dpadDirRef.current = { dx, dy };
  }, []);

  const handleDpadRelease = useCallback(() => {
    dpadDirRef.current = { dx: 0, dy: 0 };
  }, []);

  const modalNodeExitChoice =
    activeModal?.kind === "portal"
      ? exitChoices[activeModal.portalIndex]
      : null;

  const activeQuizModal = activeModal?.kind === "quiz" ? activeModal : null;
  const activeQuizQuestion = activeQuizModal?.question ?? null;
  const activeQuizPicked = activeQuizQuestion
    ? answers[activeQuizQuestion.id]
    : undefined;
  const activeQuizAnswered = activeQuizPicked !== undefined;
  const activeQuizCorrect =
    activeQuizAnswered &&
    activeQuizQuestion !== null &&
    activeQuizPicked === activeQuizQuestion.correctIndex;

  let quizDialogueSpeaker: RpgSpeaker | null = null;
  let quizDialogueSide: "left" | "right" = "left";
  let quizDialogueText = "";
  if (activeQuizQuestion) {
    const rescueIdx: 0 | 1 =
      activeQuizQuestion.id === rescueQ2.id ? 1 : 0;
    const speakerBefore =
      activeQuizQuestion.phase === "entity"
        ? getEntitySpeaker(caseFile)
        : activeQuizQuestion.phase === "rescue"
          ? getTrappedSpeaker(
              rescueIdx,
              activeQuizQuestion.trappedPerson,
              false
            )
          : getSeniorSpeaker(caseFile, "senior");
    const speakerAfter = activeQuizCorrect
      ? activeQuizQuestion.phase === "rescue"
        ? getTrappedSpeaker(rescueIdx, activeQuizQuestion.trappedPerson, true)
        : getJunseonSpeaker("victory")
      : getSeniorSpeaker(caseFile, "danger");
    quizDialogueSpeaker = activeQuizAnswered ? speakerAfter : speakerBefore;
    quizDialogueSide =
      activeQuizAnswered &&
      activeQuizCorrect &&
      activeQuizQuestion.phase !== "rescue"
        ? "right"
        : "left";
    quizDialogueText = activeQuizAnswered
      ? activeQuizCorrect
        ? activeQuizQuestion.phase === "rescue"
          ? `고마워요, 준선 요원! [${activeQuizQuestion.teachingPoint}] 기억을 되찾았어요. 안전하게 뒤따라갈게요!`
          : `정답이야! [${activeQuizQuestion.teachingPoint}] 이 개념으로 파동을 꺾었어!`
        : `조금 헷갈렸지? 핵심 포인트 [${activeQuizQuestion.teachingPoint}]를 꼭 기억하고 가자!`
      : activeQuizQuestion.sceneLead ??
        (activeQuizQuestion.phase === "entity"
          ? `감히 나의 발원지에 발을 들였느냐! 네가 이 역사 개념을 제대로 알고 있는지 시험해 보마!`
          : activeQuizQuestion.phase === "rescue"
            ? `저기요! 이상현상 속에 갇혀 나갈 수가 없어요. 제 기억을 되찾을 수 있게 도와주세요!`
            : `관문을 여는 열쇠 문제야. 차근차근 읽고 정답을 골라 보자!`);
  }

  return (
    <section className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden">
      {/* Top In-Game HUD Bar */}
      <div className="w-full min-w-0 rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e3a5f] px-3 py-1.5 text-[13px] font-bold text-white">
            <Compass className="h-3.5 w-3.5" />
            <span>현재 목표</span>
          </span>
          <p className="text-[14px] font-semibold text-stone-900 [word-break:keep-all]">
            {currentObjectiveText}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold tabular-nums">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 border border-amber-300 px-2.5 py-1 text-amber-900">
              <Flame className="h-3.5 w-3.5 text-amber-700" />
              <span>{combo}연속 콤보</span>
            </span>
          )}
          <span className="rounded-lg border border-stone-200 bg-[#f7f7f5] px-2.5 py-1 text-stone-800">
            정답 {runScore}/{bundle.allSix.length} · 구조 {rescuedThisRun}명
          </span>
          <button
            type="button"
            onClick={() => setActiveModal({ kind: "seniorLog" })}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-stone-800 hover:border-[#1e3a5f] transition-colors"
          >
            <ScrollText className="h-3.5 w-3.5 text-[#1e3a5f]" />
            <span>선배 일지</span>
          </button>
          <button
            type="button"
            aria-label={sfxEnabled ? "효과음 끄기" : "효과음 켜기"}
            onClick={() => setSfxEnabled((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-stone-700 hover:border-[#1e3a5f] transition-colors"
          >
            {sfxEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-stone-400" />
            )}
            <span>{sfxEnabled ? "효과음" : "무음"}</span>
          </button>
        </div>
      </div>

      {/* Warning banner if user just triggered a trap exit */}
      {exitAttemptWarning && !exitRitualDone && (
        <div className="rounded-xl border-2 border-[#9b2c2c] bg-[#fdf3f3] px-4 py-3 text-[13px] font-bold text-[#9b2c2c] flex items-center justify-between gap-3">
          <span>
            경고! 함정 출구입니다! [선배 일지]의 탈출 수칙을 다시 확인하고 다른 출구 포털로 가세요
          </span>
          <button
            type="button"
            onClick={() => setActiveModal({ kind: "seniorLog" })}
            className="shrink-0 rounded-lg bg-[#9b2c2c] px-3 py-1.5 text-[13px] font-bold text-white"
          >
            선배 일지 보기
          </button>
        </div>
      )}

      {/* Main 2D Field Canvas + Overlay Modal Container */}
      <div className="relative w-full min-w-0 max-w-full rounded-2xl border-2 border-[#1e3a5f]/30 bg-[#ede7da] overflow-hidden shadow-sm">
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          style={{ width: "100%", maxWidth: "100%", height: "auto" }}
          className="block w-full max-w-full aspect-[16/9] cursor-crosshair select-none touch-manipulation"
        />

        {/* Exit Ritual Complete Quick CTA Overlay */}
        {exitRitualDone && !activeModal && (
          <div className="absolute bottom-3 right-3 left-3 sm:left-auto rounded-xl border-2 border-emerald-500 bg-white/95 backdrop-blur-sm p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <span className="text-[13px] font-bold text-emerald-900">
              탈출 절차 확인 완료! 구출한 사람들과 귀환하세요
            </span>
            <Button
              type="button"
              onClick={onFinishRun}
              className="h-10 rounded-xl bg-emerald-800 text-white px-4 font-bold hover:bg-emerald-900"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>[{rescueItem.name}] 획득 · 내 탐사일지 작성</span>
            </Button>
          </div>
        )}

        {/* Interactive Overlay Modal inside Map Frame */}
        {activeModal && (
          <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[#1e3a5f]/30 bg-white p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
                <div className="space-y-0.5">
                  <p className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
                    {caseFile.code} · 제 {runNumber}차 현장 출동
                  </p>
                  <h3 className="font-serif text-xl font-bold text-stone-900">
                    {activeModal.kind === "seniorLog" && `${seniorLog.logCode}`}
                    {activeModal.kind === "entryRitual" && "구역 진입 절차 의식"}
                    {activeModal.kind === "itemPedestal" &&
                      `핵심 개념 장비 · ${entityItem.name}`}
                    {activeModal.kind === "quiz" && activeModal.titleLabel}
                    {activeModal.kind === "drill" && caseFile.drill.title}
                    {activeModal.kind === "portal" &&
                      `탈출 포털 ${activeModal.portalIndex === 0 ? "A" : "B"} 검증`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  aria-label="창 닫기"
                  className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:text-stone-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {activeModal.kind === "seniorLog" && (
                <div className="space-y-3.5 text-[14px]">
                  <RpgDialogueBox
                    speaker={getSeniorSpeaker(caseFile, "senior")}
                    text={`내가 먼저 [${caseFile.siteName}]을 조사하면서 정리한 요약과 진입·탈출 절대 수칙이야. 위기 때마다 꼭 확인해!`}
                    compact
                  />
                  <p className="rounded-xl border border-stone-200 bg-[#fafaf8] p-3.5 leading-relaxed text-stone-800 [word-break:keep-all]">
                    {seniorLog.summaryNarrative}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#1e3a5f]/30 bg-[#f5f8fb] p-3.5 space-y-1">
                      <p className="font-bold text-[#1e3a5f] text-[13px]">
                        진입 수칙
                      </p>
                      <p className="text-stone-800 [word-break:keep-all]">
                        {seniorLog.entryProtocol}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5 space-y-1">
                      <p className="font-bold text-emerald-900 text-[13px]">
                        탈출 수칙
                      </p>
                      <p className="text-stone-800 [word-break:keep-all]">
                        {seniorLog.exitProtocol}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {seniorLog.crisisResponses.map((cr, idx) => (
                      <div
                        key={cr.threat}
                        className="rounded-xl border border-stone-200 p-3 space-y-1"
                      >
                        <p className="text-[13px] font-bold text-[#9b2c2c]">
                          위기 {idx + 1}. {cr.threat}
                        </p>
                        <p className="text-[13px] text-stone-800">
                          대응법: {cr.countermeasure}
                        </p>
                      </div>
                    ))}
                  </div>
                  <SeniorMarginNotes notes={seniorLog.marginNotes} />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="rounded-xl bg-[#1e3a5f] text-white"
                    >
                      탐험으로 돌아가기
                    </Button>
                  </div>
                </div>
              )}

              {activeModal.kind === "entryRitual" && (
                <div className="space-y-4">
                  <RpgDialogueBox
                    speaker={getJunseonSpeaker(entryRitualDone ? "victory" : "agent")}
                    side="right"
                    text={
                      entryRitualDone
                        ? "진입 수칙을 모두 정확히 실행했어! 이제 관문 퀴즈 2개를 풀어 1차 결계를 열자"
                        : "여기가 이상현상 구역의 입구야! 선배 탐사일지에 적힌 진입 수칙을 빠짐없이 따라 해야 안으로 들어갈 수 있어"
                    }
                    compact
                  />
                  <p className="rounded-xl border border-[#1e3a5f]/30 bg-[#f5f8fb] p-4 text-[15px] leading-relaxed font-medium text-stone-900 [word-break:keep-all]">
                    {seniorLog.entryProtocol}
                  </p>
                  {entryRitualDone ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-[14px] font-bold text-emerald-900">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>구역 진입 절차 실행 완료</span>
                      </span>
                      <Button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="rounded-xl bg-emerald-800 text-white"
                      >
                        계속 이동하기
                      </Button>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        onClick={() => {
                          playSocialSfx("ritual", sfxEnabled);
                          spawnBurst(
                            MAP_NODES.entryAltar.x,
                            MAP_NODES.entryAltar.y,
                            "#1e3a5f",
                            24,
                            130
                          );
                          addPopup(
                            MAP_NODES.entryAltar.x,
                            MAP_NODES.entryAltar.y - 26,
                            "진입 수칙 실행!",
                            "#1e3a5f"
                          );
                          onExecuteEntryRitual();
                          setFieldChatter({
                            speaker: getJunseonSpeaker("agent"),
                            text: "좋아! 진입 수칙 실행 완료! 이제 위아래 관문 퀴즈 2개를 풀어 1차 결계를 열자!",
                            side: "right",
                          });
                          setActiveModal(null);
                        }}
                        className="h-11 rounded-xl bg-[#1e3a5f] text-white px-5 font-bold hover:bg-[#162c49]"
                      >
                        <DoorOpen className="h-4 w-4" />
                        <span>진입 절차 실행 · 구역 안으로 진입</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {activeModal.kind === "itemPedestal" && (
                <div className="space-y-4">
                  <RpgDialogueBox
                    speaker={
                      entityItemActivated
                        ? getJunseonSpeaker("victory")
                        : getSeniorSpeaker(caseFile, "senior")
                    }
                    side={entityItemActivated ? "right" : "left"}
                    text={
                      entityItemActivated
                        ? `[${entityItem.name}] 장착 완료! 이제 발원지 중앙의 이상 개체에게 맞서자!`
                        : `준선 요원! 이 제단에서 핵심 개념 장비 [${entityItem.name}]을 먼저 가동해야 이상 개체의 파동을 막아낼 수 있어`
                    }
                    compact
                  />
                  <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 space-y-2">
                    <p className="text-[13px] font-bold text-amber-900">
                      {entityItem.pageRef} · 핵심 개념 장비
                    </p>
                    <p className="font-serif text-lg font-bold text-stone-900">
                      {entityItem.name}
                    </p>
                    <p className="text-[14px] text-stone-700 leading-relaxed">
                      {entityItem.lore}
                    </p>
                    <p className="text-[13px] font-bold text-[#1e3a5f]">
                      핵심 암기: {entityItem.examCore}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => {
                        if (!entityItemActivated) {
                          playSocialSfx("ritual", sfxEnabled);
                          spawnBurst(
                            MAP_NODES.itemPedestal.x,
                            MAP_NODES.itemPedestal.y,
                            "#f59e0b",
                            24,
                            130
                          );
                          addPopup(
                            MAP_NODES.itemPedestal.x,
                            MAP_NODES.itemPedestal.y - 24,
                            "핵심 장비 장착 완료!",
                            "#b45309"
                          );
                          onActivateEntityItem();
                          setFieldChatter({
                            speaker: getJunseonSpeaker("victory"),
                            text: `[${entityItem.name}] 가동 완료! 이제 [${caseFile.entityName}]에게 다가가 정체를 밝혀내자!`,
                            side: "right",
                          });
                        }
                        setActiveModal(null);
                      }}
                      className="h-11 rounded-xl bg-[#9b2c2c] text-white px-5 font-bold hover:bg-[#7f2323]"
                    >
                      <span>
                        {entityItemActivated
                          ? "장비 가동 확인 완료 · 개체로 이동"
                          : "개념 장비 가동 & 대결 준비"}
                      </span>
                    </Button>
                  </div>
                </div>
              )}

              {activeQuizModal && activeQuizQuestion && quizDialogueSpeaker && (
                <div className="space-y-4">
                  <RpgDialogueBox
                    speaker={quizDialogueSpeaker}
                    side={quizDialogueSide}
                    text={quizDialogueText}
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-bold">
                      <span className="text-[#9b2c2c]">
                        {caseFile.pageRange} · 핵심 개념:{" "}
                        {activeQuizQuestion.conceptTitle}
                      </span>
                      {activeQuizModal.rescueMode &&
                        activeQuizQuestion.trappedPerson && (
                          <span className="text-[#1f513f]">
                            실종자: {activeQuizQuestion.trappedPerson}
                          </span>
                        )}
                    </div>
                    <p className="text-[16px] font-bold text-stone-900 leading-snug [word-break:keep-all] pt-1">
                      {activeQuizQuestion.prompt}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {activeQuizQuestion.options.map((opt, idx) => {
                      const isChosen = activeQuizPicked === idx;
                      const isRightOpt = idx === activeQuizQuestion.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={activeQuizAnswered}
                          onClick={() =>
                            handleOptionAnswerInModal(activeQuizQuestion, idx)
                          }
                          className={cn(
                            "rounded-xl border px-4 py-3 text-left text-[14px] font-medium transition-colors [word-break:keep-all]",
                            !activeQuizAnswered
                              ? "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f] hover:bg-[#f5f8fb]"
                              : isRightOpt
                                ? "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold"
                                : isChosen
                                  ? "border-[#9b2c2c] bg-[#fdf3f3] text-[#9b2c2c] font-semibold"
                                  : "border-stone-200 bg-stone-50 text-stone-400"
                          )}
                        >
                          <span className="font-bold mr-2 tabular-nums">
                            {idx + 1}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeQuizAnswered && (
                    <div
                      className={cn(
                        "rounded-xl border p-3.5 space-y-1.5 text-[14px]",
                        activeQuizCorrect
                          ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                          : "border-[#9b2c2c]/30 bg-[#fdf3f3] text-[#9b2c2c]"
                      )}
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 shrink-0" />
                        <span>
                          이번 문제의 가르침: {activeQuizQuestion.teachingPoint}
                        </span>
                      </p>
                      <p className="text-[13px] opacity-95 leading-relaxed [word-break:keep-all]">
                        {activeQuizQuestion.explanation}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end">
                      <Button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="rounded-xl bg-[#1e3a5f] text-white px-5"
                      >
                        {activeQuizAnswered
                          ? "확인 · 탐험 계속하기"
                          : "나중에 풀고 이동"}
                      </Button>
                    </div>
                  </div>
              )}

              {activeModal.kind === "drill" && (
                <div className="space-y-4">
                  <RpgDialogueBox
                    speaker={
                      drillDone || drillJustDone
                        ? getJunseonSpeaker("victory")
                        : getEntitySpeaker(caseFile)
                    }
                    side={drillDone || drillJustDone ? "right" : "left"}
                    text={
                      drillDone || drillJustDone
                        ? "격리 프로토콜 완수! 이상 개체의 폭주가 멈추고 3구역 결계가 열렸어!"
                        : "크르르... 네가 과연 뒤섞인 역사의 단서들을 올바르게 맞추고 나를 봉인할 수 있을까?"
                    }
                    compact
                  />
                  <CaseDrillRunner
                    drill={caseFile.drill}
                    completed={drillDone || drillJustDone}
                    onComplete={() => {
                      playSocialSfx("bossHit", sfxEnabled);
                      setDrillJustDone(true);
                      onDrillComplete();
                      setFieldChatter({
                        speaker: getJunseonSpeaker("victory"),
                        text: "개체 완전 격리 성공! 2차 결계가 열렸으니 3구역에 갇힌 실종자들을 구하러 가자!",
                        side: "right",
                      });
                    }}
                  />
                  {(drillDone || drillJustDone) && (
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="rounded-xl bg-emerald-800 text-white px-5 font-bold"
                      >
                        격리 완료! 3구역 실종자 구조하러 가기
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {activeModal.kind === "portal" && modalNodeExitChoice && (
                <div className="space-y-4">
                  <RpgDialogueBox
                    speaker={
                      exitRitualDone && modalNodeExitChoice.isTrueExit
                        ? getJunseonSpeaker("victory")
                        : getSeniorSpeaker(caseFile, "senior")
                    }
                    side={
                      exitRitualDone && modalNodeExitChoice.isTrueExit
                        ? "right"
                        : "left"
                    }
                    text={
                      exitRitualDone && modalNodeExitChoice.isTrueExit
                        ? "정확히 일치해! 구출한 분들과 함께 현실 세계로 탈출하자!"
                        : "조심해 준선! 잘못된 탈출법을 고르면 구역에 갇힐 수 있어. 선배 탐사일지에 적힌 탈출 수칙과 똑같은지 확인해 봐!"
                    }
                    compact
                  />
                  <div className="rounded-xl border border-stone-200 bg-[#fafaf8] p-4 space-y-1.5">
                    <p className="text-[13px] font-bold text-[#1e3a5f] inline-flex items-center gap-1.5">
                      <LogOut className="h-4 w-4" />
                      <span>이 포털이 안내하는 탈출 방법</span>
                    </p>
                    <p className="text-[15px] font-medium text-stone-900 leading-relaxed [word-break:keep-all]">
                      {modalNodeExitChoice.text}
                    </p>
                  </div>

                  {exitRitualDone && modalNodeExitChoice.isTrueExit ? (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-[14px] font-bold text-emerald-900 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>
                          올바른 탈출 수칙 확인 완료! 이제 구출한 사람들과 함께 현실로 돌아가 내 탐사일지를 작성할 수 있습니다
                        </span>
                      </div>
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          onClick={onFinishRun}
                          className="h-11 rounded-xl bg-emerald-800 text-white px-6 font-bold hover:bg-emerald-900"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          <span>[{rescueItem.name}] 획득 · 구역 탈출 & 내 탐사일지 작성</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setActiveModal({ kind: "seniorLog" })}
                        className="rounded-xl bg-white"
                      >
                        <ScrollText className="h-4 w-4" />
                        <span>선배 일지 탈출 수칙 확인</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handlePortalChoice(modalNodeExitChoice.isTrueExit)}
                        className="h-11 rounded-xl bg-[#9b2c2c] text-white px-5 font-bold hover:bg-[#7f2323]"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>이 탈출법으로 구역 나가기</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Classic RPG Live Character Portrait Dialogue Strip */}
      <RpgDialogueBox
        speaker={fieldChatter.speaker}
        text={fieldChatter.text}
        side={fieldChatter.side}
        variant="dark"
        compact
        actionLabel={exitRitualDone ? undefined : "선배 일지 열기"}
        onAction={
          exitRitualDone ? undefined : () => setActiveModal({ kind: "seniorLog" })
        }
      />

      {/* Bottom Interactive Controls Dock */}
      <div className="rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {/* Compact Cross D-Pad */}
          <div className="grid grid-cols-3 gap-1 w-[124px]" aria-label="2D 방향 조작 패드">
            <div />
            <button
              type="button"
              aria-label="위로 이동"
              onPointerDown={(e) => {
                e.preventDefault();
                handleDpadPress(0, -1);
              }}
              onPointerUp={handleDpadRelease}
              onPointerLeave={handleDpadRelease}
              onPointerCancel={handleDpadRelease}
              className="h-9 rounded-lg border border-stone-200 bg-[#f7f7f5] hover:bg-stone-200 active:bg-[#1e3a5f] active:text-white flex items-center justify-center touch-none select-none"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="왼쪽으로 이동"
              onPointerDown={(e) => {
                e.preventDefault();
                handleDpadPress(-1, 0);
              }}
              onPointerUp={handleDpadRelease}
              onPointerLeave={handleDpadRelease}
              onPointerCancel={handleDpadRelease}
              className="h-9 rounded-lg border border-stone-200 bg-[#f7f7f5] hover:bg-stone-200 active:bg-[#1e3a5f] active:text-white flex items-center justify-center touch-none select-none"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="아래로 이동"
              onPointerDown={(e) => {
                e.preventDefault();
                handleDpadPress(0, 1);
              }}
              onPointerUp={handleDpadRelease}
              onPointerLeave={handleDpadRelease}
              onPointerCancel={handleDpadRelease}
              className="h-9 rounded-lg border border-stone-200 bg-[#f7f7f5] hover:bg-stone-200 active:bg-[#1e3a5f] active:text-white flex items-center justify-center touch-none select-none"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="오른쪽으로 이동"
              onPointerDown={(e) => {
                e.preventDefault();
                handleDpadPress(1, 0);
              }}
              onPointerUp={handleDpadRelease}
              onPointerLeave={handleDpadRelease}
              onPointerCancel={handleDpadRelease}
              className="h-9 rounded-lg border border-stone-200 bg-[#f7f7f5] hover:bg-stone-200 active:bg-[#1e3a5f] active:text-white flex items-center justify-center touch-none select-none"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="text-[13px] text-stone-600 space-y-0.5 [word-break:keep-all]">
            <p className="font-bold text-stone-800">
              조작법: 방향키(WASD) · 맵 클릭 이동 · 스페이스바(또는 터치 패드)
            </p>
            <p className="hidden sm:block">
              노란빛이 도는 목표 지점이나 NPC에게 다가가 조사 버튼을 누르세요
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {exitRitualDone ? (
            <Button
              type="button"
              onClick={onFinishRun}
              className="h-11 rounded-xl bg-emerald-800 text-white px-5 font-bold hover:bg-emerald-900"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>구역 탈출 완료 · 내 탐사일지 쓰기</span>
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSmartActionButton}
              className="h-11 rounded-xl bg-[#1e3a5f] text-white px-5 font-bold hover:bg-[#162c49]"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>가까운 지점 조사 / 다음 목표 이동</span>
            </Button>
          )}
        </div>
      </div>

      {/* Bottom quick mini progress strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[13px] font-semibold">
        <div
          className={cn(
            "rounded-xl border px-3 py-2 flex items-center justify-between gap-2",
            barrier1Open
              ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
              : "border-stone-200 bg-white text-stone-700"
          )}
        >
          <span>1구역 진입 의식·관문</span>
          <span className="tabular-nums">
            {barrier1Open ? "통과" : `${entryRitualDone ? 1 : 0}/1 + ${bundle.entry.filter((q) => answers[q.id] !== undefined).length}/2`}
          </span>
        </div>
        <div
          className={cn(
            "rounded-xl border px-3 py-2 flex items-center justify-between gap-2",
            barrier2Open
              ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
              : "border-stone-200 bg-white text-stone-700"
          )}
        >
          <span>2구역 개체·드릴</span>
          <span className="tabular-nums">
            {barrier2Open ? "격리 완료" : `${bundle.entity.filter((q) => answers[q.id] !== undefined).length}/2 + ${drillDone || drillJustDone ? "1/1" : "0/1"}`}
          </span>
        </div>
        <div
          className={cn(
            "rounded-xl border px-3 py-2 flex items-center justify-between gap-2",
            exitRitualDone
              ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
              : "border-stone-200 bg-white text-stone-700"
          )}
        >
          <span>3구역 구조·탈출</span>
          <span className="tabular-nums">
            {exitRitualDone ? "탈출 가능" : `${bundle.rescue.filter((q) => answers[q.id] !== undefined).length}/2`}
          </span>
        </div>
      </div>
    </section>
  );
}
