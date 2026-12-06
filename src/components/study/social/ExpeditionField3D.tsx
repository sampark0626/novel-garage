"use client";

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  DoorOpen,
  Eye,
  Flame,
  LogOut,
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
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { CaseDrillRunner } from "@/components/study/social/CaseDrills";
import { RpgDialogueBox } from "@/components/study/social/RpgDialogueBox";
import { SeniorMarginNotes } from "@/components/study/social/SeniorMarginNotes";
import { Button } from "@/components/ui/button";
import {
  createEerieBossTextures,
  createFloorVortexTexture,
  createHanokWallTextures,
  createStoneCourtyardTextures,
} from "@/lib/study/social-3d-textures";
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
  onSwitchTo2D?: () => void;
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
  | {
      kind: "quiz";
      question: CaseQuestion;
      titleLabel: string;
      rescueMode?: boolean;
    }
  | { kind: "drill" }
  | { kind: "portal"; portalIndex: 0 | 1 }
  | null;

const BARRIER1_X = -7.5;
const BARRIER2_X = 7.5;
const WORLD_MIN_X = -22.5;
const WORLD_MAX_X = 22.5;
const WORLD_MIN_Z = -10.5;
const WORLD_MAX_Z = 10.5;

const NODE_COORDS: Record<NodeKind, { x: number; z: number }> = {
  seniorBoard: { x: -18.2, z: -6.2 },
  entryAltar: { x: -14.2, z: 0 },
  gateQuiz1: { x: -11.0, z: -5.4 },
  gateQuiz2: { x: -11.0, z: 5.4 },
  itemPedestal: { x: -3.8, z: -5.8 },
  entityQuiz1: { x: -2.5, z: -2.2 },
  entityQuiz2: { x: 2.5, z: 2.2 },
  drillConsole: { x: 3.8, z: 6.0 },
  rescue1: { x: 12.6, z: -5.2 },
  rescue2: { x: 12.6, z: 5.2 },
  portalA: { x: 19.6, z: -4.6 },
  portalB: { x: 19.6, z: 4.6 },
};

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

