export const WORLD_MIN_X = -46;
export const WORLD_MAX_X = 46;
export const WORLD_MIN_Z = -22;
export const WORLD_MAX_Z = 22;
export const BARRIER1_X = -15;
export const BARRIER2_X = 16;

export type NodeKind =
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
  | "portalB"
  | "clue1"
  | "clue2"
  | "clue3"
  | "clue4";

export interface WorldPoint {
  x: number;
  z: number;
}

export type EnvPropKind =
  | "pavilion"
  | "pineTree"
  | "watchtower"
  | "tramcar"
  | "brickBuilding"
  | "marketStall"
  | "monumentStele"
  | "brazier"
  | "pond"
  | "geojunggi"
  | "stoneArch";

export interface EnvPropSpec {
  kind: EnvPropKind;
  x: number;
  z: number;
  rotY?: number;
  scale?: number;
}

export interface SiteWorldLayout {
  spawn: WorldPoint;
  bossPos: WorldPoint;
  nodes: Record<NodeKind, WorldPoint>;
  envProps: EnvPropSpec[];
}

const DEFAULT_NODES: Record<NodeKind, WorldPoint> = {
  seniorBoard: { x: -39, z: -13.5 },
  entryAltar: { x: -30, z: 0 },
  gateQuiz1: { x: -21, z: -12.5 },
  gateQuiz2: { x: -21, z: 12.5 },
  clue1: { x: -31, z: 14.5 },
  itemPedestal: { x: -8.5, z: -14.5 },
  entityQuiz1: { x: -5.5, z: -4.2 },
  entityQuiz2: { x: 6.5, z: 4.4 },
  drillConsole: { x: 8.5, z: 15.0 },
  clue2: { x: -9.5, z: 13.8 },
  clue3: { x: 9.8, z: -14.0 },
  rescue1: { x: 26, z: -12.5 },
  rescue2: { x: 26, z: 12.5 },
  clue4: { x: 31, z: 0 },
  portalA: { x: 40.5, z: -10.5 },
  portalB: { x: 40.5, z: 10.5 },
};

