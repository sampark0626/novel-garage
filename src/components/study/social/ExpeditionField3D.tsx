"use client";

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  DoorOpen,
  Eye,
  FileSearch,
  Flame,
  Footprints,
  LogOut,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  RotateCw,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { FXAAPass } from "three/examples/jsm/postprocessing/FXAAPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { CaseDrillRunner } from "@/components/study/social/CaseDrills";
import { RpgDialogueBox } from "@/components/study/social/RpgDialogueBox";
import { SeniorMarginNotes } from "@/components/study/social/SeniorMarginNotes";
import {
  FieldClueInspectorModal,
  QuizTextbookHint,
} from "@/components/study/social/TextbookStudyDrawer";
import { Button } from "@/components/ui/button";
import {
  animateArticulatedCharacter,
  animateHd2dStandee,
  buildHd2dStandee,
  buildInteractiveNode3D,
  buildSiteEnvProp,
  type BuiltNode3D,
  type CharacterAnimState,
} from "@/lib/study/social-3d-entities";
import {
  createAnimatedFlameMaterial,
  createCinematicTiltShiftPass,
  createFloatingWorldPopupSprite,
  createGodRayMaterial,
  createHexBarrierMaterial,
  createInstancedGrassField,
  createPortalVortexMaterial,
  createShockwaveRingMaterial,
  createSoftParticleTexture,
  createStylizedWaterMaterial,
} from "@/lib/study/social-3d-shaders";
import {
  createEerieBossTextures,
  createFloorVortexTexture,
  createHanokWallTextures,
  createStoneCourtyardTextures,
} from "@/lib/study/social-3d-textures";
import {
  BARRIER1_X,
  BARRIER2_X,
  getSiteWorldLayout,
  getTerrainHeight,
  WORLD_MAX_X,
  WORLD_MAX_Z,
  WORLD_MIN_X,
  WORLD_MIN_Z,
  type NodeKind,
} from "@/lib/study/social-3d-worlds";
import {
  getBgmThemeLabel,
  SocialBgmController,
  type BgmZone,
} from "@/lib/study/social-bgm";
import { getSiteMapTheme } from "@/lib/study/social-map-data";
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

interface ExpeditionField3DProps {
  caseFile: SocialCaseFile;
  bundle: ExpeditionRunBundle;
  answers: Record<string, number>;
  entryRitualDone: boolean;
  entityItemActivated: boolean;
  drillDone: boolean;
  exitRitualDone: boolean;
  exitAttemptWarning: boolean;
  exitChoices: Array<{ text: string; isTrueExit: boolean }>;
  inspectedClueIds: string[];
  runNumber: number;
  runScore: number;
  rescuedThisRun: number;
  combo: number;
  onExecuteEntryRitual: () => void;
  onActivateEntityItem: () => void;
  onInspectClue: (clueId: string) => void;
  onOpenTextbookDrawer: () => void;
  onSelectOption: (q: CaseQuestion, optionIdx: number) => void;
  onDrillComplete: () => void;
  onTryExit: (isTrueExit: boolean) => void;
  onFinishRun: () => void;
  onUnlockFixedItem: (itemId: string) => void;
  onSwitchTo2D?: () => void;
  onExitField?: () => void;
}

interface WorldNodeSpec {
  id: NodeKind;
  x: number;
  z: number;
  label: string;
  badge: string;
  unlocked: boolean;
  completed: boolean;
  isObjective: boolean;
}

type ActiveModal =
  | { kind: "seniorLog" }
  | { kind: "entryRitual" }
  | { kind: "itemPedestal" }
  | { kind: "clue"; clueIndex: number }
  | {
      kind: "quiz";
      question: CaseQuestion;
      titleLabel: string;
      rescueMode?: boolean;
    }
  | { kind: "drill" }
  | { kind: "portal"; portalIndex: 0 | 1 }
  | null;

const CASE_SKY_HEX: Record<string, number> = {
  "case-01": 0xdbe4ee,
  "case-02": 0xd5dee8,
  "case-03": 0xcbd5e1,
  "case-04": 0xe6dccb,
  "case-05": 0xe8dec8,
  "case-06": 0xcfd9e2,
  "case-07": 0xd7ded8,
  "case-08": 0xcad4de,
  "case-09": 0xc4ccd4,
};

const CASE_TIME_OF_DAY: Record<
  string,
  { elevDeg: number; azimDeg: number; turbidity: number; rayleigh: number }
> = {
  "case-01": { elevDeg: 22, azimDeg: 135, turbidity: 6, rayleigh: 1.6 },
  "case-02": { elevDeg: 24, azimDeg: 145, turbidity: 5.5, rayleigh: 1.45 },
  "case-03": { elevDeg: 7, azimDeg: 215, turbidity: 9, rayleigh: 2.6 },
  "case-04": { elevDeg: 32, azimDeg: 145, turbidity: 4.5, rayleigh: 1.3 },
  "case-05": { elevDeg: 16, azimDeg: 165, turbidity: 7, rayleigh: 1.9 },
  "case-06": { elevDeg: 24, azimDeg: 95, turbidity: 6.5, rayleigh: 1.8 },
  "case-07": { elevDeg: 28, azimDeg: 155, turbidity: 5.5, rayleigh: 1.4 },
  "case-08": { elevDeg: 10, azimDeg: 205, turbidity: 8.5, rayleigh: 2.4 },
  "case-09": { elevDeg: 6, azimDeg: 225, turbidity: 10, rayleigh: 2.9 },
};

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => {
          const mat = m as THREE.MeshStandardMaterial;
          if (mat.map) mat.map.dispose();
          m.dispose();
        });
      } else {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat.map && (obj as THREE.Sprite).isSprite) mat.map.dispose();
        mat.dispose();
      }
    }
  });
}