function buildHumanoidMesh(
  coatColor: number,
  accentColor: number,
  isHero: boolean
) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.65,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.5,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.7,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.8,
  });

  // Legs
  const legGeo = new THREE.BoxGeometry(0.24, 0.56, 0.24);
  const leftLeg = new THREE.Mesh(legGeo, darkMat);
  leftLeg.position.set(-0.18, 0.28, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, darkMat);
  rightLeg.position.set(0.18, 0.28, 0);
  rightLeg.castShadow = true;

  // Torso Coat
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.82, 0.44), bodyMat);
  torso.position.y = 0.96;
  torso.castShadow = true;

  // Scarf / Collar
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.48), accentMat);
  scarf.position.y = 1.34;

  // Backpack if hero
  if (isHero) {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.56, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
    );
    pack.position.set(0, 0.98, -0.3);
    pack.castShadow = true;
    group.add(pack);
  }

  // Arms
  const armGeo = new THREE.BoxGeometry(0.2, 0.62, 0.2);
  const leftArm = new THREE.Mesh(armGeo, bodyMat);
  leftArm.position.set(-0.48, 0.96, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, bodyMat);
  rightArm.position.set(0.48, 0.96, 0);
  rightArm.castShadow = true;

  // Head + Hair/Cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    darkMat
  );
  hair.position.y = 1.71;

  // Eyes facing +Z locally
  const eyeGeo = new THREE.SphereGeometry(0.04, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, darkMat);
  leftEye.position.set(-0.11, 1.66, 0.29);
  const rightEye = new THREE.Mesh(eyeGeo, darkMat);
  rightEye.position.set(0.11, 1.66, 0.29);

  group.add(
    leftLeg,
    rightLeg,
    torso,
    scarf,
    leftArm,
    rightArm,
    head,
    hair,
    leftEye,
    rightEye
  );

  return { group, leftLeg, rightLeg, leftArm, rightArm };
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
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
  onSwitchTo2D,
}: ExpeditionField3DProps) {
  const [cameraView, setCameraView] = useState<"third" | "first">("third");
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [drillJustDone, setDrillJustDone] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [fieldChatter, setFieldChatter] = useState<{
    speaker: RpgSpeaker;
    text: string;
    side: "left" | "right";
  }>(() => ({
    speaker: getSeniorSpeaker(caseFile, "senior"),
    text: `준선 요원, 3D 현장 [${caseFile.siteName}] 도착! 1인칭·3인칭 시점을 오가며 구역 진입 제단부터 조사해 줘`,
    side: "left",
  }));

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const playerStateRef = useRef<{
    x: number;
    z: number;
    yaw: number;
    pitch: number;
    moving: boolean;
    stepTimer: number;
  }>({
    x: -19,
    z: 0,
    yaw: 0,
    pitch: -0.06,
    moving: false,
    stepTimer: 0,
  });
  const walkTargetRef = useRef<{
    x: number;
    z: number;
    autoNode?: NodeKind;
  } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const dpadRef = useRef<{ fwd: number; turn: number }>({ fwd: 0, turn: 0 });
  const cameraViewRef = useRef<"third" | "first">("third");
  const trailRef = useRef<Array<{ x: number; z: number }>>([]);
  const shakeRef = useRef(0);
  const fxQueueRef = useRef<
    Array<
      | { kind: "burst"; x: number; y: number; z: number; color: number; count: number }
      | { kind: "beam"; sx: number; sz: number; tx: number; tz: number; color: number }
      | { kind: "ring"; x: number; z: number; color: number }
    >
  >([]);
  const prevBarriersRef = useRef({ b1: false, b2: false });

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

    return [
      {
        id: "seniorBoard",
        ...NODE_COORDS.seniorBoard,
        label: "선배 탐사일지 게시판",
        badge: "일지 열람",
        unlocked: true,
        completed: true,
        isObjective: false,
      },
      {
        id: "entryAltar",
        ...NODE_COORDS.entryAltar,
        label: "구역 진입 제단",
        badge: entryRitualDone ? "진입 의식 완료" : "진입 절차 실행",
        unlocked: true,
        completed: entryRitualDone,
        isObjective: firstObjective === "entryAltar",
      },
      {
        id: "gateQuiz1",
        ...NODE_COORDS.gateQuiz1,
        label: `진입 관문 ① ${gateQ1.conceptTitle}`,
        badge: answers[gateQ1.id] !== undefined ? "해독 완료" : "관문 퀴즈 1",
        unlocked: true,
        completed: answers[gateQ1.id] !== undefined,
        isObjective: firstObjective === "gateQuiz1",
      },
      {
        id: "gateQuiz2",
        ...NODE_COORDS.gateQuiz2,
        label: `진입 관문 ② ${gateQ2.conceptTitle}`,
        badge: answers[gateQ2.id] !== undefined ? "해독 완료" : "관문 퀴즈 2",
        unlocked: true,
        completed: answers[gateQ2.id] !== undefined,
        isObjective: firstObjective === "gateQuiz2",
      },
      {
        id: "itemPedestal",
        ...NODE_COORDS.itemPedestal,
        label: `핵심 장비 제단 · ${entityItem.name}`,
        badge: entityItemActivated ? "장비 가동 중" : "개념 장비 획득",
        unlocked: barrier1Open,
        completed: entityItemActivated,
        isObjective: firstObjective === "itemPedestal",
      },
      {
        id: "entityQuiz1",
        ...NODE_COORDS.entityQuiz1,
        label: `개체 격돌 ① ${entityQ1.conceptTitle}`,
        badge: answers[entityQ1.id] !== undefined ? "파동 약화" : "이상 개체 1차",
        unlocked: barrier1Open,
        completed: answers[entityQ1.id] !== undefined,
        isObjective: firstObjective === "entityQuiz1",
      },
      {
        id: "entityQuiz2",
        ...NODE_COORDS.entityQuiz2,
        label: `개체 격돌 ② ${entityQ2.conceptTitle}`,
        badge: answers[entityQ2.id] !== undefined ? "파동 약화" : "이상 개체 2차",
        unlocked: barrier1Open,
        completed: answers[entityQ2.id] !== undefined,
        isObjective: firstObjective === "entityQuiz2",
      },
      {
        id: "drillConsole",
        ...NODE_COORDS.drillConsole,
        label: caseFile.drill.title,
        badge: drillDone || drillJustDone ? "격리 완료" : "최종 격리 드릴",
        unlocked: barrier1Open,
        completed: drillDone || drillJustDone,
        isObjective: firstObjective === "drillConsole",
      },
      {
        id: "rescue1",
        ...NODE_COORDS.rescue1,
        label: `실종자: ${rescueQ1.trappedPerson ?? "첫 번째 연구원"}`,
        badge: answers[rescueQ1.id] !== undefined ? "구조 처리 완료" : "구조 요청 1",
        unlocked: barrier2Open,
        completed: answers[rescueQ1.id] !== undefined,
        isObjective: firstObjective === "rescue1",
      },
      {
        id: "rescue2",
        ...NODE_COORDS.rescue2,
        label: `실종자: ${rescueQ2.trappedPerson ?? "두 번째 연구원"}`,
        badge: answers[rescueQ2.id] !== undefined ? "구조 처리 완료" : "구조 요청 2",
        unlocked: barrier2Open,
        completed: answers[rescueQ2.id] !== undefined,
        isObjective: firstObjective === "rescue2",
      },
      {
        id: "portalA",
        ...NODE_COORDS.portalA,
        label: "탈출 포털 A",
        badge: rescueQuizzesDone ? "탈출구 확인" : "구조 후 개방",
        unlocked: barrier2Open && rescueQuizzesDone,
        completed: exitRitualDone && exitChoices[0]?.isTrueExit,
        isObjective: firstObjective === "portalA",
      },
      {
        id: "portalB",
        ...NODE_COORDS.portalB,
        label: "탈출 포털 B",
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
    if (!entryRitualDone) return "구역 진입 제단으로 걸어가 진입 수칙을 실행하세요";
    if (!entryQuizzesDone) return "관문 기둥 2곳에서 퀴즈를 풀어 1차 결계를 여세요";
    if (!entityItemActivated) return `2구역 [${entityItem.name}] 제단을 가동하세요`;
    if (!entityQuizzesDone) return `이상 개체(${caseFile.entityName})와 2차례 맞서세요`;
    if (!(drillDone || drillJustDone)) return "격리 드릴 장치에서 최종 격리를 완료하세요";
    if (!rescueQuizzesDone) return "3구역에 갇힌 실종자 2명을 모두 구출하세요";
    if (!exitRitualDone) return "포털 A/B 중 선배 일지의 진짜 탈출 포털을 선택하세요";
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

  // Keyboard listener
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const code = e.code;
      if (code === "Escape") {
        setActiveModal(null);
        return;
      }
      if (latestRef.current.activeModal) return;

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
        let bestDist = 4.5;
        for (const n of nodes) {
          if (!n.unlocked) continue;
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
  }, [openNodeModal, toggleCameraView]);

  // Three.js WebGL Engine Setup & Main Loop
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
    scene.fog = new THREE.FogExp2(skyHex, 0.0075);

    // PBR Image-Based Lighting (RoomEnvironment + PMREMGenerator, Threejs-realistic-rendering pattern)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 180);
    scene.add(camera);

    // Optional HDR Post-Processing (EffectComposer + UnrealBloomPass + OutputPass)
    // High luminance threshold (>1.15) blooms only emissive anomaly glow, keeping stone flagstones & photos razor-sharp.
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(960, 540),
        0.26,
        0.42,
        1.15
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
      bloomPass = null;
    }

    // Real Historical Site Photograph Loader (Panorama + Heritage Murals)
    const texLoader = new THREE.TextureLoader();
    const panoTex = texLoader.load(theme.sitePhotoSrc);
    panoTex.colorSpace = THREE.SRGBColorSpace;
    panoTex.wrapS = THREE.RepeatWrapping;
    panoTex.repeat.set(3, 1);

    const muralTex = texLoader.load(theme.sitePhotoSrc);
    muralTex.colorSpace = THREE.SRGBColorSpace;

    const entityPortraitTex = texLoader.load(entityPortraitSrc);
    entityPortraitTex.colorSpace = THREE.SRGBColorSpace;

    // 360-degree Real Historical Site Panorama Horizon Cylinder
    const panoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(46, 46, 22, 48, 1, true),
      new THREE.MeshBasicMaterial({
        map: panoTex,
        color: 0xd8d8dc,
        side: THREE.BackSide,
        fog: false,
      })
    );
    panoMesh.position.y = 9.2;
    scene.add(panoMesh);

    // Procedural PBR Granite Stone / Hanok Brick / Eerie Boss Textures
    const stoneTex = createStoneCourtyardTextures(theme.groundBg, 14, 8);
    const pathTex = createStoneCourtyardTextures(theme.pathColor, 12, 2);
    const wallTex = createHanokWallTextures(10, 1);
    const eerieTex = createEerieBossTextures(theme.accentColor);
    const vortexTex = createFloorVortexTexture();

    // First-person held brass compass prop attached to camera
    const fpCompassGroup = new THREE.Group();
    const fpRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.6,
        roughness: 0.3,
      })
    );
    const fpDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.032, 18),
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.25,
      })
    );
    fpCompassGroup.add(fpRing, fpDial);
    fpCompassGroup.rotation.set(Math.PI * 0.35, -0.3, 0.15);
    fpCompassGroup.position.set(0.36, -0.26, -0.62);
    fpCompassGroup.visible = false;
    camera.add(fpCompassGroup);

    // Lighting (balanced courtyard daylight + dramatic shadow depth)
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.52);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xfff7ed, 0.88);
    dirLight.position.set(14, 26, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.left = -28;
    dirLight.shadow.camera.right = 28;
    dirLight.shadow.camera.top = 18;
    dirLight.shadow.camera.bottom = -18;
    scene.add(dirLight);

    const bossLight = new THREE.PointLight(0xdc2626, 2.2, 16);
    bossLight.position.set(0, 2.8, 0);
    scene.add(bossLight);

    // Ground & Main Courtyard Road with PBR Stone Flagstone Maps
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
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(58, 32), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xa8a298,
      map: pathTex.map,
      bumpMap: pathTex.bumpMap,
      bumpScale: 0.1,
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.3,
    });
    const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(44, 0.06, 4.4), pathMat);
    mainRoad.position.set(0, 0.02, 0);
    mainRoad.receiveShadow = true;
    scene.add(mainRoad);

    const crossZPositions = [-14.2, 0, 12.6, 19.6];
    crossZPositions.forEach((cx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.055, 13.4), pathMat);
      strip.position.set(cx, 0.02, 0);
      strip.receiveShadow = true;
      scene.add(strip);
    });

    // Architectural Korean Perimeter Walls & Pillars with PBR Brick Maps
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.07,
      roughness: 0.82,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: theme.roofColor,
      roughness: 0.55,
      metalness: 0.12,
    });
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(49, 2.2, 0.7), wallMat);
    northWall.position.set(0, 1.1, -12);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    scene.add(northWall);

    const northRoof = new THREE.Mesh(new THREE.BoxGeometry(50, 0.45, 1.4), roofMat);
    northRoof.position.set(0, 2.35, -12);
    scene.add(northRoof);

    const southWall = new THREE.Mesh(new THREE.BoxGeometry(49, 1.1, 0.6), wallMat);
    southWall.position.set(0, 0.55, 12);
    southWall.receiveShadow = true;
    scene.add(southWall);

    // 3 Museum-Grade Framed Real Historical Site Photo Murals along North Courtyard (Threejs-museum pattern)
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
    [-14.2, 0, 14.2].forEach((mx) => {
      const backing = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.1, 0.25), frameWoodMat);
      backing.position.set(mx, 4.5, -11.5);
      backing.castShadow = true;
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.6), muralMat);
      photo.position.set(mx, 4.5, -11.35);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.32, 0.85), roofMat);
      canopy.position.set(mx, 6.65, -11.3);
      const barLight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.12), muralLightMat);
      barLight.position.set(mx, 6.45, -11.05);
      scene.add(backing, photo, canopy, barLight);
    });

    // Decorative lanterns / stone pillars along courtyard edges
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.72 });
    const glowBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
    });
    [-20, -10, 0, 10, 20].forEach((lx) => {
      [-10.4, 10.4].forEach((lz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), pillarMat);
        post.position.set(lx, 1.1, lz);
        post.castShadow = true;
        scene.add(post);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), glowBulbMat);
        bulb.position.set(lx, 2.35, lz);
        scene.add(bulb);
      });
    });

    // Landmark centerpiece on north courtyard tailored to era
    if (theme.landmarkStyle === "independence") {
      const archL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.2, 1.2), wallMat);
      archL.position.set(-2.25, 2.1, -10.3);
      const archR = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.2, 1.2), wallMat);
      archR.position.set(2.25, 2.1, -10.3);
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 1.4), wallMat);
      archTop.position.set(0, 4.6, -10.3);
      scene.add(archL, archR, archTop);
    } else if (theme.landmarkStyle === "fortress" || theme.landmarkStyle === "hwaseong") {
      for (let bx = -18; bx <= 18; bx += 4) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 0.9), wallMat);
        merlon.position.set(bx, 2.8, -12);
        scene.add(merlon);
      }
    } else if (theme.landmarkStyle === "tramway") {
      const railMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.78,
        roughness: 0.3,
      });
      [-0.75, 0.75].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(44, 0.09, 0.14), railMat);
        rail.position.set(0, 0.08, rz);
        scene.add(rail);
      });
      [-16, -6, 6, 16].forEach((px) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), railMat);
        pole.position.set(px, 2.6, -2.5);
        scene.add(pole);
      });
    } else if (theme.landmarkStyle === "memorial") {
      const torchMat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xef4444,
        emissiveIntensity: 1.7,
      });
      [-9, 9].forEach((px) => {
        const mon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 1.1), pillarMat);
        mon.position.set(px, 1.8, -9.8);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.75, 8), torchMat);
        flame.position.set(px, 4.0, -9.8);
        scene.add(mon, flame);
      });
    }

    // 3D Energy Barriers (Zone 1->2 & Zone 2->3)
    function createBarrierMesh(bx: number) {
      const grp = new THREE.Group();
      grp.position.set(bx, 0, 0);
      const panel = new THREE.Mesh(
        new THREE.PlaneGeometry(22.4, 4.2),
        new THREE.MeshBasicMaterial({
          color: 0xdc2626,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
        })
      );
      panel.rotation.y = Math.PI / 2;
      panel.position.y = 2.1;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 4.2, 22.4),
        new THREE.MeshBasicMaterial({
          color: 0x9b2c2c,
          wireframe: true,
        })
      );
      frame.position.y = 2.1;
      grp.add(panel, frame);
      scene.add(grp);
      return grp;
    }

    const barrier1Mesh = createBarrierMesh(BARRIER1_X);
    const barrier2Mesh = createBarrierMesh(BARRIER2_X);

    // Uncanny / Eerie Multi-Part 3D Anomaly Entity (center Zone 2)
    const vortexDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 8.2),
      new THREE.MeshBasicMaterial({
        map: vortexTex,
        transparent: true,
        depthWrite: false,
      })
    );
    vortexDecal.rotation.x = -Math.PI / 2;
    vortexDecal.position.set(0, 0.045, 0);
    scene.add(vortexDecal);

    const bossGroup = new THREE.Group();
    bossGroup.position.set(0, 2.4, 0);

    const bossCoreMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      emissive: 0xdc2626,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.35,
    });
    const bossCore = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.56, 0.16, 60, 10, 2, 3),
      bossCoreMat
    );

    // Billboarded Eerie Entity Veil Portrait + Rotating 3-Eye Spectral Halo
    const bossBillboardGroup = new THREE.Group();
    const portraitMat = new THREE.MeshStandardMaterial({
      map: entityPortraitTex,
      alphaMap: eerieTex.veilAlphaMap,
      emissiveMap: entityPortraitTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.5,
    });
    const bossPortraitPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      portraitMat
    );
    const sigilMat = new THREE.MeshBasicMaterial({
      map: eerieTex.sigilMap,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bossSigilPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      sigilMat
    );
    bossSigilPlane.position.z = -0.14;
    bossBillboardGroup.add(bossSigilPlane, bossPortraitPlane);

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.78, 0.06, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
      })
    );
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(2.3, 0.055, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.6,
      })
    );

    // 8 Writhing Procedural Dark-Ink Tentacles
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
    const SEG_COUNT = 5;
    for (let t = 0; t < 8; t++) {
      const baseAngle = (Math.PI * 2 * t) / 8;
      const pivot = new THREE.Group();
      pivot.rotation.y = baseAngle;
      const segments: THREE.Group[] = [];
      let parentNode: THREE.Object3D = pivot;
      for (let s = 0; s < SEG_COUNT; s++) {
        const segPivot = new THREE.Group();
        segPivot.position.set(s === 0 ? 0.55 : 0.46, 0, 0);
        const rTop = 0.14 - s * 0.022;
        const rBot = 0.16 - s * 0.022;
        const limb = new THREE.Mesh(
          new THREE.CylinderGeometry(rTop, rBot, 0.5, 8),
          tentacleMat
        );
        limb.rotation.z = Math.PI / 2;
        limb.position.x = 0.23;
        segPivot.add(limb);
        if (s === SEG_COUNT - 1) {
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), tentacleTipMat);
          tip.position.x = 0.5;
          segPivot.add(tip);
        }
        parentNode.add(segPivot);
        segments.push(segPivot);
        parentNode = segPivot;
      }
      bossGroup.add(pivot);
      tentacles.push({ pivot, segments, baseAngle });
    }

    // Floating Jagged Seal Shards & Orbiting Glowing Spectral Eyes
    const shardMat = new THREE.MeshStandardMaterial({
      color: 0x451a03,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });
    const bossShards: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const sh = new THREE.Mesh(new THREE.TetrahedronGeometry(0.24, 0), shardMat);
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
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeOrbMat);
      bossGroup.add(orb);
      bossEyeOrbs.push(orb);
    }

    bossGroup.add(bossCore, bossBillboardGroup, ring1, ring2);
    scene.add(bossGroup);

    // Player 3D Character (요원 준선)
    const heroRig = buildHumanoidMesh(0x1e3a5f, 0x9b2c2c, true);
    heroRig.group.position.set(-19, 0, 0);
    scene.add(heroRig.group);

    // Orbiting Fixed Concept Orbs around Hero
    const heroOrbs: THREE.Mesh[] = [
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshBasicMaterial({ color: 0x2563eb })
      ),
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshBasicMaterial({ color: 0xd97706 })
      ),
      new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      ),
    ];
    heroOrbs.forEach((orb) => {
      orb.visible = false;
      scene.add(orb);
    });

    // 2 Rescued Follower NPC Rigs
    const follower1 = buildHumanoidMesh(0x1f513f, 0xfef3c7, false);
    const follower2 = buildHumanoidMesh(0x0f766e, 0xfde68a, false);
    follower1.group.visible = false;
    follower2.group.visible = false;
    scene.add(follower1.group, follower2.group);

    // Interactive 3D Node Meshes + Click Hitboxes
    const nodeGroups = new Map<
      NodeKind,
      {
        group: THREE.Group;
        accentMesh: THREE.Mesh;
        cageMesh?: THREE.Mesh;
      }
    >();
    const clickableMeshes: THREE.Mesh[] = [];

    (Object.keys(NODE_COORDS) as NodeKind[]).forEach((nodeId) => {
      const pos = NODE_COORDS[nodeId];
      const grp = new THREE.Group();
      grp.position.set(pos.x, 0, pos.z);

      let accentMesh: THREE.Mesh;
      let cageMesh: THREE.Mesh | undefined;

      if (nodeId === "portalA" || nodeId === "portalB") {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(1.3, 0.18, 14, 32),
          new THREE.MeshStandardMaterial({
            color: 0x1e3a5f,
            emissive: 0x3b82f6,
            emissiveIntensity: 0.6,
          })
        );
        torus.position.y = 1.6;
        torus.rotation.y = Math.PI / 2;
        const inner = new THREE.Mesh(
          new THREE.CircleGeometry(1.12, 24),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.38,
            side: THREE.DoubleSide,
          })
        );
        inner.position.y = 1.6;
        inner.rotation.y = Math.PI / 2;
        grp.add(torus, inner);
        accentMesh = torus;
      } else if (nodeId === "rescue1" || nodeId === "rescue2") {
        const npc = buildHumanoidMesh(0x334155, 0xfef08a, false);
        grp.add(npc.group);
        cageMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 2.5, 16, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.38,
            wireframe: true,
          })
        );
        cageMesh.position.y = 1.25;
        grp.add(cageMesh);
        accentMesh = cageMesh;
      } else {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.85, 1.1, 10),
          new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 })
        );
        base.position.y = 0.55;
        base.castShadow = true;
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.45, 0),
          new THREE.MeshStandardMaterial({
            color:
              nodeId === "entityQuiz1" || nodeId === "entityQuiz2"
                ? 0x9b2c2c
                : 0x1e3a5f,
            emissive:
              nodeId === "entityQuiz1" || nodeId === "entityQuiz2"
                ? 0xdc2626
                : 0x2563eb,
            emissiveIntensity: 0.45,
          })
        );
        gem.position.y = 1.8;
        grp.add(base, gem);
        accentMesh = gem;
      }

      // Invisible clickable cylinder hitbox (opacity 0 so Raycaster hits it cleanly)
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.45, 3.2, 8),
        new THREE.MeshBasicMaterial({
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
      );
      hitMesh.position.y = 1.5;
      hitMesh.userData = { nodeId };
      grp.add(hitMesh);
      clickableMeshes.push(hitMesh);

      scene.add(grp);
      nodeGroups.set(nodeId, { group: grp, accentMesh, cageMesh });
    });

    // Objective Vertical Amber Light Beacon
    const beaconMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.72, 7.5, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      })
    );
    beaconMesh.position.y = 3.8;
    scene.add(beaconMesh);

    // Ambient 3D floating particles
    const ambientCount = 72;
    const ambientPos = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (i * 7.3) % 48 - 24;
      ambientPos[i * 3 + 1] = 0.5 + ((i * 2.9) % 5.5);
      ambientPos[i * 3 + 2] = ((i * 5.1) % 24) - 12;
    }
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute("position", new THREE.BufferAttribute(ambientPos, 3));
    const ambientMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.2,
      transparent: true,
      opacity: 0.75,
    });
    const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
    scene.add(ambientPoints);

    // Transient 3D FX Pools (bursts, laser beams, ground click rings)
    const activeBursts: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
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

    // ResizeObserver for crisp responsive sizing (Renderer + Bloom Composer)
    function syncSize() {
      if (!container) return;
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(150, Math.round((w * 9) / 16));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setPixelRatio(dpr);
        composer.setSize(w, h);
      }
      if (bloomPass) {
        bloomPass.setSize(w, h);
      }
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    // Pointer Drag Orbit + Raycast Click Handler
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
            if (Math.hypot(spec.x - p.x, spec.z - p.z) < 4.5) {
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

      // Barrier unlock checks
      if (st.barrier1Open && !prevBarriersRef.current.b1) {
        prevBarriersRef.current.b1 = true;
        playSocialSfx("barrier", st.sfxEnabled);
        shakeRef.current = 0.35;
        onUnlockFixedItem(st.entryItem.id);
        fxQueueRef.current.push({
          kind: "burst",
          x: BARRIER1_X,
          y: 2,
          z: 0,
          color: 0xf59e0b,
          count: 26,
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
          y: 2,
          z: 0,
          color: 0x10b981,
          count: 30,
        });
      }

      barrier1Mesh.visible = !st.barrier1Open;
      barrier2Mesh.visible = !st.barrier2Open;

      // Movement & Turning Physics
      const p = playerStateRef.current;
      let moveFwd = 0;
      let moveStrafe = 0;
      let turnDelta = 0;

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
        p.yaw += turnDelta * 2.1 * dt;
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
        if (d > 0.75) {
          vx = dx / d;
          vz = dz / d;
          p.yaw = Math.atan2(vz, vx);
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
      if (vMag > 0.05) {
        const speed = 8.4;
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
        if (trailRef.current.length > 48) trailRef.current.pop();

        p.stepTimer += dt;
        if (p.stepTimer >= 0.26) {
          p.stepTimer = 0;
          playSocialSfx("step", st.sfxEnabled);
        }
      } else {
        p.moving = false;
      }

      // Sync Player Mesh + Stride + Orbiting Item Orbs
      heroRig.group.position.set(p.x, 0, p.z);
      heroRig.group.rotation.y = Math.PI / 2 - p.yaw;
      const swing = p.moving ? Math.sin(tSec * 12) * 0.48 : 0;
      heroRig.leftLeg.rotation.x = swing;
      heroRig.rightLeg.rotation.x = -swing;
      heroRig.leftArm.rotation.x = -swing * 0.7;
      heroRig.rightArm.rotation.x = swing * 0.7;

      const isFirst = cameraViewRef.current === "first";
      heroRig.group.visible = !isFirst;
      fpCompassGroup.visible = isFirst;
      if (isFirst) {
        fpCompassGroup.position.y = -0.26 + (p.moving ? Math.sin(tSec * 12) * 0.015 : 0);
      }

      heroOrbs.forEach((orb, idx) => {
        orb.visible = idx < st.ownedItemsCount && !isFirst;
        if (orb.visible) {
          const ang = tSec * 2.2 + (idx * Math.PI * 2) / Math.max(1, st.ownedItemsCount);
          orb.position.set(
            p.x + Math.cos(ang) * 1.1,
            1.65 + Math.sin(tSec * 3 + idx) * 0.14,
            p.z + Math.sin(ang) * 1.1
          );
          orb.rotation.y += dt * 2.5;
        }
      });

      // Followers (Rescued NPCs)
      const r1Ok = st.answers[st.rescueQ1.id] === st.rescueQ1.correctIndex;
      const r2Ok = st.answers[st.rescueQ2.id] === st.rescueQ2.correctIndex;
      [
        { ok: r1Ok, rig: follower1, offset: 14 },
        { ok: r2Ok, rig: follower2, offset: 28 },
      ].forEach(({ ok, rig, offset }) => {
        rig.group.visible = ok;
        if (ok) {
          const tPt = trailRef.current[offset] ?? {
            x: p.x - offset * 0.12,
            z: p.z,
          };
          const fDx = tPt.x - rig.group.position.x;
          const fDz = tPt.z - rig.group.position.z;
          rig.group.position.x += fDx * Math.min(1, dt * 8);
          rig.group.position.z += fDz * Math.min(1, dt * 8);
          if (Math.hypot(fDx, fDz) > 0.05) {
            rig.group.rotation.y = Math.atan2(fDx, fDz);
          }
          const fSwing = p.moving ? Math.sin(tSec * 12 + offset) * 0.4 : 0;
          rig.leftLeg.rotation.x = fSwing;
          rig.rightLeg.rotation.x = -fSwing;
        }
      });

      // Animate Uncanny Boss Vortex + Writhing Tentacles + Objective Beacon + Nodes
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

      bossGroup.position.y = 2.4 + Math.sin(tSec * 2.2) * 0.18;
      bossGroup.scale.setScalar(
        st.barrier2Open ? 0.48 : 1 + Math.sin(tSec * 3.1) * 0.06
      );
      bossCoreMat.emissive.setHex(st.barrier2Open ? 0x10b981 : 0xdc2626);
      bossCoreMat.emissiveIntensity = st.barrier2Open ? 0.7 : 1.35;
      bossLight.color.setHex(st.barrier2Open ? 0x10b981 : 0xdc2626);
      bossLight.intensity = st.barrier2Open
        ? 1.1
        : 2.1 + Math.sin(tSec * 11) * 0.45 + Math.sin(tSec * 23) * 0.22;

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
        const rad = 2.0 + (i % 2) * 0.45;
        sh.position.set(
          Math.cos(ang) * rad,
          Math.sin(tSec * 2.4 + i) * 0.75,
          Math.sin(ang) * rad
        );
        sh.rotation.x += dt * 1.8;
        sh.rotation.y += dt * 2.2;
      });

      bossEyeOrbs.forEach((orb, i) => {
        const ang = -tSec * 1.9 + (i * Math.PI) / 2;
        orb.position.set(
          Math.cos(ang) * 1.55,
          0.55 + Math.sin(tSec * 3.5 + i * 1.3) * 0.42,
          Math.sin(ang) * 1.55
        );
        orb.visible = !st.barrier2Open;
      });

      let activeObjectiveNode: WorldNodeSpec | null = null;
      st.worldNodes.forEach((spec) => {
        if (spec.isObjective && spec.unlocked) activeObjectiveNode = spec;
        const entry = nodeGroups.get(spec.id);
        if (!entry) return;
        entry.group.visible =
          spec.id === "rescue1" || spec.id === "rescue2"
            ? st.answers[spec.id === "rescue1" ? st.rescueQ1.id : st.rescueQ2.id] ===
              undefined
            : true;
        if (entry.cageMesh) {
          entry.cageMesh.rotation.y += dt * 1.2;
        } else if (spec.id === "portalA" || spec.id === "portalB") {
          entry.accentMesh.rotation.z += dt * 2.4;
        } else {
          entry.accentMesh.rotation.y += dt * 1.8;
          entry.accentMesh.position.y = 1.8 + Math.sin(tSec * 3 + spec.x) * 0.14;
          const gemMat = entry.accentMesh.material as THREE.MeshStandardMaterial;
          if (spec.completed) {
            gemMat.color.setHex(0x10b981);
            gemMat.emissive.setHex(0x059669);
          } else if (!spec.unlocked) {
            gemMat.color.setHex(0x78716c);
            gemMat.emissiveIntensity = 0.05;
          }
        }
      });

      if (activeObjectiveNode) {
        const obj = activeObjectiveNode as WorldNodeSpec;
        beaconMesh.visible = true;
        beaconMesh.position.set(obj.x, 3.8, obj.z);
        beaconMesh.rotation.y += dt * 1.4;
      } else {
        beaconMesh.visible = false;
      }

      // Consume queued FX bursts / beams / rings
      while (fxQueueRef.current.length > 0) {
        const ev = fxQueueRef.current.shift();
        if (!ev) break;
        if (ev.kind === "burst") {
          for (let i = 0; i < ev.count; i++) {
            const ang = (Math.PI * 2 * i) / ev.count;
            const spd = 2.8 + (i % 5) * 0.9;
            const pm = new THREE.Mesh(
              new THREE.SphereGeometry(0.14, 6, 6),
              new THREE.MeshBasicMaterial({ color: ev.color, transparent: true })
            );
            pm.position.set(ev.x, ev.y, ev.z);
            scene.add(pm);
            activeBursts.push({
              mesh: pm,
              vx: Math.cos(ang) * spd,
              vy: 2.2 + (i % 4) * 0.7,
              vz: Math.sin(ang) * spd,
              life: 0,
              maxLife: 0.85,
            });
          }
        } else if (ev.kind === "beam") {
          const bm = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 10, 10),
            new THREE.MeshBasicMaterial({ color: ev.color })
          );
          bm.position.set(ev.sx, 1.4, ev.sz);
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
            new THREE.RingGeometry(0.2, 0.38, 24),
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
        }
      }

      // Step 3D Bursts
      for (let i = activeBursts.length - 1; i >= 0; i--) {
        const b = activeBursts[i];
        b.life += dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        b.vy -= 5.2 * dt;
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

      // Step 3D Beams
      for (let i = activeBeams.length - 1; i >= 0; i--) {
        const b = activeBeams[i];
        b.progress += dt * 3.2;
        b.mesh.position.set(
          b.sx + (b.tx - b.sx) * b.progress,
          1.5 + b.progress * 0.8,
          b.sz + (b.tz - b.sz) * b.progress
        );
        if (b.progress >= 1) {
          playSocialSfx("bossHit", st.sfxEnabled);
          shakeRef.current = 0.28;
          fxQueueRef.current.push({
            kind: "burst",
            x: b.tx,
            y: 2.3,
            z: b.tz,
            color: b.color,
            count: 20,
          });
          scene.remove(b.mesh);
          disposeObjectTree(b.mesh);
          activeBeams.splice(i, 1);
        }
      }

      // Step 3D Click Rings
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

      // Drift atmospheric snow/motes
      const posAttr = ambientGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < ambientCount; i++) {
        let ny = posAttr.getY(i) - dt * 0.55;
        let nx = posAttr.getX(i) - dt * 0.45;
        if (ny < 0.2) ny = 6.0;
        if (nx < -24) nx = 24;
        posAttr.setXY(i, nx, ny);
      }
      posAttr.needsUpdate = true;

      // Update Camera (Smooth 1st Person vs 3rd Person Chase)
      const fx = Math.cos(p.yaw);
      const fz = Math.sin(p.yaw);
      let shakeX = 0;
      let shakeY = 0;
      if (shakeRef.current > 0) {
        shakeX = Math.sin(now * 0.35) * shakeRef.current;
        shakeY = Math.cos(now * 0.45) * shakeRef.current;
        shakeRef.current = Math.max(0, shakeRef.current - dt * 1.4);
      }

      if (isFirst) {
        camera.position.set(p.x + shakeX, 1.72 + shakeY, p.z);
        const lookDist = 10;
        const cp = Math.cos(p.pitch);
        const sp = Math.sin(p.pitch);
        camera.lookAt(
          p.x + fx * cp * lookDist,
          1.72 + sp * lookDist,
          p.z + fz * cp * lookDist
        );
      } else {
        const targetCamX = p.x - fx * 8.2 + shakeX;
        const targetCamY = 4.9 - p.pitch * 3.0 + shakeY;
        const targetCamZ = p.z - fz * 8.2;
        camera.position.lerp(
          new THREE.Vector3(targetCamX, targetCamY, targetCamZ),
          Math.min(1, dt * 8)
        );
        camera.lookAt(p.x + fx * 2.4, 1.35, p.z + fz * 2.4);
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // Draw crisp 2D Mini-Radar overlay
      const radar = radarCanvasRef.current;
      const rctx = radar?.getContext("2d");
      if (radar && rctx) {
        const rw = radar.width;
        const rh = radar.height;
        rctx.clearRect(0, 0, rw, rh);
        rctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        rctx.fillRect(0, 0, rw, rh);

        const toRx = (wx: number) => ((wx + 24) / 48) * rw;
        const toRz = (wz: number) => ((wz + 12) / 24) * rh;

        // Barrier lines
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

        // Objective & Portals
        st.worldNodes.forEach((n) => {
          if (!n.unlocked) return;
          rctx.fillStyle = n.isObjective
            ? "#fbbf24"
            : n.completed
              ? "#34d399"
              : "#94a3b8";
          rctx.beginPath();
          rctx.arc(toRx(n.x), toRz(n.z), n.isObjective ? 4 : 2.5, 0, Math.PI * 2);
          rctx.fill();
        });

        // Player arrow
        const pxR = toRx(p.x);
        const pzR = toRz(p.z);
        rctx.save();
        rctx.translate(pxR, pzR);
        rctx.rotate(p.yaw);
        rctx.fillStyle = "#60a5fa";
        rctx.beginPath();
        rctx.moveTo(6, 0);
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
      panoTex.dispose();
      muralTex.dispose();
      entityPortraitTex.dispose();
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
    onUnlockFixedItem,
    openNodeModal,
    theme.accentColor,
    theme.groundBg,
    theme.landmarkStyle,
    theme.pathColor,
    theme.roofColor,
    theme.sitePhotoSrc,
  ]);

  const handleSmartAction = useCallback(() => {
    const p = playerStateRef.current;
    let nearest: WorldNodeSpec | null = null;
    let bestD = 4.6;
    for (const n of worldNodes) {
      if (!n.unlocked) continue;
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
        fxQueueRef.current.push({
          kind: "beam",
          sx: p.x,
          sz: p.z,
          tx: 0,
          tz: 0,
          color: isCorrect ? 0xf59e0b : 0x94a3b8,
        });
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
          q.id === rescueQ1.id ? NODE_COORDS.rescue1 : NODE_COORDS.rescue2;
        const rIdx: 0 | 1 = q.id === rescueQ1.id ? 0 : 1;
        if (isCorrect) {
          playSocialSfx("rescue", sfxEnabled);
          fxQueueRef.current.push({
            kind: "burst",
            x: pos.x,
            y: 1.6,
            z: pos.z,
            color: 0x10b981,
            count: 22,
          });
          setFieldChatter({
            speaker: getTrappedSpeaker(rIdx, q.trappedPerson, true),
            text: `구해주셔서 고마워요, 준선 요원! 3D 뒤쪽에서 안전하게 따라갈게요!`,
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
          q.id === gateQ1.id ? NODE_COORDS.gateQuiz1 : NODE_COORDS.gateQuiz2;
        fxQueueRef.current.push({
          kind: "burst",
          x: pos.x,
          y: 1.8,
          z: pos.z,
          color: isCorrect ? 0x1e3a5f : 0x9b2c2c,
          count: 16,
        });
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
    [answers, caseFile, gateQ1.id, onSelectOption, rescueQ1.id, sfxEnabled]
  );

  const handlePortalChoice = useCallback(
    (isTrueExit: boolean) => {
      if (isTrueExit) {
        playSocialSfx("victory", sfxEnabled);
        fxQueueRef.current.push({
          kind: "burst",
          x: NODE_COORDS.portalA.x,
          y: 2,
          z: 0,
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
          BARRIER2_X + 1.5,
          playerStateRef.current.x - 3.6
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
    [caseFile, onTryExit, sfxEnabled]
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
          ? "감히 나의 3D 발원지에 들어왔느냐! 역사 개념의 시험을 받아라!"
          : activeQuizQuestion.phase === "rescue"
            ? "도와주세요! 시간 결계 속에 갇혀 나갈 수가 없어요!"
            : "관문을 여는 열쇠 문제야. 차근차근 풀고 결계를 통과하자!");
  }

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
    <section className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden">
      {/* Top In-Game 3D HUD Bar */}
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
          <button
            type="button"
            onClick={toggleCameraView}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1e3a5f] bg-[#f5f8fb] px-3 py-1 text-[#1e3a5f] hover:bg-[#1e3a5f] hover:text-white transition-colors"
          >
            {cameraView === "first" ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <User className="h-3.5 w-3.5" />
            )}
            <span>{cameraView === "first" ? "1인칭 시점 (V)" : "3인칭 시점 (V)"}</span>
          </button>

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

      {/* Main 3D WebGL Viewport + Radar + First-Person Crosshair */}
      <div
        ref={containerRef}
        className="relative w-full min-w-0 max-w-full aspect-[16/9] rounded-2xl border-2 border-[#1e3a5f]/35 bg-[#dbe4ee] overflow-hidden shadow-sm"
      >
        <canvas
          ref={canvasRef}
          style={{ width: "100%", height: "100%" }}
          className="block w-full h-full cursor-grab active:cursor-grabbing select-none touch-none"
        />

        {/* Mini-Radar Overlay */}
        <div className="pointer-events-none absolute top-2.5 right-2.5 rounded-lg border border-white/30 overflow-hidden shadow-md">
          <canvas
            ref={radarCanvasRef}
            width={148}
            height={78}
            className="block w-[112px] h-[59px] sm:w-[148px] sm:h-[78px]"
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
          <div className="rounded-lg bg-stone-950/70 px-2.5 py-1 text-[13px] font-semibold text-white">
            {cameraView === "first" ? "1인칭 시점 · 드래그로 둘러보기" : "3인칭 추적 · 드래그 시점 회전"}
          </div>
          <div className="rounded-lg bg-stone-950/60 px-2.5 py-0.5 text-[12px] font-medium text-amber-200 hidden sm:block">
            {theme.sitePhotoLabel} · PBR + Bloom 3D
          </div>
        </div>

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

        {/* Interactive Overlay Modal with Character Portraits */}
        {activeModal && (
          <div className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-2 border-[#1e3a5f]/30 bg-white p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3">
                <div className="space-y-0.5">
                  <p className="text-[13px] font-bold text-[#9b2c2c] tabular-nums">
                    {caseFile.code} · 제 {runNumber}차 3D 현장 출동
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

              {activeModal.kind === "entryRitual" && (
                <div className="space-y-4">
                  <RpgDialogueBox
                    speaker={getJunseonSpeaker(entryRitualDone ? "victory" : "agent")}
                    side="right"
                    text={
                      entryRitualDone
                        ? "진입 수칙 실행 완료! 이제 양쪽 관문 기둥으로 이동해 1차 결계를 열자!"
                        : "여기가 구역 입구 제단이야! 선배 일지에 적힌 진입 절차를 실행해서 경계를 통과하자"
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
                          fxQueueRef.current.push({
                            kind: "burst",
                            x: NODE_COORDS.entryAltar.x,
                            y: 1.6,
                            z: NODE_COORDS.entryAltar.z,
                            color: 0x1e3a5f,
                            count: 20,
                          });
                          onExecuteEntryRitual();
                          setFieldChatter({
                            speaker: getJunseonSpeaker("agent"),
                            text: "좋아! 진입 수칙 실행 완료! 이제 1구역 기둥 2곳의 관문 퀴즈를 풀자!",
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
                        ? `[${entityItem.name}] 장착 완료! 이제 발원지 중앙의 이상 개체에게 빛을 발사하자!`
                        : `준선 요원! 여기서 핵심 개념 장비 [${entityItem.name}]을 가동해야 이상 개체의 파동을 막아낼 수 있어`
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
                          fxQueueRef.current.push({
                            kind: "burst",
                            x: NODE_COORDS.itemPedestal.x,
                            y: 1.8,
                            z: NODE_COORDS.itemPedestal.z,
                            color: 0xf59e0b,
                            count: 20,
                          });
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
                          ? "장비 가동 확인 · 개체로 이동"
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
                        {caseFile.pageRange} · 핵심 개념: {activeQuizQuestion.conceptTitle}
                      </span>
                      {activeQuizModal.rescueMode && activeQuizQuestion.trappedPerson && (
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
                          onClick={() => handleOptionAnswerInModal(activeQuizQuestion, idx)}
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
                          <span className="font-bold mr-2 tabular-nums">{idx + 1}.</span>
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
                        <span>이번 문제의 가르침: {activeQuizQuestion.teachingPoint}</span>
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
                      {activeQuizAnswered ? "확인 · 3D 탐험 계속" : "나중에 풀고 이동"}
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
                        : "조심해 준선! 잘못된 탈출법을 고르면 구역에 갇힐 수 있어. 선배 일지와 똑같은지 확인해 봐!"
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
                          올바른 탈출 수칙 확인 완료! 구출한 사람들과 귀환해 내 탐사일지를 작성할 수 있습니다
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

      {/* Live Dark-Navy RPG Portrait Dialogue Bar */}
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

      {/* Bottom 3D Interactive Controls Dock */}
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
              3D 조작: WASD 이동 · 드래그/좌우키 시점 회전 · V(1/3인칭 전환) · 스페이스(조사)
            </p>
            <p className="hidden sm:block">
              바닥이나 빛나는 유물을 직접 클릭해 이동할 수도 있습니다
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

      {/* Bottom Zone Progress Strip */}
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
          <span>2구역 개체·드릴</span>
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
          <span>3구역 구조·탈출</span>
          <span className="tabular-nums">
            {exitRitualDone
              ? "탈출 가능"
              : `${bundle.rescue.filter((q) => answers[q.id] !== undefined).length}/2`}
          </span>
        </div>
      </div>
    </section>
  );
}