const CASE_LAYOUTS: Record<string, SiteWorldLayout> = {
  "case-01": {
    spawn: { x: -40, z: 0 },
    bossPos: { x: 0.5, z: 0 },
    nodes: { ...DEFAULT_NODES },
    envProps: [
      { kind: "pavilion", x: -32, z: -17.5, rotY: 0 },
      { kind: "pineTree", x: -42, z: 16 },
      { kind: "pineTree", x: -19, z: -17.5 },
      { kind: "pond", x: -1, z: -16.5 },
      { kind: "pineTree", x: 12, z: 17.5 },
      { kind: "pavilion", x: 34, z: -17.5, rotY: 0 },
      { kind: "pineTree", x: 37, z: 17 },
      { kind: "brazier", x: -18, z: -3.8 },
      { kind: "brazier", x: -18, z: 3.8 },
    ],
  },
  "case-02": {
    spawn: { x: -40, z: 2 },
    bossPos: { x: 0.5, z: -0.5 },
    nodes: {
      ...DEFAULT_NODES,
      gateQuiz1: { x: -22, z: -14 },
      gateQuiz2: { x: -20, z: 11 },
      clue1: { x: -34, z: 15 },
      itemPedestal: { x: -9.5, z: -13.5 },
      entityQuiz1: { x: -6.0, z: 3.8 },
      entityQuiz2: { x: 6.2, z: -4.2 },
      clue2: { x: -8.5, z: 15.2 },
      clue3: { x: 10.5, z: 13.5 },
      drillConsole: { x: 8.5, z: -14.8 },
    },
    envProps: [
      { kind: "pavilion", x: 0, z: -17.2, rotY: 0 },
      { kind: "pond", x: -31, z: -16.5 },
      { kind: "monumentStele", x: -18, z: -5 },
      { kind: "pineTree", x: 22, z: -17.5 },
      { kind: "pineTree", x: 42, z: -17 },
      { kind: "brazier", x: 18.5, z: -3.8 },
      { kind: "brazier", x: 18.5, z: 3.8 },
    ],
  },
  "case-03": {
    spawn: { x: -41, z: 0 },
    bossPos: { x: 0.5, z: 0 },
    nodes: {
      ...DEFAULT_NODES,
      seniorBoard: { x: -39, z: -14 },
      clue1: { x: -29, z: 15 },
      entityQuiz1: { x: -5.8, z: -5.2 },
      entityQuiz2: { x: 6.8, z: 5.0 },
      rescue1: { x: 24, z: -14 },
      rescue2: { x: 28, z: 13.5 },
      clue4: { x: 32, z: -2.2 },
    },
    envProps: [
      { kind: "watchtower", x: -36, z: 17.5 },
      { kind: "watchtower", x: 0, z: -17.5 },
      { kind: "watchtower", x: 38, z: -17.5 },
      { kind: "brazier", x: -24, z: -5.5 },
      { kind: "brazier", x: -24, z: 5.5 },
      { kind: "brazier", x: 20, z: -4.5 },
      { kind: "brazier", x: 20, z: 4.5 },
      { kind: "pineTree", x: 13, z: -17 },
      { kind: "pineTree", x: 41, z: 17.5 },
    ],
  },
  "case-04": {
    spawn: { x: -40, z: -1 },
    bossPos: { x: 0.5, z: 0 },
    nodes: {
      ...DEFAULT_NODES,
      gateQuiz1: { x: -23, z: -13 },
      gateQuiz2: { x: -19, z: 13.5 },
      itemPedestal: { x: -10, z: 14.5 },
      drillConsole: { x: 10, z: -14.2 },
      clue2: { x: -7.5, z: -14.8 },
      clue3: { x: 9.5, z: 14.6 },
    },
    envProps: [
      { kind: "monumentStele", x: -28, z: -15.5 },
      { kind: "geojunggi", x: -1.5, z: -16.8 },
      { kind: "watchtower", x: 24, z: -17.5 },
      { kind: "pavilion", x: 35, z: 16.5, rotY: Math.PI },
      { kind: "pineTree", x: -42, z: 16.5 },
      { kind: "pineTree", x: 14, z: -17.5 },
      { kind: "pond", x: 23, z: 0 },
    ],
  },
  "case-05": {
    spawn: { x: -40, z: 0 },
    bossPos: { x: 0, z: 0.5 },
    nodes: {
      ...DEFAULT_NODES,
      clue1: { x: -33, z: 14.5 },
      entityQuiz1: { x: -6.2, z: -4.8 },
      entityQuiz2: { x: 6.2, z: -4.8 },
      drillConsole: { x: 0.5, z: 15.2 },
      clue2: { x: -10.5, z: 14.0 },
      clue3: { x: 11.0, z: 13.5 },
    },
    envProps: [
      { kind: "marketStall", x: -35, z: -17.5 },
      { kind: "marketStall", x: -21, z: 18 },
      { kind: "marketStall", x: -6, z: -18 },
      { kind: "marketStall", x: 8, z: -18 },
      { kind: "marketStall", x: 26, z: 18 },
      { kind: "pavilion", x: 36, z: -17.5 },
      { kind: "pineTree", x: -42, z: 17 },
      { kind: "brazier", x: -17.5, z: 0 },
    ],
  },
  "case-06": {
    spawn: { x: -40, z: 1 },
    bossPos: { x: 0.5, z: 0 },
    nodes: {
      ...DEFAULT_NODES,
      clue1: { x: -29, z: -15 },
      gateQuiz1: { x: -21, z: -8.5 },
      gateQuiz2: { x: -22, z: 14 },
      clue2: { x: -10, z: -14.5 },
      clue3: { x: 10.5, z: -14.5 },
      clue4: { x: 30, z: -14.5 },
      rescue1: { x: 24, z: -5.5 },
      rescue2: { x: 28, z: 14 },
    },
    envProps: [
      { kind: "watchtower", x: -36, z: 17 },
      { kind: "monumentStele", x: -26, z: 17 },
      { kind: "pond", x: 1, z: 16.5 },
      { kind: "brickBuilding", x: 0, z: -18 },
      { kind: "pineTree", x: 21, z: 17.5 },
      { kind: "pineTree", x: 42, z: -17.5 },
    ],
  },
  "case-07": {
    spawn: { x: -41, z: 0 },
    bossPos: { x: 0.5, z: 0 },
    nodes: {
      ...DEFAULT_NODES,
      clue1: { x: -33, z: 14.5 },
      itemPedestal: { x: -10, z: -14 },
      clue2: { x: -10, z: 14.5 },
      clue3: { x: 10, z: -14.5 },
      drillConsole: { x: 10, z: 14.5 },
      clue4: { x: 31, z: 1.5 },
    },
    envProps: [
      { kind: "stoneArch", x: -25, z: 0 },
      { kind: "brickBuilding", x: 0, z: -17.8 },
      { kind: "brickBuilding", x: 32, z: -17.8 },
      { kind: "monumentStele", x: -34, z: -17.5 },
      { kind: "pineTree", x: 21, z: 17.5 },
      { kind: "pineTree", x: -42, z: 17.5 },
    ],
  },
  "case-08": {
    spawn: { x: -41, z: 0 },
    bossPos: { x: 0.5, z: 0 },
    nodes: {
      ...DEFAULT_NODES,
      seniorBoard: { x: -38, z: -13 },
      entryAltar: { x: -30, z: 0 },
      gateQuiz1: { x: -22, z: -13 },
      gateQuiz2: { x: -20, z: 12.5 },
      clue1: { x: -33, z: 14.8 },
      itemPedestal: { x: -9.5, z: -14.5 },
      entityQuiz1: { x: -5.8, z: -4.4 },
      entityQuiz2: { x: 6.4, z: 4.4 },
      drillConsole: { x: 9.5, z: 14.8 },
      clue2: { x: -9.8, z: 14.5 },
      clue3: { x: 10.5, z: -14.2 },
      rescue1: { x: 25, z: -12.8 },
      rescue2: { x: 28, z: 12.8 },
      clue4: { x: 31, z: -2.0 },
    },
    envProps: [
      { kind: "tramcar", x: -24, z: 4.5, rotY: 0 },
      { kind: "tramcar", x: 24, z: -4.5, rotY: Math.PI },
      { kind: "brickBuilding", x: -28, z: -18.2 },
      { kind: "brickBuilding", x: 0, z: -18.2 },
      { kind: "brickBuilding", x: 34, z: 18.2, rotY: Math.PI },
      { kind: "pineTree", x: -42, z: 17.5 },
      { kind: "pineTree", x: 42, z: -17.5 },
    ],
  },
  "case-09": {
    spawn: { x: -41, z: 0 },
    bossPos: { x: 0.5, z: 0 },
    nodes: {
      ...DEFAULT_NODES,
      seniorBoard: { x: -39, z: -13.5 },
      clue1: { x: -31, z: 14.5 },
      gateQuiz1: { x: -21, z: -12.5 },
      gateQuiz2: { x: -21, z: 12.5 },
      itemPedestal: { x: -9.5, z: -14.5 },
      entityQuiz1: { x: -6.0, z: -4.6 },
      entityQuiz2: { x: 6.2, z: 4.6 },
      clue2: { x: -9.5, z: 14.2 },
      clue3: { x: 10.0, z: -14.2 },
      drillConsole: { x: 9.5, z: 14.6 },
      rescue1: { x: 25, z: -13.0 },
      rescue2: { x: 27, z: 13.0 },
      clue4: { x: 32, z: 0 },
    },
    envProps: [
      { kind: "stoneArch", x: -25.5, z: 0 },
      { kind: "brickBuilding", x: 0, z: -18.2 },
      { kind: "monumentStele", x: -35, z: -17.5 },
      { kind: "brazier", x: -23.5, z: -4.2 },
      { kind: "brazier", x: -23.5, z: 4.2 },
      { kind: "brazier", x: 19, z: -5.0 },
      { kind: "brazier", x: 19, z: 5.0 },
      { kind: "watchtower", x: 36, z: -17.5 },
      { kind: "pineTree", x: -42, z: 17 },
      { kind: "pineTree", x: 39, z: 17.5 },
    ],
  },
};

export function getSiteWorldLayout(caseId: string): SiteWorldLayout {
  return CASE_LAYOUTS[caseId] ?? CASE_LAYOUTS["case-01"];
}

/**
 * Tiered ground elevation for HD-2D depth (stone terraces & central anomaly sanctum dais).
 */
export function getTerrainHeight(x: number, z: number): number {
  // Zone 2 Central Sanctum raised stone dais
  const distBoss = Math.hypot(x - 0.5, z);
  if (distBoss <= 4.4) return 0.52;
  if (distBoss <= 6.2) return 0.52 * ((6.2 - distBoss) / 1.8);

  // Zone 1 Entry Altar terrace
  const distAltar = Math.hypot(x + 30, z);
  if (distAltar <= 2.4) return 0.36;
  if (distAltar <= 3.6) return 0.36 * ((3.6 - distAltar) / 1.2);

  // Zone 3 Escape Gate eastern stone terrace
  if (x >= 37.5 && Math.abs(z) <= 14.5) return 0.36;
  if (x >= 35.8 && x < 37.5 && Math.abs(z) <= 14.5) {
    return 0.36 * ((x - 35.8) / 1.7);
  }

  return 0;
}