export function ExpeditionField3D({
  caseFile,
  bundle,
  answers,
  entryRitualDone,
  entityItemActivated,
  drillDone,
  exitRitualDone,
  exitAttemptWarning,
  exitChoices,
  inspectedClueIds,
  runNumber,
  runScore,
  rescuedThisRun,
  combo,
  onExecuteEntryRitual,
  onActivateEntityItem,
  onInspectClue,
  onOpenTextbookDrawer,
  onSelectOption,
  onDrillComplete,
  onTryExit,
  onFinishRun,
  onUnlockFixedItem,
  onSwitchTo2D,
  onExitField,
}: ExpeditionField3DProps) {
  const layout = useMemo(() => getSiteWorldLayout(caseFile.id), [caseFile.id]);
  const [cameraView, setCameraView] = useState<"third" | "first">("third");
  const [sprintToggle, setSprintToggle] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [immersiveMode, setImmersiveMode] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [drillJustDone, setDrillJustDone] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [fieldChatter, setFieldChatter] = useState<{
    speaker: RpgSpeaker;
    text: string;
    side: "left" | "right";
  }>(() => ({
    speaker: getSeniorSpeaker(caseFile, "senior"),
    text: `준선 요원, 넓어진 3D 유적지 [${caseFile.siteName}] 출동! 구석구석의 사료 돋보기도 감식하며 진입 제단으로 가자`,
    side: "left",
  }));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const playerStateRef = useRef<{
    x: number;
    z: number;
    yaw: number;
    charYaw: number;
    pitch: number;
    moving: boolean;
    sprinting: boolean;
    stepTimer: number;
    dustTimer: number;
  }>({
    x: layout.spawn.x,
    z: layout.spawn.z,
    yaw: 0,
    charYaw: 0,
    pitch: -0.05,
    moving: false,
    sprinting: false,
    stepTimer: 0,
    dustTimer: 0,
  });
  const walkTargetRef = useRef<{
    x: number;
    z: number;
    autoNode?: NodeKind;
  } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef<{ fwd: number; turn: number }>({ fwd: 0, turn: 0 });
  const cameraViewRef = useRef<"third" | "first">("third");
  const sprintToggleRef = useRef(false);
  const heroActionRef = useRef<{
    kind: "none" | "celebrate" | "cast";
    until: number;
  }>({ kind: "none", until: 0 });
  const trailRef = useRef<Array<{ x: number; z: number }>>([]);
  const shakeRef = useRef(0);
  const fxQueueRef = useRef<
    Array<
      | { kind: "burst"; x: number; y: number; z: number; color: number; count: number }
      | { kind: "beam"; sx: number; sz: number; tx: number; tz: number; color: number }
      | { kind: "ring"; x: number; z: number; color: number }
      | { kind: "dust"; x: number; z: number }
      | { kind: "popup"; x: number; y: number; z: number; text: string; bg: string }
    >
  >([]);
  const prevBarriersRef = useRef({ b1: false, b2: false });
  const bgmRef = useRef<SocialBgmController | null>(null);
  const bgmEnabledRef = useRef(true);
  const lastBgmStateRef = useRef<{ zone: BgmZone; bossActive: boolean }>({
    zone: 1,
    bossActive: true,
  });
  const activeInteractionNodeRef = useRef<NodeKind | null>(null);
  const hitStopRef = useRef(0);
  const bgmThemeLabel = useMemo(() => getBgmThemeLabel(caseFile.id), [caseFile.id]);

  useEffect(() => {
    const ctrl = new SocialBgmController();
    bgmRef.current = ctrl;
    ctrl.start(caseFile.id);
    ctrl.setEnabled(bgmEnabledRef.current);
    return () => {
      ctrl.stop();
      bgmRef.current = null;
    };
  }, [caseFile.id]);

  const toggleBgm = useCallback(() => {
    setBgmEnabled((prev) => {
      const next = !prev;
      bgmEnabledRef.current = next;
      if (bgmRef.current) {
        if (next) {
          bgmRef.current.start(caseFile.id);
        }
        bgmRef.current.setEnabled(next);
      }
      return next;
    });
  }, [caseFile.id]);

  const toggleImmersiveMode = useCallback(() => {
    setImmersiveMode((prev) => {
      const next = !prev;
      if (typeof document !== "undefined") {
        try {
          if (next && !document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
          } else if (!next && document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
          }
        } catch {
          // Ignore browser fullscreen API refusal
        }
      }
      return next;
    });
  }, []);

  const [, entityItem, rescueItem] = caseFile.fixedItems;
  const [entryItem] = caseFile.fixedItems;
  const { seniorLog } = caseFile;
  const theme = getSiteMapTheme(caseFile.id);
  const entityPortraitSrc = getEntitySpeaker(caseFile).avatarSrc;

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

  const worldNodes = useMemo<WorldNodeSpec[]>(() => {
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

    const c = layout.nodes;
    const clueDone = (idx: number) =>
      inspectedClueIds.includes(`clue-${caseFile.id}-${idx}`);

    return [
      {
        id: "seniorBoard",
        ...c.seniorBoard,
        label: "선배 탐사일지 게시판",
        badge: "일지 열람",
        unlocked: true,
        completed: true,
        isObjective: false,
      },
      {
        id: "entryAltar",
        ...c.entryAltar,
        label: "구역 진입 제단",
        badge: entryRitualDone ? "진입 의식 완료" : "진입 절차 실행",
        unlocked: true,
        completed: entryRitualDone,
        isObjective: firstObjective === "entryAltar",
      },
      {
        id: "gateQuiz1",
        ...c.gateQuiz1,
        label: `석등 관문 1 · ${gateQ1.conceptTitle}`,
        badge: answers[gateQ1.id] !== undefined ? "해독 완료" : "관문 퀴즈 1",
        unlocked: true,
        completed: answers[gateQ1.id] !== undefined,
        isObjective: firstObjective === "gateQuiz1",
      },
      {
        id: "gateQuiz2",
        ...c.gateQuiz2,
        label: `석등 관문 2 · ${gateQ2.conceptTitle}`,
        badge: answers[gateQ2.id] !== undefined ? "해독 완료" : "관문 퀴즈 2",
        unlocked: true,
        completed: answers[gateQ2.id] !== undefined,
        isObjective: firstObjective === "gateQuiz2",
      },
      {
        id: "clue1",
        ...c.clue1,
        label: "사료 돋보기 #1",
        badge: clueDone(0) ? "감식 완료" : "+15 RP 사료",
        unlocked: true,
        completed: clueDone(0),
        isObjective: false,
      },
      {
        id: "itemPedestal",
        ...c.itemPedestal,
        label: `유물 전시함 · ${entityItem.name}`,
        badge: entityItemActivated ? "장비 가동 중" : "개념 장비 획득",
        unlocked: barrier1Open,
        completed: entityItemActivated,
        isObjective: firstObjective === "itemPedestal",
      },
      {
        id: "entityQuiz1",
        ...c.entityQuiz1,
        label: `아종 개체 1 · ${entityQ1.conceptTitle}`,
        badge: answers[entityQ1.id] !== undefined ? "정화 완료" : "이상 개체 1차",
        unlocked: barrier1Open,
        completed: answers[entityQ1.id] !== undefined,
        isObjective: firstObjective === "entityQuiz1",
      },
      {
        id: "entityQuiz2",
        ...c.entityQuiz2,
        label: `아종 개체 2 · ${entityQ2.conceptTitle}`,
        badge: answers[entityQ2.id] !== undefined ? "정화 완료" : "이상 개체 2차",
        unlocked: barrier1Open,
        completed: answers[entityQ2.id] !== undefined,
        isObjective: firstObjective === "entityQuiz2",
      },
      {
        id: "clue2",
        ...c.clue2,
        label: "사료 돋보기 #2",
        badge: clueDone(1) ? "감식 완료" : "+15 RP 사료",
        unlocked: barrier1Open,
        completed: clueDone(1),
        isObjective: false,
      },
      {
        id: "clue3",
        ...c.clue3,
        label: "사료 돋보기 #3",
        badge: clueDone(2) ? "감식 완료" : "+15 RP 사료",
        unlocked: barrier1Open,
        completed: clueDone(2),
        isObjective: false,
      },
      {
        id: "drillConsole",
        ...c.drillConsole,
        label: caseFile.drill.title,
        badge: drillDone || drillJustDone ? "격리 완료" : "최종 격리 콘솔",
        unlocked: barrier1Open,
        completed: drillDone || drillJustDone,
        isObjective: firstObjective === "drillConsole",
      },
      {
        id: "rescue1",
        ...c.rescue1,
        label: `실종자: ${rescueQ1.trappedPerson ?? "첫 번째 연구원"}`,
        badge: answers[rescueQ1.id] !== undefined ? "구조 합류" : "구조 요청 1",
        unlocked: barrier2Open,
        completed: answers[rescueQ1.id] !== undefined,
        isObjective: firstObjective === "rescue1",
      },
      {
        id: "rescue2",
        ...c.rescue2,
        label: `실종자: ${rescueQ2.trappedPerson ?? "두 번째 연구원"}`,
        badge: answers[rescueQ2.id] !== undefined ? "구조 합류" : "구조 요청 2",
        unlocked: barrier2Open,
        completed: answers[rescueQ2.id] !== undefined,
        isObjective: firstObjective === "rescue2",
      },
      {
        id: "clue4",
        ...c.clue4,
        label: "사료 돋보기 #4",
        badge: clueDone(3) ? "감식 완료" : "+15 RP 사료",
        unlocked: barrier2Open,
        completed: clueDone(3),
        isObjective: false,
      },
      {
        id: "portalA",
        ...c.portalA,
        label: "석조 탈출 포털 A",
        badge: rescueQuizzesDone ? "탈출구 확인" : "구조 후 개방",
        unlocked: barrier2Open && rescueQuizzesDone,
        completed: exitRitualDone && exitChoices[0]?.isTrueExit,
        isObjective: firstObjective === "portalA",
      },
      {
        id: "portalB",
        ...c.portalB,
        label: "석조 탈출 포털 B",
        badge: rescueQuizzesDone ? "탈출구 확인" : "구조 후 개방",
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
    caseFile.id,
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
    inspectedClueIds,
    layout.nodes,
    rescueQ1,
    rescueQ2,
    rescueQuizzesDone,
  ]);

  const currentObjectiveText = useMemo(() => {
    if (!entryRitualDone) return "구역 진입 제단으로 걸어가 진입 수칙을 실행하세요";
    if (!entryQuizzesDone) return "석등 관문 2곳에서 퀴즈를 풀어 1차 결계를 여세요";
    if (!entityItemActivated) return `2구역 [${entityItem.name}] 전시함을 가동하세요`;
    if (!entityQuizzesDone) return `2구역 아종 개체 2곳을 정화하고 [${caseFile.entityName}]에 맞서세요`;
    if (!(drillDone || drillJustDone)) return "격리 콘솔 장치에서 최종 격리를 완료하세요";
    if (!rescueQuizzesDone) return "3구역 보호막에 갇힌 실종자 2명을 구출하세요";
    if (!exitRitualDone) return "석조 포털 A/B 중 선배 일지의 진짜 탈출 포털을 선택하세요";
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

  const openNodeModal = useCallback(
    (nodeId: NodeKind) => {
      playSocialSfx("interact", sfxEnabled);
      activeInteractionNodeRef.current = nodeId;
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
        case "clue1":
          setActiveModal({ kind: "clue", clueIndex: 0 });
          break;
        case "clue2":
          setActiveModal({ kind: "clue", clueIndex: 1 });
          break;
        case "clue3":
          setActiveModal({ kind: "clue", clueIndex: 2 });
          break;
        case "clue4":
          setActiveModal({ kind: "clue", clueIndex: 3 });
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
    [entityQ1, entityQ2, gateQ1, gateQ2, rescueQ1, rescueQ2, sfxEnabled]
  );

  const toggleCameraView = useCallback(() => {
    setCameraView((prev) => {
      const next = prev === "third" ? "first" : "third";
      cameraViewRef.current = next;
      playSocialSfx("interact", sfxEnabled);
      return next;
    });
  }, [sfxEnabled]);

  const toggleSprintMode = useCallback(() => {
    setSprintToggle((prev) => {
      const next = !prev;
      sprintToggleRef.current = next;
      return next;
    });
  }, []);

  const latestRef = useRef({
    worldNodes,
    barrier1Open,
    barrier2Open,
    rescueQuizzesDone,
    exitRitualDone,
    answers,
    rescueQ1,
    rescueQ2,
    ownedItemsCount,
    activeModal,
    sfxEnabled,
    entryItem,
    entityItem,
  });

  useEffect(() => {
    latestRef.current = {
      worldNodes,
      barrier1Open,
      barrier2Open,
      rescueQuizzesDone,
      exitRitualDone,
      answers,
      rescueQ1,
      rescueQ2,
      ownedItemsCount,
      activeModal,
      sfxEnabled,
      entryItem,
      entityItem,
    };
  }, [
    worldNodes,
    barrier1Open,
    barrier2Open,
    rescueQuizzesDone,
    exitRitualDone,
    answers,
    rescueQ1,
    rescueQ2,
    ownedItemsCount,
    activeModal,
    sfxEnabled,
    entryItem,
    entityItem,
  ]);

  // Keyboard listener (WASD/Arrows, Shift sprint, V perspective, Space interact)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (bgmEnabledRef.current) {
        bgmRef.current?.start(caseFile.id);
      }
      const code = e.code;
      if (code === "Escape") {
        setActiveModal(null);
        return;
      }
      if (latestRef.current.activeModal) return;

      if (code === "ShiftLeft" || code === "ShiftRight") {
        keysRef.current.add(code);
        return;
      }
      if (code === "KeyV") {
        e.preventDefault();
        toggleCameraView();
        return;
      }
      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "KeyW" ||
        code === "KeyA" ||
        code === "KeyS" ||
        code === "KeyD" ||
        code === "KeyQ" ||
        code === "KeyE"
      ) {
        e.preventDefault();
        keysRef.current.add(code);
        walkTargetRef.current = null;
      } else if (code === "Space" || code === "Enter") {
        e.preventDefault();
        const p = playerStateRef.current;
        const nodes = latestRef.current.worldNodes;
        let best: WorldNodeSpec | null = null;
        let bestDist = 5.2;
        for (const n of nodes) {
          if (!n.unlocked || n.completed) continue;
          const d = Math.hypot(n.x - p.x, n.z - p.z);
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
            walkTargetRef.current = { x: obj.x, z: obj.z, autoNode: obj.id };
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
  }, [caseFile.id, openNodeModal, toggleCameraView]);

  // Three.js WebGL Engine Setup & Main Loop (96m x 48m expanded world)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    const scene = new THREE.Scene();
    const skyHex = CASE_SKY_HEX[caseFile.id] ?? 0xdbe4ee;
    scene.background = new THREE.Color(skyHex);
    scene.fog = new THREE.FogExp2(skyHex, 0.0042);

    // Physically-based Atmospheric Sky (three/examples/jsm/objects/Sky.js)
    const sky = new Sky();
    sky.scale.setScalar(220);
    const tod = CASE_TIME_OF_DAY[caseFile.id] ?? CASE_TIME_OF_DAY["case-01"];
    const skyUniforms = sky.material.uniforms;
    skyUniforms["turbidity"].value = tod.turbidity;
    skyUniforms["rayleigh"].value = tod.rayleigh;
    skyUniforms["mieCoefficient"].value = 0.005;
    skyUniforms["mieDirectionalG"].value = 0.82;
    const sunVec = new THREE.Vector3();
    sunVec.setFromSphericalCoords(
      1,
      THREE.MathUtils.degToRad(90 - tod.elevDeg),
      THREE.MathUtils.degToRad(tod.azimDeg)
    );
    skyUniforms["sunPosition"].value.copy(sunVec);
    scene.add(sky);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 260);
    scene.add(camera);

    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let tiltShiftPass: ReturnType<typeof createCinematicTiltShiftPass> | null = null;
    let fxaaPass: FXAAPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(960, 540),
        0.19,
        0.35,
        1.32
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
      tiltShiftPass = createCinematicTiltShiftPass();
      composer.addPass(tiltShiftPass);
      fxaaPass = new FXAAPass();
      composer.addPass(fxaaPass);
    } catch {
      composer = null;
      bloomPass = null;
      tiltShiftPass = null;
      fxaaPass = null;
    }

    // Load Real Historic Site Photographs + Eerie Entity Portrait + HD-2D Standee Cutouts
    const texLoader = new THREE.TextureLoader();
    const panoTex = texLoader.load(theme.sitePhotoSrc);
    panoTex.colorSpace = THREE.SRGBColorSpace;
    panoTex.wrapS = THREE.RepeatWrapping;
    panoTex.repeat.set(4, 1);

    const muralTex = texLoader.load(theme.sitePhotoSrc);
    muralTex.colorSpace = THREE.SRGBColorSpace;

    const entityPortraitTex = texLoader.load(entityPortraitSrc);
    entityPortraitTex.colorSpace = THREE.SRGBColorSpace;

    const heroTex = texLoader.load("/images/social/hd2d/hero_junseon.png");
    heroTex.colorSpace = THREE.SRGBColorSpace;
    const heroBackTex = texLoader.load("/images/social/hd2d/hero_junseon_back.png");
    heroBackTex.colorSpace = THREE.SRGBColorSpace;
    const heroSideTex = texLoader.load("/images/social/hd2d/hero_junseon_side.png");
    heroSideTex.colorSpace = THREE.SRGBColorSpace;
    const seniorTex = texLoader.load("/images/social/hd2d/senior_guide.png");
    seniorTex.colorSpace = THREE.SRGBColorSpace;
    const trappedTex = texLoader.load("/images/social/hd2d/trapped_npc.png");
    trappedTex.colorSpace = THREE.SRGBColorSpace;
    const followerFrontTex = texLoader.load("/images/social/hd2d/follower_front.png");
    followerFrontTex.colorSpace = THREE.SRGBColorSpace;
    const followerBackTex = texLoader.load("/images/social/hd2d/follower_back.png");
    followerBackTex.colorSpace = THREE.SRGBColorSpace;
    const followerSideTex = texLoader.load("/images/social/hd2d/follower_side.png");
    followerSideTex.colorSpace = THREE.SRGBColorSpace;
    const useClockworkMinion =
      theme.landmarkStyle === "tramway" ||
      theme.landmarkStyle === "harbor" ||
      theme.landmarkStyle === "memorial";
    const minionTex = texLoader.load(
      useClockworkMinion
        ? "/images/social/hd2d/minion_clockwork.png"
        : "/images/social/hd2d/minion_eerie.png"
    );
    minionTex.colorSpace = THREE.SRGBColorSpace;

    // 360-degree Real Site Photo Panorama Cylinder around 96x48 Courtyard
    const panoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(74, 74, 34, 48, 1, true),
      new THREE.MeshBasicMaterial({
        map: panoTex,
        color: 0xd8d8dc,
        side: THREE.BackSide,
        fog: false,
      })
    );
    panoMesh.position.y = 14;
    scene.add(panoMesh);

    // Procedural PBR Stone Flagstones & Korean Brick Walls
    const stoneTex = createStoneCourtyardTextures(theme.groundBg, 22, 12);
    const pathTex = createStoneCourtyardTextures(theme.pathColor, 20, 3);
    const wallTex = createHanokWallTextures(18, 1);
    const eerieTex = createEerieBossTextures(theme.accentColor);
    const vortexTex = createFloorVortexTexture();

    // First-Person Brass Compass Prop
    const fpCompassGroup = new THREE.Group();
    const fpRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.65,
        roughness: 0.3,
      })
    );
    const fpDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.032, 18),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.3,
      })
    );
    fpCompassGroup.add(fpRing, fpDial);
    fpCompassGroup.rotation.set(Math.PI * 0.35, -0.3, 0.15);
    fpCompassGroup.position.set(0.36, -0.26, -0.62);
    fpCompassGroup.visible = false;
    camera.add(fpCompassGroup);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.52);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xfff7ed, 0.9);
    dirLight.position.set(22, 42, 24);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -52;
    dirLight.shadow.camera.right = 52;
    dirLight.shadow.camera.top = 30;
    dirLight.shadow.camera.bottom = -30;
    scene.add(dirLight);

    const bossLight = new THREE.PointLight(0xdc2626, 2.5, 24);
    bossLight.position.set(layout.bossPos.x, 3.2, layout.bossPos.z);
    scene.add(bossLight);

    // Expanded 114m x 62m Courtyard Ground & Granular Flagstone Paths
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xbcb6ac,
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.14,
      roughnessMap: stoneTex.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(114, 62), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xa59f95,
      map: pathTex.map,
      bumpMap: pathTex.bumpMap,
      bumpScale: 0.1,
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.3,
    });
    const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(92, 0.06, 5.4), pathMat);
    mainRoad.position.set(0, 0.02, 0);
    mainRoad.receiveShadow = true;
    scene.add(mainRoad);

    [-30, -9.5, 9.5, 26, 40.5].forEach((cx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.055, 32), pathMat);
      strip.position.set(cx, 0.02, 0);
      strip.receiveShadow = true;
      scene.add(strip);
    });

    // Tiered Stone Terraces matching getTerrainHeight(x, z)
    const terraceMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      roughness: 0.78,
      metalness: 0.08,
    });
    const bossDais = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 5.2, 0.52, 24),
      terraceMat
    );
    bossDais.position.set(0, 0.26, 0);
    bossDais.receiveShadow = true;
    bossDais.castShadow = true;
    const altarTerrace = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 3.0, 0.36, 16),
      terraceMat
    );
    altarTerrace.position.set(layout.nodes.entryAltar.x, 0.18, layout.nodes.entryAltar.z);
    altarTerrace.receiveShadow = true;
    const eastTerrace = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.36, 29.0),
      terraceMat
    );
    eastTerrace.position.set(40.8, 0.18, 0);
    eastTerrace.receiveShadow = true;
    scene.add(bossDais, altarTerrace, eastTerrace);

    // Perimeter Walls + Side Walls enclosing 96m x 48m world
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.08,
      roughness: 0.82,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: theme.roofColor,
      roughness: 0.55,
      metalness: 0.12,
    });
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.72 });

    const northWall = new THREE.Mesh(new THREE.BoxGeometry(98, 2.5, 0.8), wallMat);
    northWall.position.set(0, 1.25, -24);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    const northRoof = new THREE.Mesh(new THREE.BoxGeometry(99, 0.5, 1.6), roofMat);
    northRoof.position.set(0, 2.65, -24);
    const southWall = new THREE.Mesh(new THREE.BoxGeometry(98, 1.3, 0.8), wallMat);
    southWall.position.set(0, 0.65, 24);
    southWall.receiveShadow = true;
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 48.8), wallMat);
    westWall.position.set(-49, 0.9, 0);
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 48.8), wallMat);
    eastWall.position.set(49, 0.9, 0);
    scene.add(northWall, northRoof, southWall, westWall, eastWall);

    // 5 Museum-Grade Framed Real Site Photo Murals along North Courtyard
    const frameWoodMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      roughness: 0.55,
      metalness: 0.15,
    });
    const muralMat = new THREE.MeshStandardMaterial({
      map: muralTex,
      roughness: 0.48,
      metalness: 0.05,
    });
    const muralLightMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    [-34, -17, 0, 17, 34].forEach((mx) => {
      const backing = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.0, 0.28), frameWoodMat);
      backing.position.set(mx, 5.4, -23.4);
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 4.45), muralMat);
      photo.position.set(mx, 5.4, -23.22);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.36, 0.95), roofMat);
      canopy.position.set(mx, 8.05, -23.2);
      const barLight = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.1, 0.14), muralLightMat);
      barLight.position.set(mx, 7.82, -22.9);
      scene.add(backing, photo, canopy, barLight);
    });

    // Courtyard Stone Lantern Posts along East-West Avenue
    const glowBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    });
    [-40, -28, -16, -4, 8, 20, 32, 42].forEach((lx) => {
      [-21.5, 21.5].forEach((lz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.4, 0.55), pillarMat);
        post.position.set(lx, 1.2, lz);
        post.castShadow = true;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), glowBulbMat);
        bulb.position.set(lx, 2.55, lz);
        scene.add(post, bulb);
      });
    });

    // GLSL Shaders + GPU Instanced Stylized Grass Field + Volumetric God Rays + Crimson Boss Shockwaves
    const hexShieldMat = createHexBarrierMaterial(0xdc2626, 0xfbbf24, 0.56);
    const rescueCageMat = createHexBarrierMaterial(0x0ea5e9, 0x7dd3fc, 0.48);
    const portalVortexMat = createPortalVortexMaterial(0x38bdf8, 0x1e3a5f);
    const flameShaderMat = createAnimatedFlameMaterial();
    const waterShaderMat = createStylizedWaterMaterial();
    const godRayMat = createGodRayMaterial(0xfffbeb);
    const shockwaveMat = createShockwaveRingMaterial();
    const softParticleTex = createSoftParticleTexture(
      theme.particleKind === "ember" || theme.particleKind === "spark"
        ? "#fbbf24"
        : "#e0f2fe"
    );
    const grassField = createInstancedGrassField(caseFile.id);
    scene.add(grassField.mesh);

    [-32, -10, 10, 34].forEach((gx, gi) => {
      const rayCone = new THREE.Mesh(
        new THREE.ConeGeometry(3.8, 18, 16, 1, true),
        godRayMat
      );
      rayCone.position.set(gx, 9.0, gi % 2 === 0 ? -4 : 3);
      rayCone.rotation.z = 0.24;
      rayCone.rotation.x = 0.1;
      scene.add(rayCone);
    });

    const bossGroundY = getTerrainHeight(layout.bossPos.x, layout.bossPos.z);
    const shockwaveMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      shockwaveMat
    );
    shockwaveMesh.rotation.x = -Math.PI / 2;
    shockwaveMesh.position.set(layout.bossPos.x, bossGroundY + 0.08, layout.bossPos.z);
    scene.add(shockwaveMesh);

    // Site-specific 3D Environmental Architecture & Landmarks (tramcar, pavilions, towers, etc.)
    layout.envProps.forEach((spec) => {
      const prop = buildSiteEnvProp(spec, wallMat, roofMat, pillarMat, {
        flameMat: flameShaderMat,
        waterMat: waterShaderMat,
      });
      scene.add(prop);
    });

    // Tramway rails across full 92m main road on case-08
    if (theme.landmarkStyle === "tramway") {
      const railMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.78,
        roughness: 0.3,
      });
      [-0.85, 0.85].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(90, 0.09, 0.16), railMat);
        rail.position.set(0, 0.08, rz);
        scene.add(rail);
      });
    }

    // GLSL Hexagonal Force-Field Barriers (Zone 1->2 & Zone 2->3)
    function createBarrierMesh(bx: number) {
      const grp = new THREE.Group();
      grp.position.set(bx, 0, 0);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(46.4, 4.8), hexShieldMat);
      panel.rotation.y = Math.PI / 2;
      panel.position.y = 2.4;
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.16, 46.6),
        new THREE.MeshBasicMaterial({ color: 0xfca5a5 })
      );
      topBeam.position.y = 4.82;
      grp.add(panel, topBeam);
      scene.add(grp);
      return grp;
    }

    const barrier1Mesh = createBarrierMesh(BARRIER1_X);
    const barrier2Mesh = createBarrierMesh(BARRIER2_X);

    // Central Uncanny / Eerie Multi-Part 3D Boss Anomaly
    const vortexDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 10.5),
      new THREE.MeshBasicMaterial({
        map: vortexTex,
        transparent: true,
        depthWrite: false,
      })
    );
    vortexDecal.rotation.x = -Math.PI / 2;
    vortexDecal.position.set(layout.bossPos.x, 0.045, layout.bossPos.z);
    scene.add(vortexDecal);

    const bossGroup = new THREE.Group();
    bossGroup.position.set(layout.bossPos.x, 2.8, layout.bossPos.z);

    const bossCoreMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      emissive: 0xdc2626,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.35,
    });
    const bossCore = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.68, 0.2, 60, 10, 2, 3),
      bossCoreMat
    );

    const bossBillboardGroup = new THREE.Group();
    const portraitMat = new THREE.MeshStandardMaterial({
      map: entityPortraitTex,
      alphaMap: eerieTex.veilAlphaMap,
      emissiveMap: entityPortraitTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.5,
    });
    const bossPortraitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      portraitMat
    );
    const sigilMat = new THREE.MeshBasicMaterial({
      map: eerieTex.sigilMap,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bossSigilPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      sigilMat
    );
    bossSigilPlane.position.z = -0.15;
    bossBillboardGroup.add(bossSigilPlane, bossPortraitPlane);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.075, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
      })
    );
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.75, 0.065, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.6,
      })
    );

    const tentacleMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.4,
    });
    const tentacleTipMat = new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0xef4444,
      emissiveIntensity: 1.85,
    });
    const tentacles: Array<{
      pivot: THREE.Group;
      segments: THREE.Group[];
      baseAngle: number;
    }> = [];
    for (let t = 0; t < 8; t++) {
      const baseAngle = (Math.PI * 2 * t) / 8;
      const pivot = new THREE.Group();
      pivot.rotation.y = baseAngle;
      const segments: THREE.Group[] = [];
      let parentNode: THREE.Object3D = pivot;
      for (let s = 0; s < 5; s++) {
        const segPivot = new THREE.Group();
        segPivot.position.set(s === 0 ? 0.65 : 0.56, 0, 0);
        const rTop = 0.16 - s * 0.025;
        const rBot = 0.19 - s * 0.025;
        const limb = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rBot, 0.6, 8),
          tentacleMat
        );
        limb.rotation.z = Math.PI / 2;
        limb.position.x = 0.28;
        segPivot.add(limb);
        if (s === 4) {
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), tentacleTipMat);
          tip.position.x = 0.6;
          segPivot.add(tip);
        }
        parentNode.add(segPivot);
        segments.push(segPivot);
        parentNode = segPivot;
      }
      bossGroup.add(pivot);
      tentacles.push({ pivot, segments, baseAngle });
    }

    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });
    const bossShards: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const sh = new THREE.Mesh(new THREE.TetrahedronGeometry(0.28, 0), shardMat);
      bossGroup.add(sh);
      bossShards.push(sh);
    }

    const eyeOrbMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.9,
    });
    const bossEyeOrbs: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), eyeOrbMat);
      bossGroup.add(orb);
      bossEyeOrbs.push(orb);
    }

    bossGroup.add(bossCore, bossBillboardGroup, ring1, ring2);
    scene.add(bossGroup);

    // Articulated Player 3D Character + Followers
    const heroRig = buildHd2dStandee({
      texture: heroTex,
      directionalTextures: {
        front: heroTex,
        back: heroBackTex,
        side: heroSideTex,
      },
      width: 1.65,
      height: 2.38,
      role: "hero",
    });
    heroRig.group.position.set(
      layout.spawn.x,
      getTerrainHeight(layout.spawn.x, layout.spawn.z),
      layout.spawn.z
    );
    scene.add(heroRig.group);

    const heroOrbs: THREE.Mesh[] = [
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: 0x3b82f6,
          emissive: 0x2563eb,
          emissiveIntensity: 1.4,
        })
      ),
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 1.4,
        })
      ),
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 1.4,
        })
      ),
    ];
    heroOrbs.forEach((orb) => {
      orb.visible = false;
      scene.add(orb);
    });

    const follower1 = buildHd2dStandee({
      texture: followerFrontTex,
      directionalTextures: {
        front: followerFrontTex,
        back: followerBackTex,
        side: followerSideTex,
      },
      width: 1.42,
      height: 2.15,
      role: "follower",
      tintHex: 0xf8fafc,
    });
    const follower2 = buildHd2dStandee({
      texture: followerFrontTex,
      directionalTextures: {
        front: followerFrontTex,
        back: followerBackTex,
        side: followerSideTex,
      },
      width: 1.42,
      height: 2.15,
      role: "follower",
      tintHex: 0xfef3c7,
    });
    follower1.group.visible = false;
    follower2.group.visible = false;
    scene.add(follower1.group, follower2.group);

    const followerStates = [
      { yaw: 0, spawned: false, rescuePos: layout.nodes.rescue1 },
      { yaw: 0, spawned: false, rescuePos: layout.nodes.rescue2 },
    ];

    // Diverse Interactive 3D Node Models (16 nodes: zero white cylinders!)
    const nodeBuiltMap = new Map<NodeKind, BuiltNode3D>();
    const clickableMeshes: THREE.Mesh[] = [];
    const shortLabels: Record<NodeKind, string> = {
      seniorBoard: "선배 일지 게시판",
      entryAltar: "구역 진입 제단",
      gateQuiz1: "석등 관문 1",
      gateQuiz2: "석등 관문 2",
      clue1: "사료 돋보기 #1",
      itemPedestal: "유물 전시함",
      entityQuiz1: "아종 개체 1",
      entityQuiz2: "아종 개체 2",
      clue2: "사료 돋보기 #2",
      clue3: "사료 돋보기 #3",
      drillConsole: "격리 콘솔",
      rescue1: "실종자 구출 1",
      rescue2: "실종자 구출 2",
      clue4: "사료 돋보기 #4",
      portalA: "석조 포털 A",
      portalB: "석조 포털 B",
    };

    (Object.keys(layout.nodes) as NodeKind[]).forEach((nodeId) => {
      const pos = layout.nodes[nodeId];
      const built = buildInteractiveNode3D(nodeId, shortLabels[nodeId], {
        flameMat: flameShaderMat,
        portalMat: portalVortexMat,
        cageMat: rescueCageMat,
        seniorTex,
        trappedTex,
        minionTex,
      });
      built.group.position.set(pos.x, getTerrainHeight(pos.x, pos.z), pos.z);
      scene.add(built.group);
      nodeBuiltMap.set(nodeId, built);
      clickableMeshes.push(built.hitMesh);
    });

    // Objective Vertical Beacon + 5 Floor Wayfinder Arrows guiding toward next goal
    const beaconMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.85, 9.5, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
      })
    );
    beaconMesh.position.y = 4.8;
    scene.add(beaconMesh);

    const floorArrows: THREE.Mesh[] = [];
    const arrowGeo = new THREE.ConeGeometry(0.28, 0.65, 3);
    arrowGeo.rotateX(Math.PI / 2);
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 5; i++) {
      const am = new THREE.Mesh(arrowGeo, arrowMat);
      am.position.y = 0.09;
      am.visible = false;
      scene.add(am);
      floorArrows.push(am);
    }

    // Soft Radial-Halo Ambient Particles across 96m x 48m courtyard
    const ambientCount = 130;
    const ambientPos = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = ((i * 11.7) % 94) - 47;
      ambientPos[i * 3 + 1] = 0.6 + ((i * 2.9) % 8.5);
      ambientPos[i * 3 + 2] = ((i * 7.3) % 46) - 23;
    }
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute("position", new THREE.BufferAttribute(ambientPos, 3));
    const ambientMat = new THREE.PointsMaterial({
      color:
        theme.particleKind === "ember" || theme.particleKind === "spark"
          ? 0xfbbf24
          : 0xf8fafc,
      map: softParticleTex,
      size: 0.48,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(ambientGeo, ambientMat));

    const activeBursts: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
    }> = [];
    const activePopups: Array<{
      sprite: THREE.Sprite;
      life: number;
      maxLife: number;
    }> = [];
    const activeBeams: Array<{
      mesh: THREE.Mesh;
      sx: number;
      sz: number;
      tx: number;
      tz: number;
      progress: number;
      color: number;
    }> = [];
    const activeRings: Array<{
      mesh: THREE.Mesh;
      life: number;
    }> = [];

    function syncSize() {
      if (!container) return;
      const w = Math.max(260, container.clientWidth);
      const ch = container.clientHeight;
      const h = ch > 220 ? ch : Math.max(150, Math.round((w * 9) / 16));
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.setSize(w, h);
      }
      if (fxaaPass) {
        fxaaPass.setSize(w * dpr, h * dpr);
      }
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const dragState = {
      down: false,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: 0,
    };
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    function onPointerDown(e: PointerEvent) {
      if (bgmEnabledRef.current) {
        bgmRef.current?.start(caseFile.id);
      }
      if (latestRef.current.activeModal) return;
      dragState.down = true;
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      dragState.moved = 0;
    }

    function onPointerMove(e: PointerEvent) {
      if (!dragState.down || latestRef.current.activeModal) return;
      const dx = e.clientX - dragState.lastX;
      const dy = e.clientY - dragState.lastY;
      dragState.moved += Math.hypot(dx, dy);
      dragState.lastX = e.clientX;
      dragState.lastY = e.clientY;
      if (dragState.moved > 5) {
        playerStateRef.current.yaw += dx * 0.006;
        playerStateRef.current.pitch = Math.max(
          -0.42,
          Math.min(0.32, playerStateRef.current.pitch - dy * 0.004)
        );
      }
    }

    function onPointerUp(e: PointerEvent) {
      if (!dragState.down || !canvas) return;
      dragState.down = false;
      if (latestRef.current.activeModal || dragState.moved > 6) return;

      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const nodeHits = raycaster.intersectObjects(clickableMeshes, false);
      if (nodeHits.length > 0) {
        const hitId = nodeHits[0].object.userData?.nodeId as NodeKind | undefined;
        if (hitId) {
          const spec = latestRef.current.worldNodes.find((n) => n.id === hitId);
          if (spec && spec.unlocked) {
            const p = playerStateRef.current;
            if (Math.hypot(spec.x - p.x, spec.z - p.z) < 5.2) {
              openNodeModal(spec.id);
            } else {
              walkTargetRef.current = {
                x: spec.x,
                z: spec.z,
                autoNode: spec.id,
              };
            }
            return;
          }
        }
      }

      const groundHits = raycaster.intersectObject(groundMesh, false);
      if (groundHits.length > 0) {
        const pt = groundHits[0].point;
        const gx = Math.max(WORLD_MIN_X, Math.min(WORLD_MAX_X, pt.x));
        const gz = Math.max(WORLD_MIN_Z, Math.min(WORLD_MAX_Z, pt.z));
        walkTargetRef.current = { x: gx, z: gz };
        fxQueueRef.current.push({ kind: "ring", x: gx, z: gz, color: 0x1e3a5f });
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let rafId = 0;
    let prevTime = performance.now();

    function animate(now: number) {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const tSec = now / 1000;
      const st = latestRef.current;

      if (hitStopRef.current > 0) {
        hitStopRef.current = Math.max(0, hitStopRef.current - dt);
      }
      const simDt = hitStopRef.current > 0 ? dt * 0.08 : dt;

      // Step Custom GLSL Shaders + God Rays + Boss Crimson Shockwaves + GPU Wind Grass
      hexShieldMat.uniforms.uTime.value = tSec;
      rescueCageMat.uniforms.uTime.value = tSec;
      portalVortexMat.uniforms.uTime.value = tSec;
      flameShaderMat.uniforms.uTime.value = tSec;
      waterShaderMat.uniforms.uTime.value = tSec;
      godRayMat.uniforms.uTime.value = tSec;
      grassField.material.uniforms.uTime.value = tSec;

      shockwaveMesh.visible = !st.barrier2Open;
      if (shockwaveMesh.visible) {
        const shockP = (tSec * 0.42) % 1;
        shockwaveMat.uniforms.uProgress.value = shockP;
        const sc = 0.25 + shockP * 1.45;
        shockwaveMesh.scale.set(sc, sc, 1);
      }

      if (st.barrier1Open && !prevBarriersRef.current.b1) {
        prevBarriersRef.current.b1 = true;
        playSocialSfx("barrier", st.sfxEnabled);
        shakeRef.current = 0.35;
        onUnlockFixedItem(st.entryItem.id);
        fxQueueRef.current.push({
          kind: "burst",
          x: BARRIER1_X,
          y: 2.2,
          z: 0,
          color: 0xf59e0b,
          count: 28,
        });
        fxQueueRef.current.push({
          kind: "popup",
          x: BARRIER1_X,
          y: 3.4,
          z: 0,
          text: "1차 결계 해제!",
          bg: "#d97706",
        });
      }
      if (st.barrier2Open && !prevBarriersRef.current.b2) {
        prevBarriersRef.current.b2 = true;
        playSocialSfx("barrier", st.sfxEnabled);
        shakeRef.current = 0.42;
        onUnlockFixedItem(st.entityItem.id);
        fxQueueRef.current.push({
          kind: "burst",
          x: BARRIER2_X,
          y: 2.2,
          z: 0,
          color: 0x10b981,
          count: 32,
        });
        fxQueueRef.current.push({
          kind: "popup",
          x: BARRIER2_X,
          y: 3.4,
          z: 0,
          text: "2차 결계 해제!",
          bg: "#059669",
        });
      }

      barrier1Mesh.visible = !st.barrier1Open;
      barrier2Mesh.visible = !st.barrier2Open;

      const p = playerStateRef.current;
      const curZone: BgmZone = p.x < BARRIER1_X ? 1 : p.x < BARRIER2_X ? 2 : 3;
      const bossAlive = !st.barrier2Open;
      if (
        lastBgmStateRef.current.zone !== curZone ||
        lastBgmStateRef.current.bossActive !== bossAlive
      ) {
        lastBgmStateRef.current = { zone: curZone, bossActive: bossAlive };
        bgmRef.current?.setZoneState(curZone, bossAlive);
      }
      let moveFwd = 0;
      let moveStrafe = 0;
      let turnDelta = 0;
      const isSprint =
        sprintToggleRef.current ||
        keysRef.current.has("ShiftLeft") ||
        keysRef.current.has("ShiftRight");

      if (!st.activeModal) {
        const keys = keysRef.current;
        if (keys.has("KeyW") || keys.has("ArrowUp")) moveFwd += 1;
        if (keys.has("KeyS") || keys.has("ArrowDown")) moveFwd -= 1;
        if (keys.has("KeyD")) moveStrafe += 1;
        if (keys.has("KeyA")) moveStrafe -= 1;
        if (keys.has("ArrowLeft") || keys.has("KeyQ")) turnDelta -= 1;
        if (keys.has("ArrowRight") || keys.has("KeyE")) turnDelta += 1;

        moveFwd += dpadRef.current.fwd;
        turnDelta += dpadRef.current.turn;
      }

      if (turnDelta !== 0) {
        p.yaw += turnDelta * 2.15 * dt;
      }

      let vx = 0;
      let vz = 0;
      if (moveFwd !== 0 || moveStrafe !== 0) {
        const fX = Math.cos(p.yaw);
        const fZ = Math.sin(p.yaw);
        const rX = -Math.sin(p.yaw);
        const rZ = Math.cos(p.yaw);
        vx = fX * moveFwd + rX * moveStrafe;
        vz = fZ * moveFwd + rZ * moveStrafe;
      } else if (walkTargetRef.current && !st.activeModal) {
        const dx = walkTargetRef.current.x - p.x;
        const dz = walkTargetRef.current.z - p.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.85) {
          vx = dx / d;
          vz = dz / d;
          const targetAngle = Math.atan2(vz, vx);
          let yawDiff = targetAngle - p.yaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          p.yaw += yawDiff * Math.min(1, dt * 4.5);
        } else {
          const arrival = walkTargetRef.current.autoNode;
          walkTargetRef.current = null;
          if (arrival) {
            const spec = st.worldNodes.find((n) => n.id === arrival && n.unlocked);
            if (spec) openNodeModal(spec.id);
          }
        }
      }

      const vMag = Math.hypot(vx, vz);
      p.sprinting = isSprint;
      if (vMag > 0.05) {
        const speed = isSprint ? 14.8 : 9.4;
        let nx = Math.max(WORLD_MIN_X, Math.min(WORLD_MAX_X, p.x + (vx / vMag) * speed * dt));
        const nz = Math.max(WORLD_MIN_Z, Math.min(WORLD_MAX_Z, p.z + (vz / vMag) * speed * dt));

        if (!st.barrier1Open && nx > BARRIER1_X - 1.1) {
          nx = BARRIER1_X - 1.1;
          walkTargetRef.current = null;
        }
        if (!st.barrier2Open && nx > BARRIER2_X - 1.1) {
          nx = BARRIER2_X - 1.1;
          walkTargetRef.current = null;
        }

        p.x = nx;
        p.z = nz;
        p.moving = true;

        trailRef.current.unshift({ x: p.x, z: p.z });
        if (trailRef.current.length > 56) trailRef.current.pop();

        p.stepTimer += dt;
        const stepInterval = isSprint ? 0.18 : 0.25;
        if (p.stepTimer >= stepInterval) {
          p.stepTimer = 0;
          playSocialSfx("step", st.sfxEnabled);
        }
        p.dustTimer += dt;
        if (p.dustTimer >= (isSprint ? 0.11 : 0.2)) {
          p.dustTimer = 0;
          fxQueueRef.current.push({ kind: "dust", x: p.x, z: p.z });
        }
      } else {
        p.moving = false;
      }

      // HD-2D Hero Standee Motion + Terrain Elevation + 4-Way Directional Facing
      const heroY = getTerrainHeight(p.x, p.z);
      heroRig.group.position.set(p.x, heroY, p.z);
      if (vMag > 0.05) {
        p.charYaw = Math.atan2(vz, vx);
      } else if (
        st.activeModal !== null &&
        activeInteractionNodeRef.current &&
        (st.activeModal.kind === "entryRitual" ||
          st.activeModal.kind === "itemPedestal" ||
          st.activeModal.kind === "quiz" ||
          st.activeModal.kind === "portal")
      ) {
        const nodePos = layout.nodes[activeInteractionNodeRef.current];
        const faceYaw = Math.atan2(nodePos.z - p.z, nodePos.x - p.x);
        let fDiff = faceYaw - p.charYaw;
        while (fDiff > Math.PI) fDiff -= Math.PI * 2;
        while (fDiff < -Math.PI) fDiff += Math.PI * 2;
        p.charYaw += fDiff * Math.min(1, dt * 10);
      }

      const heroAction = heroActionRef.current;
      const actionActive = heroAction.kind !== "none" && now < heroAction.until;
      const heroAnim: CharacterAnimState =
        actionActive && heroAction.kind !== "none"
          ? heroAction.kind
          : p.moving
            ? isSprint
              ? "sprint"
              : "walk"
            : "idle";
      animateHd2dStandee(
        heroRig,
        heroAnim,
        tSec,
        1,
        camera.position,
        p.charYaw
      );

      const isFirst = cameraViewRef.current === "first";
      heroRig.group.visible = !isFirst;
      fpCompassGroup.visible = isFirst;
      if (isFirst) {
        fpCompassGroup.position.y =
          -0.26 + (p.moving ? Math.sin(tSec * (isSprint ? 16 : 11)) * 0.018 : 0);
      }

      heroOrbs.forEach((orb, idx) => {
        orb.visible = idx < st.ownedItemsCount && !isFirst;
        if (orb.visible) {
          const ang = tSec * 2.2 + (idx * Math.PI * 2) / Math.max(1, st.ownedItemsCount);
          orb.position.set(
            p.x + Math.cos(ang) * 1.25,
            heroY + 1.75 + Math.sin(tSec * 3 + idx) * 0.16,
            p.z + Math.sin(ang) * 1.25
          );
          orb.rotation.y += simDt * 2.5;
        }
      });

      // HD-2D Rescued Follower Standees (calm directional sprites, spawned from rescue cage)
      const r1Ok = st.answers[st.rescueQ1.id] === st.rescueQ1.correctIndex;
      const r2Ok = st.answers[st.rescueQ2.id] === st.rescueQ2.correctIndex;
      [
        { ok: r1Ok, rig: follower1, offset: 14, idx: 0 },
        { ok: r2Ok, rig: follower2, offset: 28, idx: 1 },
      ].forEach(({ ok, rig, offset, idx }) => {
        rig.group.visible = ok;
        if (ok) {
          const fState = followerStates[idx];
          if (!fState.spawned) {
            rig.group.position.set(
              fState.rescuePos.x,
              getTerrainHeight(fState.rescuePos.x, fState.rescuePos.z),
              fState.rescuePos.z
            );
            fState.spawned = true;
          }
          const tPt = trailRef.current[offset] ?? {
            x: p.x - Math.cos(p.charYaw) * (1.6 + idx * 1.4),
            z: p.z - Math.sin(p.charYaw) * (1.6 + idx * 1.4),
          };
          const fDx = tPt.x - rig.group.position.x;
          const fDz = tPt.z - rig.group.position.z;
          rig.group.position.x += fDx * Math.min(1, simDt * 8);
          rig.group.position.z += fDz * Math.min(1, simDt * 8);
          rig.group.position.y = getTerrainHeight(
            rig.group.position.x,
            rig.group.position.z
          );
          const fMoving = Math.hypot(fDx, fDz) > 0.08;
          const desiredYaw = fMoving ? Math.atan2(fDz, fDx) : p.charYaw;
          let fyDiff = desiredYaw - fState.yaw;
          while (fyDiff > Math.PI) fyDiff -= Math.PI * 2;
          while (fyDiff < -Math.PI) fyDiff += Math.PI * 2;
          fState.yaw += fyDiff * Math.min(1, simDt * (fMoving ? 12 : 6));
          animateHd2dStandee(
            rig,
            fMoving ? (isSprint ? "sprint" : "walk") : "idle",
            tSec + offset * 0.1,
            1,
            camera.position,
            fState.yaw
          );
        }
      });

      // Animate Central Uncanny Boss Vortex + 8 Writhing Tentacles
      bossCore.rotation.y += dt * (st.barrier2Open ? 0.45 : 2.1);
      bossCore.rotation.x += dt * 0.9;
      bossSigilPlane.rotation.z -= dt * (st.barrier2Open ? 0.25 : 0.95);
      bossBillboardGroup.lookAt(
        camera.position.x,
        bossGroup.position.y,
        camera.position.z
      );
      ring1.rotation.z += dt * 1.4;
      ring1.rotation.x = Math.PI * 0.35;
      ring2.rotation.y -= dt * 1.7;
      vortexDecal.rotation.z += dt * (st.barrier2Open ? 0.15 : 0.65);

      bossGroup.position.y = 2.8 + Math.sin(tSec * 2.2) * 0.2;
      bossGroup.scale.setScalar(
        st.barrier2Open ? 0.48 : 1 + Math.sin(tSec * 3.1) * 0.06
      );
      bossCoreMat.emissive.setHex(st.barrier2Open ? 0x10b981 : 0xdc2626);
      bossCoreMat.emissiveIntensity = st.barrier2Open ? 0.7 : 1.35;
      bossLight.color.setHex(st.barrier2Open ? 0x10b981 : 0xdc2626);
      bossLight.intensity = st.barrier2Open
        ? 1.1
        : 2.3 + Math.sin(tSec * 11) * 0.45 + Math.sin(tSec * 23) * 0.22;

      const tentacleSpread = st.barrier2Open ? 0.25 : 1;
      tentacles.forEach(({ pivot, segments, baseAngle }, ti) => {
        pivot.rotation.y =
          baseAngle + Math.sin(tSec * 1.3 + ti) * 0.18 * tentacleSpread;
        segments.forEach((seg, si) => {
          seg.rotation.z =
            Math.sin(tSec * 3.2 + ti * 0.9 + si * 0.65) * 0.34 * tentacleSpread;
          seg.rotation.y =
            Math.cos(tSec * 2.5 + ti * 1.1 + si * 0.5) * 0.22 * tentacleSpread;
        });
      });

      bossShards.forEach((sh, i) => {
        const ang = tSec * (1.1 + (i % 3) * 0.25) + (i * Math.PI * 2) / bossShards.length;
        const rad = 2.35 + (i % 2) * 0.5;
        sh.position.set(
          Math.cos(ang) * rad,
          Math.sin(tSec * 2.4 + i) * 0.85,
          Math.sin(ang) * rad
        );
        sh.rotation.x += dt * 1.8;
        sh.rotation.y += dt * 2.2;
      });

      bossEyeOrbs.forEach((orb, i) => {
        const ang = -tSec * 1.9 + (i * Math.PI) / 2;
        orb.position.set(
          Math.cos(ang) * 1.85,
          0.65 + Math.sin(tSec * 3.5 + i * 1.3) * 0.45,
          Math.sin(ang) * 1.85
        );
        orb.visible = !st.barrier2Open;
      });

      // Animate all 16 Diverse Interactive 3D Nodes
      let activeObjectiveNode: WorldNodeSpec | null = null;
      st.worldNodes.forEach((spec) => {
        if (spec.isObjective && spec.unlocked) activeObjectiveNode = spec;
        const built = nodeBuiltMap.get(spec.id);
        if (!built) return;
        built.group.visible =
          spec.id === "rescue1" || spec.id === "rescue2"
            ? st.answers[spec.id === "rescue1" ? st.rescueQ1.id : st.rescueQ2.id] ===
              undefined
            : true;

        if (built.cageMesh) {
          built.cageMesh.rotation.y += simDt * 1.1;
        }
        if (built.npcStandee) {
          animateHd2dStandee(
            built.npcStandee,
            spec.id === "seniorBoard"
              ? "guide"
              : spec.id.startsWith("rescue")
                ? "help"
                : "idle",
            tSec + spec.x * 0.1,
            1,
            camera.position
          );
        } else if (built.npcRig) {
          animateArticulatedCharacter(
            built.npcRig,
            spec.id === "seniorBoard" ? "guide" : "help",
            tSec + spec.x * 0.1
          );
        }
        if (built.minionTentacles) {
          built.minionTentacles.forEach(({ pivot, segments, baseAngle }, ti) => {
            const spread = spec.completed ? 0.25 : 1;
            pivot.rotation.y = baseAngle + Math.sin(tSec * 1.8 + ti) * 0.2 * spread;
            segments.forEach((seg, si) => {
              seg.rotation.z =
                Math.sin(tSec * 4.0 + ti + si * 0.7) * 0.32 * spread;
            });
          });
        }
        built.spinnerMeshes.forEach((m, idx) => {
          m.rotation.y += dt * (1.4 + idx * 0.35);
          if (spec.id === "portalA" || spec.id === "portalB") {
            m.rotation.z += dt * 1.6;
          }
        });
        if (built.ringMesh) {
          const mat = built.ringMesh.material as THREE.MeshBasicMaterial;
          if (spec.completed) {
            mat.color.setHex(0x10b981);
            mat.opacity = 0.65;
          } else if (spec.isObjective && spec.unlocked) {
            mat.color.setHex(0xf59e0b);
            mat.opacity = 0.55 + Math.sin(tSec * 5) * 0.3;
          } else if (!spec.unlocked) {
            mat.color.setHex(0x78716c);
            mat.opacity = 0.22;
          } else {
            mat.color.setHex(spec.id.startsWith("clue") ? 0x14b8a6 : 0x38bdf8);
            mat.opacity = 0.5;
          }
        }
        if (spec.id.startsWith("clue") && built.accentMesh instanceof THREE.Mesh) {
          const mMat = built.accentMesh.material as THREE.MeshStandardMaterial;
          if (spec.completed) {
            mMat.color.setHex(0x10b981);
            mMat.emissive.setHex(0x059669);
          }
        }
      });

      // Objective Vertical Beacon & 3D Floor Wayfinder Chevrons
      if (activeObjectiveNode) {
        const obj = activeObjectiveNode as WorldNodeSpec;
        beaconMesh.visible = true;
        beaconMesh.position.set(obj.x, 4.8, obj.z);
        beaconMesh.rotation.y += dt * 1.4;

        const dx = obj.x - p.x;
        const dz = obj.z - p.z;
        const dist = Math.hypot(dx, dz);
        const dirAng = Math.atan2(dx, dz);
        floorArrows.forEach((am, idx) => {
          const frac = (idx + 1) / (floorArrows.length + 1);
          const stepDist = Math.min(dist - 1.2, 2.2 + idx * 2.4 + ((tSec * 2.5) % 1.4));
          if (dist > 3.5 && stepDist < dist - 0.8) {
            am.visible = true;
            am.position.set(
              p.x + (dx / dist) * (frac * Math.min(dist, 14)),
              0.12 + Math.sin(tSec * 6 - idx) * 0.04,
              p.z + (dz / dist) * (frac * Math.min(dist, 14))
            );
            am.rotation.y = dirAng;
          } else {
            am.visible = false;
          }
        });
      } else {
        beaconMesh.visible = false;
        floorArrows.forEach((am) => {
          am.visible = false;
        });
      }

      // Consume queued FX (bursts, laser beams, ground rings, footstep dust)
      while (fxQueueRef.current.length > 0) {
        const ev = fxQueueRef.current.shift();
        if (!ev) break;
        if (ev.kind === "burst") {
          for (let i = 0; i < ev.count; i++) {
            const ang = (Math.PI * 2 * i) / ev.count;
            const spd = 2.8 + (i % 5) * 0.9;
            const pm = new THREE.Mesh(
              new THREE.SphereGeometry(0.15, 6, 6),
              new THREE.MeshBasicMaterial({ color: ev.color, transparent: true })
            );
            pm.position.set(ev.x, ev.y, ev.z);
            scene.add(pm);
            activeBursts.push({
              mesh: pm,
              vx: Math.cos(ang) * spd,
              vy: 2.3 + (i % 4) * 0.7,
              vz: Math.sin(ang) * spd,
              life: 0,
              maxLife: 0.85,
            });
          }
        } else if (ev.kind === "dust") {
          const dm = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 6, 6),
            new THREE.MeshBasicMaterial({
              color: 0xe7e5e4,
              transparent: true,
              opacity: 0.6,
            })
          );
          dm.position.set(ev.x, 0.14, ev.z);
          scene.add(dm);
          activeBursts.push({
            mesh: dm,
            vx: (Math.random() - 0.5) * 0.9,
            vy: 0.85,
            vz: (Math.random() - 0.5) * 0.9,
            life: 0,
            maxLife: 0.42,
          });
        } else if (ev.kind === "beam") {
          const bm = new THREE.Mesh(
            new THREE.SphereGeometry(0.36, 10, 10),
            new THREE.MeshBasicMaterial({ color: ev.color })
          );
          bm.position.set(ev.sx, 1.5, ev.sz);
          scene.add(bm);
          activeBeams.push({
            mesh: bm,
            sx: ev.sx,
            sz: ev.sz,
            tx: ev.tx,
            tz: ev.tz,
            progress: 0,
            color: ev.color,
          });
        } else if (ev.kind === "ring") {
          const rm = new THREE.Mesh(
            new THREE.RingGeometry(0.24, 0.44, 24),
            new THREE.MeshBasicMaterial({
              color: ev.color,
              transparent: true,
              side: THREE.DoubleSide,
            })
          );
          rm.rotation.x = -Math.PI / 2;
          rm.position.set(ev.x, 0.08, ev.z);
          scene.add(rm);
          activeRings.push({ mesh: rm, life: 0 });
        } else if (ev.kind === "popup") {
          const ps = createFloatingWorldPopupSprite(ev.text, ev.bg);
          ps.position.set(ev.x, ev.y, ev.z);
          scene.add(ps);
          activePopups.push({ sprite: ps, life: 0, maxLife: 1.45 });
        }
      }

      for (let i = activePopups.length - 1; i >= 0; i--) {
        const pop = activePopups[i];
        pop.life += dt;
        pop.sprite.position.y += dt * 1.4;
        (pop.sprite.material as THREE.SpriteMaterial).opacity = Math.max(
          0,
          1 - Math.max(0, pop.life - 0.5) / (pop.maxLife - 0.5)
        );
        if (pop.life >= pop.maxLife) {
          scene.remove(pop.sprite);
          const sm = pop.sprite.material as THREE.SpriteMaterial;
          sm.map?.dispose();
          sm.dispose();
          activePopups.splice(i, 1);
        }
      }

      for (let i = activeBursts.length - 1; i >= 0; i--) {
        const b = activeBursts[i];
        b.life += dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.vy -= 4.8 * dt;
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0,
          1 - b.life / b.maxLife
        );
        if (b.life >= b.maxLife) {
          scene.remove(b.mesh);
          disposeObjectTree(b.mesh);
          activeBursts.splice(i, 1);
        }
      }

      for (let i = activeBeams.length - 1; i >= 0; i--) {
        const b = activeBeams[i];
        b.progress += dt * 3.2;
        b.mesh.position.set(
          b.sx + (b.tx - b.sx) * b.progress,
          1.5 + b.progress * 1.1,
          b.sz + (b.tz - b.sz) * b.progress
        );
        if (b.progress >= 1) {
          playSocialSfx("bossHit", st.sfxEnabled);
          shakeRef.current = 0.32;
          hitStopRef.current = 0.08;
          fxQueueRef.current.push({
            kind: "burst",
            x: b.tx,
            y: 2.6,
            z: b.tz,
            color: b.color,
            count: 22,
          });
          scene.remove(b.mesh);
          disposeObjectTree(b.mesh);
          activeBeams.splice(i, 1);
        }
      }

      for (let i = activeRings.length - 1; i >= 0; i--) {
        const r = activeRings[i];
        r.life += dt;
        const sc = 1 + r.life * 4.5;
        r.mesh.scale.set(sc, sc, sc);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0,
          1 - r.life / 0.45
        );
        if (r.life >= 0.45) {
          scene.remove(r.mesh);
          disposeObjectTree(r.mesh);
          activeRings.splice(i, 1);
        }
      }

      // Drift atmospheric motes
      const posAttr = ambientGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ambientCount; i++) {
        let ny = posAttr.getY(i) - dt * 0.55;
        let nx = posAttr.getX(i) - dt * 0.55;
        if (ny < 0.2) ny = 8.0;
        if (nx < -47) nx = 47;
        posAttr.setXY(i, nx, ny);
      }
      posAttr.needsUpdate = true;

      // Smooth Sprint Camera FOV Kick (56 -> 63 deg) & Follow Camera
      const targetFov = !isFirst && p.moving && isSprint ? 63 : 56;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7);
        camera.updateProjectionMatrix();
      }

      // Smooth 1st-Person vs 3rd-Person Camera for 96m x 48m World
      const fx = Math.cos(p.yaw);
      const fz = Math.sin(p.yaw);
      let shakeX = 0;
      let shakeY = 0;
      if (shakeRef.current > 0) {
        shakeX = Math.sin(now * 0.35) * shakeRef.current;
        shakeY = Math.cos(now * 0.45) * shakeRef.current;
        shakeRef.current = Math.max(0, shakeRef.current - dt * 1.4);
      }

      const dockActive =
        st.activeModal !== null &&
        (st.activeModal.kind === "entryRitual" ||
          st.activeModal.kind === "itemPedestal" ||
          st.activeModal.kind === "quiz" ||
          st.activeModal.kind === "portal");

      if (dockActive && activeInteractionNodeRef.current) {
        const nodePos = layout.nodes[activeInteractionNodeRef.current];
        const midX = (p.x + nodePos.x) * 0.5;
        const midZ = (p.z + nodePos.z) * 0.5;
        const midY = getTerrainHeight(midX, midZ);
        const dx = nodePos.x - p.x;
        const dz = nodePos.z - p.z;
        const dLen = Math.max(1.2, Math.hypot(dx, dz));
        const perpX = -dz / dLen;
        const perpZ = dx / dLen;
        const camDest = new THREE.Vector3(
          midX + perpX * 6.2 - (dx / dLen) * 2.1 + shakeX,
          midY + 3.0 + shakeY,
          midZ + perpZ * 6.2 - (dz / dLen) * 2.1
        );
        camera.position.lerp(camDest, Math.min(1, dt * 6));
        camera.lookAt(midX, midY + 0.52, midZ);
      } else if (isFirst) {
        camera.position.set(p.x + shakeX, heroY + 1.82 + shakeY, p.z);
        const lookDist = 12;
        const cp = Math.cos(p.pitch);
        const sp = Math.sin(p.pitch);
        camera.lookAt(
          p.x + fx * cp * lookDist,
          heroY + 1.82 + sp * lookDist,
          p.z + fz * cp * lookDist
        );
      } else {
        const targetCamX = p.x - fx * 9.5 + shakeX;
        const targetCamY = heroY + 5.4 - p.pitch * 3.2 + shakeY;
        const targetCamZ = p.z - fz * 9.5;
        camera.position.lerp(
          new THREE.Vector3(targetCamX, targetCamY, targetCamZ),
          Math.min(1, dt * 8)
        );
        camera.lookAt(p.x + fx * 2.8, heroY + 1.45, p.z + fz * 2.8);
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Draw enlarged 196 x 104 2D Mini-Radar overlay (X: -48..48, Z: -24..24)
      const radar = radarCanvasRef.current;
      const rctx = radar?.getContext("2d");
      if (radar && rctx) {
        const rw = radar.width;
        const rh = radar.height;
        rctx.clearRect(0, 0, rw, rh);
        rctx.fillStyle = "rgba(15, 23, 42, 0.82)";
        rctx.fillRect(0, 0, rw, rh);

        const toRx = (wx: number) => ((wx + 48) / 96) * rw;
        const toRz = (wz: number) => ((wz + 24) / 48) * rh;

        rctx.strokeStyle = st.barrier1Open ? "#10b981" : "#ef4444";
        rctx.lineWidth = 1.5;
        rctx.beginPath();
        rctx.moveTo(toRx(BARRIER1_X), 4);
        rctx.lineTo(toRx(BARRIER1_X), rh - 4);
        rctx.stroke();

        rctx.strokeStyle = st.barrier2Open ? "#10b981" : "#ef4444";
        rctx.beginPath();
        rctx.moveTo(toRx(BARRIER2_X), 4);
        rctx.lineTo(toRx(BARRIER2_X), rh - 4);
        rctx.stroke();

        // Main Boss marker
        rctx.fillStyle = st.barrier2Open ? "#34d399" : "#ef4444";
        rctx.beginPath();
        rctx.arc(toRx(layout.bossPos.x), toRz(layout.bossPos.z), 4.2, 0, Math.PI * 2);
        rctx.fill();

        st.worldNodes.forEach((n) => {
          if (!n.unlocked) return;
          rctx.fillStyle = n.isObjective
            ? "#fbbf24"
            : n.completed
              ? "#34d399"
              : n.id.startsWith("clue")
                ? "#2dd4bf"
                : "#94a3b8";
          rctx.beginPath();
          rctx.arc(toRx(n.x), toRz(n.z), n.isObjective ? 4 : 2.5, 0, Math.PI * 2);
          rctx.fill();
        });

        const pxR = toRx(p.x);
        const pzR = toRz(p.z);
        rctx.save();
        rctx.translate(pxR, pzR);
        rctx.rotate(p.yaw);
        rctx.fillStyle = "#60a5fa";
        rctx.beginPath();
        rctx.moveTo(6.5, 0);
        rctx.lineTo(-4, -3.5);
        rctx.lineTo(-4, 3.5);
        rctx.closePath();
        rctx.fill();
        rctx.restore();
      }

      rafId = window.requestAnimationFrame(animate);
    }

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      composer?.dispose();
      tiltShiftPass?.dispose();
      sky.material.dispose();
      sky.geometry.dispose();
      hexShieldMat.dispose();
      rescueCageMat.dispose();
      portalVortexMat.dispose();
      flameShaderMat.dispose();
      waterShaderMat.dispose();
      godRayMat.dispose();
      shockwaveMat.dispose();
      softParticleTex.dispose();
      grassField.dispose();
      panoTex.dispose();
      muralTex.dispose();
      entityPortraitTex.dispose();
      heroTex.dispose();
      heroBackTex.dispose();
      heroSideTex.dispose();
      seniorTex.dispose();
      trappedTex.dispose();
      followerFrontTex.dispose();
      followerBackTex.dispose();
      followerSideTex.dispose();
      minionTex.dispose();
      stoneTex.dispose();
      pathTex.dispose();
      wallTex.dispose();
      eerieTex.dispose();
      vortexTex.dispose();
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
    };
  }, [
    caseFile.id,
    entityPortraitSrc,
    layout,
    onUnlockFixedItem,
    openNodeModal,
    theme.accentColor,
    theme.groundBg,
    theme.landmarkStyle,
    theme.particleKind,
    theme.pathColor,
    theme.roofColor,
    theme.sitePhotoSrc,
  ]);

  const handleSmartAction = useCallback(() => {
    const p = playerStateRef.current;
    let nearest: WorldNodeSpec | null = null;
    let bestD = 5.4;
    for (const n of worldNodes) {
      if (!n.unlocked || n.completed) continue;
      const d = Math.hypot(n.x - p.x, n.z - p.z);
      if (d < bestD) {
        bestD = d;
        nearest = n;
      }
    }
    if (nearest) {
      openNodeModal(nearest.id);
      return;
    }
    const obj = worldNodes.find((n) => n.unlocked && n.isObjective);
    if (obj) {
      walkTargetRef.current = { x: obj.x, z: obj.z, autoNode: obj.id };
    }
  }, [openNodeModal, worldNodes]);

  const handleOptionAnswerInModal = useCallback(
    (q: CaseQuestion, optIdx: number) => {
      if (answers[q.id] !== undefined) return;
      onSelectOption(q, optIdx);
      const isCorrect = optIdx === q.correctIndex;
      playSocialSfx(isCorrect ? "correct" : "wrong", sfxEnabled);

      if (q.phase === "entity") {
        const p = playerStateRef.current;
        heroActionRef.current = { kind: "cast", until: performance.now() + 950 };
        fxQueueRef.current.push({
          kind: "beam",
          sx: p.x,
          sz: p.z,
          tx: layout.bossPos.x,
          tz: layout.bossPos.z,
          color: isCorrect ? 0xf59e0b : 0x94a3b8,
        });
        if (isCorrect) {
          fxQueueRef.current.push({
            kind: "popup",
            x: layout.bossPos.x,
            y: 4.5,
            z: layout.bossPos.z,
            text: "개체 약화 성공!",
            bg: "#b45309",
          });
        }
        setFieldChatter(
          isCorrect
            ? {
                speaker: getJunseonSpeaker("victory"),
                text: `좋았어! [${q.conceptTitle}] 광선으로 이상 개체를 약화시켰어!`,
                side: "right",
              }
            : {
                speaker: getSeniorSpeaker(caseFile, "danger"),
                text: `앗 아깝다! 핵심 포인트 [${q.teachingPoint}], 꼭 기억해 두자!`,
                side: "left",
              }
        );
      } else if (q.phase === "rescue") {
        const pos =
          q.id === rescueQ1.id ? layout.nodes.rescue1 : layout.nodes.rescue2;
        const rIdx: 0 | 1 = q.id === rescueQ1.id ? 0 : 1;
        if (isCorrect) {
          playSocialSfx("rescue", sfxEnabled);
          heroActionRef.current = {
            kind: "celebrate",
            until: performance.now() + 1200,
          };
          fxQueueRef.current.push({
            kind: "burst",
            x: pos.x,
            y: 1.8,
            z: pos.z,
            color: 0x10b981,
            count: 24,
          });
          fxQueueRef.current.push({
            kind: "popup",
            x: pos.x,
            y: 3.5,
            z: pos.z,
            text: "실종자 구조 완료!",
            bg: "#047857",
          });
          setFieldChatter({
            speaker: getTrappedSpeaker(rIdx, q.trappedPerson, true),
            text: `구해주셔서 고마워요, 준선 요원! 뒤쪽에서 안전하게 따라갈게요!`,
            side: "left",
          });
        } else {
          setFieldChatter({
            speaker: getSeniorSpeaker(caseFile, "senior"),
            text: `긴급 후송 완료. [${q.teachingPoint}] 내용은 오답실에서 복습하자!`,
            side: "left",
          });
        }
      } else {
        const pos =
          q.id === gateQ1.id ? layout.nodes.gateQuiz1 : layout.nodes.gateQuiz2;
        if (isCorrect) {
          heroActionRef.current = {
            kind: "celebrate",
            until: performance.now() + 1000,
          };
        }
        fxQueueRef.current.push({
          kind: "burst",
          x: pos.x,
          y: 2.0,
          z: pos.z,
          color: isCorrect ? 0x1e3a5f : 0x9b2c2c,
          count: 18,
        });
        if (isCorrect) {
          fxQueueRef.current.push({
            kind: "popup",
            x: pos.x,
            y: 3.4,
            z: pos.z,
            text: "관문 해독 완료!",
            bg: "#1e3a5f",
          });
        }
        setFieldChatter(
          isCorrect
            ? {
                speaker: getJunseonSpeaker("victory"),
                text: `관문 해독 성공! (${q.teachingPoint})`,
                side: "right",
              }
            : {
                speaker: getSeniorSpeaker(caseFile, "danger"),
                text: `헷갈렸지? 핵심 기억: ${q.teachingPoint}`,
                side: "left",
              }
        );
      }
    },
    [
      answers,
      caseFile,
      gateQ1.id,
      layout.bossPos.x,
      layout.bossPos.z,
      layout.nodes.gateQuiz1,
      layout.nodes.gateQuiz2,
      layout.nodes.rescue1,
      layout.nodes.rescue2,
      onSelectOption,
      rescueQ1.id,
      sfxEnabled,
    ]
  );

  const handlePortalChoice = useCallback(
    (isTrueExit: boolean) => {
      if (isTrueExit) {
        playSocialSfx("victory", sfxEnabled);
        heroActionRef.current = {
          kind: "celebrate",
          until: performance.now() + 1400,
        };
        fxQueueRef.current.push({
          kind: "burst",
          x: layout.nodes.portalA.x,
          y: 2.2,
          z: layout.nodes.portalA.z,
          color: 0xf59e0b,
          count: 34,
        });
        setFieldChatter({
          speaker: getJunseonSpeaker("victory"),
          text: "해냈어! 올바른 탈출 수칙으로 구출한 분들과 함께 현실로 귀환하자!",
          side: "right",
        });
        onTryExit(true);
      } else {
        playSocialSfx("trap", sfxEnabled);
        shakeRef.current = 0.45;
        playerStateRef.current.x = Math.max(
          BARRIER2_X + 2.0,
          playerStateRef.current.x - 4.8
        );
        fxQueueRef.current.push({
          kind: "burst",
          x: playerStateRef.current.x,
          y: 1.4,
          z: playerStateRef.current.z,
          color: 0xdc2626,
          count: 24,
        });
        setFieldChatter({
          speaker: getSeniorSpeaker(caseFile, "danger"),
          text: "위험해 준선! 그건 함정 출구야! 선배 일지에 적힌 진짜 탈출 수칙을 다시 확인해!",
          side: "left",
        });
        onTryExit(false);
        setActiveModal(null);
      }
    },
    [caseFile, layout.nodes.portalA.x, layout.nodes.portalA.z, onTryExit, sfxEnabled]
  );

  const handleDpadPress = useCallback((fwd: number, turn: number) => {
    walkTargetRef.current = null;
    dpadRef.current = { fwd, turn };
  }, []);

  const handleDpadRelease = useCallback(() => {
    dpadRef.current = { fwd: 0, turn: 0 };
  }, []);

  const modalNodeExitChoice =
    activeModal?.kind === "portal" ? exitChoices[activeModal.portalIndex] : null;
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
    const rescueIdx: 0 | 1 = activeQuizQuestion.id === rescueQ2.id ? 1 : 0;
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
          ? `고마워요, 준선 요원! [${activeQuizQuestion.teachingPoint}] 기억을 되찾았어요. 뒤따라갈게요!`
          : `정답이야! [${activeQuizQuestion.teachingPoint}] 개념으로 이상 파동을 정화했어!`
        : `헷갈릴 수 있어! 핵심 포인트 [${activeQuizQuestion.teachingPoint}] 꼭 기억하자!`
      : activeQuizQuestion.sceneLead ??
        (activeQuizQuestion.phase === "entity"
          ? "감히 나의 발원지에 들어왔느냐! 역사 개념의 시험을 받아라!"
          : activeQuizQuestion.phase === "rescue"
            ? "도와주세요! 시간 결계 속에 갇혀 나갈 수가 없어요!"
            : "관문을 여는 열쇠 문제야. 차근차근 풀고 결계를 통과하자!");
  }

  const isBottomDockModal =
    activeModal !== null &&
    (activeModal.kind === "entryRitual" ||
      activeModal.kind === "itemPedestal" ||
      activeModal.kind === "quiz" ||
      activeModal.kind === "portal");

  if (webglFailed) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center space-y-3">
        <p className="font-serif text-lg font-bold text-stone-900">
          이 기기 브라우저에서는 3D 가속(WebGL)을 사용할 수 없습니다
        </p>
        <p className="text-[14px] text-stone-600">
          2D 캐릭터 탐험 모드로 전환해 같은 현장과 퀴즈를 바로 플레이할 수 있습니다
        </p>
        {onSwitchTo2D && (
          <Button
            type="button"
            onClick={onSwitchTo2D}
            className="rounded-xl bg-[#1e3a5f] text-white"
          >
            2D 캐릭터 탐험으로 전환하기
          </Button>
        )}
      </div>
    );
  }

  return (
    <section
      className={cn(
        immersiveMode
          ? "fixed inset-0 z-50 w-screen h-[100dvh] overflow-hidden bg-slate-950 flex flex-col"
          : "w-full min-w-0 max-w-full space-y-4 overflow-x-hidden"
      )}
    >
      {/* Top In-Game 3D HUD Bar */}
      <div
        className={cn(
          "w-full min-w-0 flex flex-wrap items-center justify-between gap-2.5",
          immersiveMode
            ? "shrink-0 bg-slate-950/85 backdrop-blur-md border-b border-white/15 px-3 py-2 text-white z-20"
            : "rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4"
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-bold",
              immersiveMode
                ? "bg-amber-400/20 border border-amber-400/40 text-amber-200"
                : "bg-[#1e3a5f] text-white text-[13px] px-3 py-1.5"
            )}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>현재 목표</span>
          </span>
          <p
            className={cn(
              "text-[13px] sm:text-[14px] font-semibold [word-break:keep-all]",
              immersiveMode ? "text-slate-100" : "text-stone-900"
            )}
          >
            {currentObjectiveText}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[12px] sm:text-[13px] font-bold tabular-nums">
          <button
            type="button"
            onClick={toggleCameraView}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              immersiveMode
                ? "border-sky-400/40 bg-slate-900/80 text-sky-200 hover:bg-sky-500/20"
                : "border-2 border-[#1e3a5f] bg-[#f5f8fb] text-[#1e3a5f] hover:bg-[#1e3a5f] hover:text-white"
            )}
          >
            {cameraView === "first" ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <User className="h-3.5 w-3.5" />
            )}
            <span>{cameraView === "first" ? "1인칭 (V)" : "3인칭 (V)"}</span>
          </button>

          <button
            type="button"
            onClick={toggleSprintMode}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              sprintToggle
                ? "border-amber-400 bg-amber-400/20 text-amber-200"
                : immersiveMode
                  ? "border-white/20 bg-slate-900/70 text-slate-200 hover:border-white/40"
                  : "border-stone-200 bg-white text-stone-700 hover:border-[#1e3a5f]"
            )}
          >
            <Footprints className="h-3.5 w-3.5" />
            <span>{sprintToggle ? "달리기 ON" : "달리기"}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTextbookDrawer}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              immersiveMode
                ? "border-teal-400/40 bg-teal-950/60 text-teal-200 hover:bg-teal-900/60"
                : "border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100"
            )}
          >
            <FileSearch className="h-3.5 w-3.5" />
            <span>교과서 돋보기 ({inspectedClueIds.length}/4)</span>
          </button>

          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 border border-amber-400/40 px-2 py-1 text-amber-200">
              <Flame className="h-3.5 w-3.5 text-amber-300" />
              <span>{combo}콤보</span>
            </span>
          )}
          <span
            className={cn(
              "rounded-lg border px-2.5 py-1",
              immersiveMode
                ? "border-white/15 bg-slate-900/70 text-slate-200"
                : "border-stone-200 bg-[#f7f7f5] text-stone-800"
            )}
          >
            정답 {runScore}/{bundle.allSix.length} · 구조 {rescuedThisRun}명
          </span>
          <button
            type="button"
            onClick={() => setActiveModal({ kind: "seniorLog" })}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              immersiveMode
                ? "border-white/20 bg-slate-900/70 text-slate-100 hover:border-amber-300/60"
                : "border-stone-200 bg-white text-stone-800 hover:border-[#1e3a5f]"
            )}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>선배 일지</span>
          </button>
          <button
            type="button"
            title={`배경음악 테마: ${bgmThemeLabel}`}
            aria-label={bgmEnabled ? "BGM 끄기" : "BGM 켜기"}
            onClick={toggleBgm}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              bgmEnabled
                ? immersiveMode
                  ? "border-amber-400/45 bg-amber-500/20 text-amber-200"
                  : "border-amber-400 bg-amber-50 text-amber-900"
                : immersiveMode
                  ? "border-white/15 bg-slate-900/60 text-slate-400"
                  : "border-stone-200 bg-white text-stone-400"
            )}
          >
            <Music className="h-3.5 w-3.5" />
            <span>{bgmEnabled ? "BGM" : "BGM OFF"}</span>
          </button>
          <button
            type="button"
            aria-label={sfxEnabled ? "효과음 끄기" : "효과음 켜기"}
            onClick={() => setSfxEnabled((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              immersiveMode
                ? "border-white/15 bg-slate-900/70 text-slate-200 hover:border-white/35"
                : "border-stone-200 bg-white text-stone-700 hover:border-[#1e3a5f]"
            )}
          >
            {sfxEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-stone-400" />
            )}
            <span>{sfxEnabled ? "효과음" : "무음"}</span>
          </button>
          <button
            type="button"
            onClick={toggleImmersiveMode}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
              immersiveMode
                ? "border-white/25 bg-slate-800/80 text-white hover:bg-slate-700"
                : "border-stone-200 bg-white text-stone-700 hover:border-[#1e3a5f]"
            )}
          >
            {immersiveMode ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span>{immersiveMode ? "창모드" : "전체화면"}</span>
          </button>
          {onExitField && (
            <button
              type="button"
              onClick={onExitField}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors",
                immersiveMode
                  ? "border-rose-400/40 bg-rose-950/60 text-rose-200 hover:bg-rose-900/70"
                  : "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
              )}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>현장 나가기</span>
            </button>
          )}
        </div>
      </div>

      {!immersiveMode && exitAttemptWarning && !exitRitualDone && (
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

      {/* Main 3D WebGL Viewport + Enlarged Radar + First-Person Crosshair */}
      <div
        ref={containerRef}
        className={cn(
          immersiveMode
            ? "relative flex-1 w-full min-h-0 overflow-hidden bg-slate-950"
            : "relative w-full min-w-0 max-w-full aspect-[16/9] rounded-2xl border-2 border-[#1e3a5f]/35 bg-[#dbe4ee] overflow-hidden shadow-sm"
        )}
      >
        <canvas
          ref={canvasRef}
          style={{ width: "100%", height: "100%" }}
          className="block w-full h-full cursor-grab active:cursor-grabbing select-none touch-none"
        />

        {immersiveMode && exitAttemptWarning && !exitRitualDone && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-xl rounded-xl border-2 border-rose-400/70 bg-rose-950/90 backdrop-blur-md px-4 py-2.5 text-[13px] font-bold text-rose-100 flex items-center justify-between gap-3 shadow-lg">
            <span>
              함정 출구! [선배 일지]의 탈출 수칙을 확인하고 다른 출구 포털로 가세요
            </span>
            <button
              type="button"
              onClick={() => setActiveModal({ kind: "seniorLog" })}
              className="shrink-0 rounded-lg bg-rose-700 px-3 py-1 text-[12px] font-bold text-white"
            >
              일지 보기
            </button>
          </div>
        )}

        {/* Enlarged 196 x 104 Mini-Radar Overlay */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 rounded-lg border border-white/30 overflow-hidden shadow-md">
          <canvas
            ref={radarCanvasRef}
            width={196}
            height={104}
            className="block w-[132px] h-[70px] sm:w-[196px] sm:h-[104px]"
          />
        </div>

        {/* Center Reticle in 1st-Person View */}
        {cameraView === "first" && !activeModal && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <div className="h-4 w-4 rounded-full border-2 border-white/85 bg-[#1e3a5f]/40 shadow-sm" />
          </div>
        )}

        {/* Quick View Hint Pill Top Left */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex flex-col gap-1">
          <div className="rounded-lg bg-stone-950/75 px-2.5 py-1 text-[12px] sm:text-[13px] font-semibold text-white">
            {cameraView === "first"
              ? "1인칭 시점 · HD-2D 96x48m"
              : "3인칭 HD-2D · 96x48m 광역 탐험"}
          </div>
          <div className="rounded-lg bg-stone-950/65 px-2.5 py-0.5 text-[12px] font-medium text-amber-200 hidden sm:block">
            {theme.sitePhotoLabel} · {bgmThemeLabel}
          </div>
        </div>

        {exitRitualDone && !activeModal && (
          <div
            className={cn(
              "absolute right-3 left-3 sm:left-auto z-25 rounded-xl border-2 border-emerald-400 bg-slate-950/90 backdrop-blur-md p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg text-white",
              immersiveMode ? "bottom-32" : "bottom-3"
            )}
          >
            <span className="text-[13px] font-bold text-emerald-200">
              탈출 절차 확인 완료! 구출한 사람들과 귀환하세요
            </span>
            <Button
              type="button"
              onClick={onFinishRun}
              className="h-10 rounded-xl bg-emerald-700 text-white px-4 font-bold hover:bg-emerald-600"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>[{rescueItem.name}] 획득 · 내 탐사일지 작성</span>
            </Button>
          </div>
        )}

        {/* Immersive Floating Bottom HUD Bar when no modal/dock is open */}
        {immersiveMode && !activeModal && (
          <div className="pointer-events-none absolute bottom-2.5 inset-x-2.5 sm:inset-x-4 z-20 flex flex-col gap-2">
            <div className="pointer-events-auto max-w-4xl mx-auto w-full">
              <RpgDialogueBox
                speaker={fieldChatter.speaker}
                text={fieldChatter.text}
                side={fieldChatter.side}
                variant="dark"
                compact
                actionLabel={exitRitualDone ? undefined : "선배 일지 열기"}
                onAction={
                  exitRitualDone
                    ? undefined
                    : () => setActiveModal({ kind: "seniorLog" })
                }
              />
            </div>

            <div className="pointer-events-auto max-w-6xl mx-auto w-full rounded-2xl border border-white/15 bg-slate-950/78 backdrop-blur-md px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-white">
              <div className="flex items-center gap-2.5">
                <div
                  className="grid grid-cols-3 gap-1 w-[108px]"
                  aria-label="3D 방향 및 시점 조작 패드"
                >
                  <div />
                  <button
                    type="button"
                    aria-label="앞으로 이동"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleDpadPress(1, 0);
                    }}
                    onPointerUp={handleDpadRelease}
                    onPointerLeave={handleDpadRelease}
                    onPointerCancel={handleDpadRelease}
                    className="h-8 rounded-lg border border-white/20 bg-slate-800/80 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 flex items-center justify-center touch-none select-none"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <div />
                  <button
                    type="button"
                    aria-label="시점 왼쪽 회전"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleDpadPress(0, -1);
                    }}
                    onPointerUp={handleDpadRelease}
                    onPointerLeave={handleDpadRelease}
                    onPointerCancel={handleDpadRelease}
                    className="h-8 rounded-lg border border-white/20 bg-slate-800/80 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 flex items-center justify-center touch-none select-none"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="뒤로 이동"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleDpadPress(-1, 0);
                    }}
                    onPointerUp={handleDpadRelease}
                    onPointerLeave={handleDpadRelease}
                    onPointerCancel={handleDpadRelease}
                    className="h-8 rounded-lg border border-white/20 bg-slate-800/80 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 flex items-center justify-center touch-none select-none"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="시점 오른쪽 회전"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleDpadPress(0, 1);
                    }}
                    onPointerUp={handleDpadRelease}
                    onPointerLeave={handleDpadRelease}
                    onPointerCancel={handleDpadRelease}
                    className="h-8 rounded-lg border border-white/20 bg-slate-800/80 hover:bg-slate-700 active:bg-amber-500 active:text-slate-950 flex items-center justify-center touch-none select-none"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="hidden md:flex flex-wrap items-center gap-1.5 text-[12px] font-semibold">
                  <span
                    className={cn(
                      "rounded-lg border px-2 py-1 tabular-nums",
                      barrier1Open
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                        : "border-white/15 bg-slate-900/70 text-slate-300"
                    )}
                  >
                    1구역{" "}
                    {barrier1Open
                      ? "통과"
                      : `${entryRitualDone ? 1 : 0}/1 + ${bundle.entry.filter((q) => answers[q.id] !== undefined).length}/2`}
                  </span>
                  <span
                    className={cn(
                      "rounded-lg border px-2 py-1 tabular-nums",
                      barrier2Open
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                        : "border-white/15 bg-slate-900/70 text-slate-300"
                    )}
                  >
                    2구역{" "}
                    {barrier2Open
                      ? "격리"
                      : `${bundle.entity.filter((q) => answers[q.id] !== undefined).length}/2 + ${drillDone || drillJustDone ? "1/1" : "0/1"}`}
                  </span>
                  <span
                    className={cn(
                      "rounded-lg border px-2 py-1 tabular-nums",
                      exitRitualDone
                        ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                        : "border-white/15 bg-slate-900/70 text-slate-300"
                    )}
                  >
                    3구역{" "}
                    {exitRitualDone
                      ? "탈출 가능"
                      : `${bundle.rescue.filter((q) => answers[q.id] !== undefined).length}/2`}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="hidden lg:inline text-[12px] text-slate-300">
                  WASD 이동 · 드래그 회전 · V(1/3인칭) · 스페이스(조사)
                </span>
                {exitRitualDone ? (
                  <Button
                    type="button"
                    onClick={onFinishRun}
                    className="h-9 rounded-xl bg-emerald-700 text-white px-4 text-[13px] font-bold hover:bg-emerald-600"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>탈출 완료 · 탐사일지 쓰기</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleSmartAction}
                    className="h-9 rounded-xl bg-amber-500 text-slate-950 px-4 text-[13px] font-bold hover:bg-amber-400"
                  >
                    <ShieldAlert className="h-4 w-4" />
                    <span>가까운 지점 조사 / 다음 목표 이동</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Clue / SeniorLog / Drill Centered Overlay OR Bottom Translucent RPG Dock */}
        {activeModal?.kind === "clue" ? (
          <FieldClueInspectorModal
            caseFile={caseFile}
            clueIndex={activeModal.clueIndex}
            alreadyInspected={inspectedClueIds.includes(
              `clue-${caseFile.id}-${activeModal.clueIndex}`
            )}
            onMarkInspected={(clueId) => {
              playSocialSfx("ritual", sfxEnabled);
              onInspectClue(clueId);
              const p = playerStateRef.current;
              fxQueueRef.current.push({
                kind: "popup",
                x: p.x,
                y: 3.0,
                z: p.z,
                text: "+15 RP 사료 감식!",
                bg: "#0f766e",
              });
              setFieldChatter({
                speaker: getJunseonSpeaker("victory"),
                text: `현장 사료 #${activeModal.clueIndex + 1} 감식 완료! 교과서 핵심 개념이 머리에 쏙 들어왔어 (+15 RP)`,
                side: "right",
              });
            }}
            onClose={() => setActiveModal(null)}
          />
        ) : isBottomDockModal && activeModal ? (
          <div className="absolute bottom-0 inset-x-0 z-30 bg-slate-950/90 backdrop-blur-md border-t-2 border-amber-400/50 text-white max-h-[54dvh] overflow-y-auto px-3.5 py-3.5 sm:px-6 sm:py-4 shadow-2xl">
            <div className="max-w-4xl mx-auto space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[12px] font-bold text-rose-200 tabular-nums">
                    {caseFile.code} · 제 {runNumber}차 현장
                  </span>
                  <h3 className="font-serif text-[17px] sm:text-xl font-bold text-white">
                    {activeModal.kind === "entryRitual" && "구역 진입 절차 의식"}
                    {activeModal.kind === "itemPedestal" &&
                      `핵심 개념 장비 · ${entityItem.name}`}
                    {activeModal.kind === "quiz" && activeModal.titleLabel}
                    {activeModal.kind === "portal" &&
                      `탈출 포털 ${activeModal.portalIndex === 0 ? "A" : "B"} 검증`}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal({ kind: "seniorLog" })}
                    className="rounded-lg border border-white/20 bg-slate-900/70 px-2.5 py-1 text-[12px] font-semibold text-amber-200 hover:border-amber-400"
                  >
                    선배 일지
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    aria-label="창 닫기"
                    className="rounded-lg border border-white/20 p-1.5 text-slate-300 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {activeModal.kind === "entryRitual" && (
                <div className="space-y-3">
                  <RpgDialogueBox
                    speaker={getJunseonSpeaker(entryRitualDone ? "victory" : "agent")}
                    side="right"
                    variant="dark"
                    text={
                      entryRitualDone
                        ? "진입 수칙 실행 완료! 이제 양쪽 석등 관문으로 이동해 1차 결계를 열자!"
                        : "여기가 구역 입구 제단이야! 선배 일지에 적힌 진입 절차를 실행해서 경계를 통과하자"
                    }
                    compact
                  />
                  <p className="rounded-xl border border-sky-400/30 bg-slate-900/80 p-3.5 text-[14px] sm:text-[15px] leading-relaxed font-medium text-slate-100 [word-break:keep-all]">
                    {seniorLog.entryProtocol}
                  </p>
                  {entryRitualDone ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-950/60 p-3 text-[13px] font-bold text-emerald-200">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>구역 진입 절차 실행 완료</span>
                      </span>
                      <Button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="rounded-xl bg-emerald-700 text-white hover:bg-emerald-600"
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
                          fxQueueRef.current.push({
                            kind: "burst",
                            x: layout.nodes.entryAltar.x,
                            y: 1.8,
                            z: layout.nodes.entryAltar.z,
                            color: 0x38bdf8,
                            count: 22,
                          });
                          onExecuteEntryRitual();
                          setFieldChatter({
                            speaker: getJunseonSpeaker("agent"),
                            text: "좋아! 진입 수칙 실행 완료! 이제 석등 관문 2곳의 퀴즈를 풀자!",
                            side: "right",
                          });
                          setActiveModal(null);
                        }}
                        className="h-10 rounded-xl bg-amber-500 text-slate-950 px-5 font-bold hover:bg-amber-400"
                      >
                        <DoorOpen className="h-4 w-4" />
                        <span>진입 절차 실행 · 구역 안으로 진입</span>
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {activeModal.kind === "itemPedestal" && (
                <div className="space-y-3">
                  <RpgDialogueBox
                    speaker={
                      entityItemActivated
                        ? getJunseonSpeaker("victory")
                        : getSeniorSpeaker(caseFile, "senior")
                    }
                    side={entityItemActivated ? "right" : "left"}
                    variant="dark"
                    text={
                      entityItemActivated
                        ? `[${entityItem.name}] 장착 완료! 이제 아종 개체들에게 빛을 발사하자!`
                        : `준선 요원! 유물 전시함에서 [${entityItem.name}]을 가동해야 이상 개체의 파동을 막아낼 수 있어`
                    }
                    compact
                  />
                  <div className="rounded-xl border border-amber-400/40 bg-slate-900/80 p-3.5 space-y-1.5">
                    <p className="text-[12px] font-bold text-amber-300">
                      {entityItem.pageRef} · 핵심 개념 장비
                    </p>
                    <p className="font-serif text-[17px] font-bold text-white">
                      {entityItem.name}
                    </p>
                    <p className="text-[13px] sm:text-[14px] text-slate-200 leading-relaxed">
                      {entityItem.lore}
                    </p>
                    <p className="text-[13px] font-bold text-sky-300">
                      핵심 암기: {entityItem.examCore}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => {
                        if (!entityItemActivated) {
                          playSocialSfx("ritual", sfxEnabled);
                          fxQueueRef.current.push({
                            kind: "burst",
                            x: layout.nodes.itemPedestal.x,
                            y: 2.0,
                            z: layout.nodes.itemPedestal.z,
                            color: 0xf59e0b,
                            count: 22,
                          });
                          onActivateEntityItem();
                          setFieldChatter({
                            speaker: getJunseonSpeaker("victory"),
                            text: `[${entityItem.name}] 가동 완료! 이제 [${caseFile.entityName}]와 아종 개체에게 맞서자!`,
                            side: "right",
                          });
                        }
                        setActiveModal(null);
                      }}
                      className="h-10 rounded-xl bg-amber-500 text-slate-950 px-5 font-bold hover:bg-amber-400"
                    >
                      <span>
                        {entityItemActivated
                          ? "장비 가동 확인 · 개체로 이동"
                          : "개념 장비 가동 & 대결 준비"}
                      </span>
                    </Button>
                  </div>
                </div>
              )}

              {activeQuizModal && activeQuizQuestion && quizDialogueSpeaker && (
                <div className="space-y-3">
                  <RpgDialogueBox
                    speaker={quizDialogueSpeaker}
                    side={quizDialogueSide}
                    variant="dark"
                    compact
                    text={quizDialogueText}
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-bold">
                      <span className="text-amber-300">
                        {caseFile.pageRange} · 핵심 개념: {activeQuizQuestion.conceptTitle}
                      </span>
                      {activeQuizModal.rescueMode && activeQuizQuestion.trappedPerson && (
                        <span className="text-emerald-300">
                          실종자: {activeQuizQuestion.trappedPerson}
                        </span>
                      )}
                    </div>
                    <p className="text-[15px] sm:text-[16px] font-bold text-white leading-snug [word-break:keep-all]">
                      {activeQuizQuestion.prompt}
                    </p>
                  </div>

                  {!activeQuizAnswered && (
                    <QuizTextbookHint
                      caseFile={caseFile}
                      question={activeQuizQuestion}
                    />
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeQuizQuestion.options.map((opt, idx) => {
                      const isChosen = activeQuizPicked === idx;
                      const isRightOpt = idx === activeQuizQuestion.correctIndex;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={activeQuizAnswered}
                          onClick={() => handleOptionAnswerInModal(activeQuizQuestion, idx)}
                          className={cn(
                            "rounded-xl border px-3.5 py-2.5 text-left text-[13px] sm:text-[14px] font-medium transition-colors [word-break:keep-all]",
                            !activeQuizAnswered
                              ? "border-white/20 bg-slate-900/80 text-slate-100 hover:border-amber-400 hover:bg-slate-800"
                              : isRightOpt
                                ? "border-emerald-400 bg-emerald-950/75 text-emerald-100 font-semibold"
                                : isChosen
                                  ? "border-rose-400 bg-rose-950/75 text-rose-100 font-semibold"
                                  : "border-white/10 bg-slate-900/40 text-slate-400"
                          )}
                        >
                          <span className="font-bold mr-2 tabular-nums">{idx + 1}.</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeQuizAnswered && (
                    <div
                      className={cn(
                        "rounded-xl border p-3 space-y-1 text-[13px]",
                        activeQuizCorrect
                          ? "border-emerald-400/40 bg-emerald-950/60 text-emerald-100"
                          : "border-rose-400/40 bg-rose-950/60 text-rose-100"
                      )}
                    >
                      <p className="font-bold flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 shrink-0" />
                        <span>이번 문제의 가르침: {activeQuizQuestion.teachingPoint}</span>
                      </p>
                      <p className="opacity-95 leading-relaxed [word-break:keep-all]">
                        {activeQuizQuestion.explanation}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="rounded-xl bg-amber-500 text-slate-950 px-5 font-bold hover:bg-amber-400"
                    >
                      {activeQuizAnswered ? "확인 · 3D 탐험 계속" : "나중에 풀고 이동"}
                    </Button>
                  </div>
                </div>
              )}

              {activeModal.kind === "portal" && modalNodeExitChoice && (
                <div className="space-y-3">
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
                    variant="dark"
                    text={
                      exitRitualDone && modalNodeExitChoice.isTrueExit
                        ? "정확히 일치해! 구출한 분들과 함께 현실 세계로 탈출하자!"
                        : "조심해 준선! 잘못된 탈출법을 고르면 구역에 갇힐 수 있어. 선배 일지와 똑같은지 확인해 봐!"
                    }
                    compact
                  />
                  <div className="rounded-xl border border-white/20 bg-slate-900/80 p-3.5 space-y-1">
                    <p className="text-[12px] font-bold text-sky-300 inline-flex items-center gap-1.5">
                      <LogOut className="h-4 w-4" />
                      <span>이 포털이 안내하는 탈출 방법</span>
                    </p>
                    <p className="text-[14px] sm:text-[15px] font-medium text-white leading-relaxed [word-break:keep-all]">
                      {modalNodeExitChoice.text}
                    </p>
                  </div>

                  {exitRitualDone && modalNodeExitChoice.isTrueExit ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[13px] font-bold text-emerald-300 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>올바른 탈출 수칙 확인 완료! 귀환 가능합니다</span>
                      </span>
                      <Button
                        type="button"
                        onClick={onFinishRun}
                        className="h-10 rounded-xl bg-emerald-700 text-white px-5 font-bold hover:bg-emerald-600"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>[{rescueItem.name}] 획득 · 내 탐사일지 작성</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setActiveModal({ kind: "seniorLog" })}
                        className="rounded-xl border-white/25 bg-slate-900 text-white hover:bg-slate-800"
                      >
                        <ScrollText className="h-4 w-4" />
                        <span>선배 일지 탈출 수칙 확인</span>
                      </Button>
                      <Button
                        type="button"
                        onClick={() => handlePortalChoice(modalNodeExitChoice.isTrueExit)}
                        className="h-10 rounded-xl bg-rose-600 text-white px-5 font-bold hover:bg-rose-500"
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
        ) : (
          activeModal && (
            <div className="fixed inset-0 z-[60] bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
              <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[#1e3a5f]/30 bg-white p-5 sm:p-6 space-y-4 shadow-xl">
                <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
                  <div className="space-y-0.5">
                    <p className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
                      {caseFile.code} · 제 {runNumber}차 3D 현장 출동
                    </p>
                    <h3 className="font-serif text-xl font-bold text-stone-900">
                      {activeModal.kind === "seniorLog" && `${seniorLog.logCode}`}
                      {activeModal.kind === "drill" && caseFile.drill.title}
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
                  <div className="space-y-4 text-[14px]">
                    <RpgDialogueBox
                      speaker={getSeniorSpeaker(caseFile, "senior")}
                      text={`[${caseFile.siteName}] 출동 요약과 여백에 남긴 선배들의 손글씨 메모까지 꼼꼼히 확인하고 가!`}
                      compact
                    />
                    <p className="rounded-xl border border-stone-200 bg-[#fafaf8] p-3.5 leading-relaxed text-stone-800 [word-break:keep-all]">
                      {seniorLog.summaryNarrative}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[#1e3a5f]/30 bg-[#f5f8fb] p-3.5 space-y-1">
                        <p className="font-bold text-[#1e3a5f] text-[13px]">진입 수칙</p>
                        <p className="text-stone-800 [word-break:keep-all]">
                          {seniorLog.entryProtocol}
                        </p>
                      </div>
                      <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5 space-y-1">
                        <p className="font-bold text-emerald-900 text-[13px]">탈출 수칙</p>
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
                        3D 탐험으로 돌아가기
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
                          ? "격리 프로토콜 완수! 2차 결계가 열렸으니 3구역 실종자들을 구하러 가자!"
                          : "크르르... 네가 과연 뒤섞인 역사 단서들을 올바르게 맞추고 나를 봉인할 수 있을까?"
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
                          text: "개체 완전 격리 성공! 2차 결계가 열렸으니 3구역 실종자들을 구하러 가자!",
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
              </div>
            </div>
          )
        )}
      </div>

      {/* Live Dark-Navy RPG Portrait Dialogue Bar + Controls & Progress (Windowed Mode Only) */}
      {!immersiveMode && (
        <>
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

          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="grid grid-cols-3 gap-1 w-[124px]"
                aria-label="3D 방향 및 시점 조작 패드"
              >
                <div />
                <button
                  type="button"
                  aria-label="앞으로 이동"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDpadPress(1, 0);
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
                  aria-label="시점 왼쪽 회전"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDpadPress(0, -1);
                  }}
                  onPointerUp={handleDpadRelease}
                  onPointerLeave={handleDpadRelease}
                  onPointerCancel={handleDpadRelease}
                  className="h-9 rounded-lg border border-stone-200 bg-[#f7f7f5] hover:bg-stone-200 active:bg-[#1e3a5f] active:text-white flex items-center justify-center touch-none select-none"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="뒤로 이동"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDpadPress(-1, 0);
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
                  aria-label="시점 오른쪽 회전"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDpadPress(0, 1);
                  }}
                  onPointerUp={handleDpadRelease}
                  onPointerLeave={handleDpadRelease}
                  onPointerCancel={handleDpadRelease}
                  className="h-9 rounded-lg border border-stone-200 bg-[#f7f7f5] hover:bg-stone-200 active:bg-[#1e3a5f] active:text-white flex items-center justify-center touch-none select-none"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              </div>

              <div className="text-[13px] text-stone-600 space-y-0.5 [word-break:keep-all]">
                <p className="font-bold text-stone-800">
                  3D 조작: WASD 이동 · Shift 달리기 · 드래그 회전 · V(1/3인칭) · 스페이스(조사)
                </p>
                <p className="hidden sm:block">
                  바닥 황금 화살표를 따라 이동하거나 사료 돋보기를 클릭해 +15 RP를 획득하세요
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
                  onClick={handleSmartAction}
                  className="h-11 rounded-xl bg-[#1e3a5f] text-white px-5 font-bold hover:bg-[#162c49]"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>가까운 지점 조사 / 다음 목표 이동</span>
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[13px] font-semibold">
            <div
              className={cn(
                "rounded-xl border px-3 py-2 flex items-center justify-between gap-2",
                barrier1Open
                  ? "border-emerald-300 bg-emerald-50/70 text-emerald-900"
                  : "border-stone-200 bg-white text-stone-700"
              )}
            >
              <span>1구역 진입 의식·석등 관문</span>
              <span className="tabular-nums">
                {barrier1Open
                  ? "통과"
                  : `${entryRitualDone ? 1 : 0}/1 + ${bundle.entry.filter((q) => answers[q.id] !== undefined).length}/2`}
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
              <span>2구역 아종 개체·콘솔</span>
              <span className="tabular-nums">
                {barrier2Open
                  ? "격리 완료"
                  : `${bundle.entity.filter((q) => answers[q.id] !== undefined).length}/2 + ${drillDone || drillJustDone ? "1/1" : "0/1"}`}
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
              <span>3구역 구조·사료 {inspectedClueIds.length}/4</span>
              <span className="tabular-nums">
                {exitRitualDone
                  ? "탈출 가능"
                  : `${bundle.rescue.filter((q) => answers[q.id] !== undefined).length}/2`}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
