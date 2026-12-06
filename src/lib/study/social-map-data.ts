export const WORLD_W = 960;
export const WORLD_H = 540;
export const BARRIER_1_X = 315;
export const BARRIER_2_X = 645;

export interface MapPoint {
  x: number;
  y: number;
}

export const MAP_NODES = {
  spawn: { x: 88, y: 270 },
  seniorBoard: { x: 96, y: 122 },
  entryAltar: { x: 185, y: 270 },
  gateQuiz1: { x: 248, y: 158 },
  gateQuiz2: { x: 248, y: 382 },
  itemPedestal: { x: 405, y: 152 },
  entityBoss: { x: 485, y: 268 },
  drillConsole: { x: 548, y: 398 },
  rescue1: { x: 740, y: 168 },
  rescue2: { x: 740, y: 374 },
  portalA: { x: 874, y: 182 },
  portalB: { x: 874, y: 360 },
} as const satisfies Record<string, MapPoint>;

export type AmbientParticleKind =
  | "paper"
  | "hangul"
  | "snowfire"
  | "gold"
  | "lantern"
  | "mist"
  | "newspaper";

export type LandmarkStyle =
  | "hanok"
  | "library"
  | "fortress"
  | "hwaseong"
  | "market"
  | "harbor"
  | "independence";

export interface SiteMapTheme {
  groundBg: string;
  zone1Tint: string;
  zone2Tint: string;
  zone3Tint: string;
  pathColor: string;
  roofColor: string;
  accentColor: string;
  entityCoreColor: string;
  particleKind: AmbientParticleKind;
  particleColor: string;
  landmarkStyle: LandmarkStyle;
  zone1Title: string;
  zone2Title: string;
  zone3Title: string;
}

export const SITE_MAP_THEMES: Record<string, SiteMapTheme> = {
  "case-01": {
    groundBg: "#ede7da",
    zone1Tint: "rgba(30, 58, 95, 0.06)",
    zone2Tint: "rgba(155, 44, 44, 0.09)",
    zone3Tint: "rgba(31, 81, 63, 0.07)",
    pathColor: "#d8cdb8",
    roofColor: "#475569",
    accentColor: "#1e3a5f",
    entityCoreColor: "#9b2c2c",
    particleKind: "paper",
    particleColor: "rgba(255, 251, 240, 0.85)",
    landmarkStyle: "hanok",
    zone1Title: "1구역 · 종갓집 대문",
    zone2Title: "2구역 · 가첩 발원지",
    zone3Title: "3구역 · 안채·사랑채 & 탈출구",
  },
  "case-02": {
    groundBg: "#e7ecf0",
    zone1Tint: "rgba(30, 58, 95, 0.07)",
    zone2Tint: "rgba(180, 83, 9, 0.09)",
    zone3Tint: "rgba(31, 81, 63, 0.07)",
    pathColor: "#cfd8e0",
    roofColor: "#1e3a5f",
    accentColor: "#0f766e",
    entityCoreColor: "#b45309",
    particleKind: "hangul",
    particleColor: "rgba(30, 58, 95, 0.55)",
    landmarkStyle: "library",
    zone1Title: "1구역 · 집현전 편액 앞",
    zone2Title: "2구역 · 시간 왜곡 서고",
    zone3Title: "3구역 · 발명실 & 회랑 출구",
  },
  "case-03": {
    groundBg: "#e3e7ea",
    zone1Tint: "rgba(30, 58, 95, 0.08)",
    zone2Tint: "rgba(185, 28, 28, 0.11)",
    zone3Tint: "rgba(31, 81, 63, 0.08)",
    pathColor: "#cbd2d9",
    roofColor: "#334155",
    accentColor: "#9b2c2c",
    entityCoreColor: "#dc2626",
    particleKind: "snowfire",
    particleColor: "rgba(255, 255, 255, 0.85)",
    landmarkStyle: "fortress",
    zone1Title: "1구역 · 부산진~성첩",
    zone2Title: "2구역 · 전란 시간선 균열",
    zone3Title: "3구역 · 남한산성 & 성문 출구",
  },
  "case-04": {
    groundBg: "#ece6dc",
    zone1Tint: "rgba(30, 58, 95, 0.06)",
    zone2Tint: "rgba(161, 98, 7, 0.1)",
    zone3Tint: "rgba(31, 81, 63, 0.07)",
    pathColor: "#d6cab8",
    roofColor: "#4b5563",
    accentColor: "#92400e",
    entityCoreColor: "#b45309",
    particleKind: "gold",
    particleColor: "rgba(217, 119, 6, 0.55)",
    landmarkStyle: "hwaseong",
    zone1Title: "1구역 · 성균관 탕평비",
    zone2Title: "2구역 · 규장각 교지 균열",
    zone3Title: "3구역 · 실학 연구실 & 팔달문",
  },
  "case-05": {
    groundBg: "#efe7d6",
    zone1Tint: "rgba(180, 83, 9, 0.06)",
    zone2Tint: "rgba(155, 44, 44, 0.08)",
    zone3Tint: "rgba(31, 81, 63, 0.08)",
    pathColor: "#dcccb0",
    roofColor: "#78350f",
    accentColor: "#b45309",
    entityCoreColor: "#9b2c2c",
    particleKind: "lantern",
    particleColor: "rgba(245, 158, 11, 0.65)",
    landmarkStyle: "market",
    zone1Title: "1구역 · 5일장 어귀",
    zone2Title: "2구역 · 공명첩 그림자",
    zone3Title: "3구역 · 장터 마당 & 정문 출구",
  },
  "case-06": {
    groundBg: "#e3e8ec",
    zone1Tint: "rgba(30, 58, 95, 0.08)",
    zone2Tint: "rgba(155, 44, 44, 0.1)",
    zone3Tint: "rgba(31, 81, 63, 0.08)",
    pathColor: "#c8d2dc",
    roofColor: "#1f2937",
    accentColor: "#1e3a5f",
    entityCoreColor: "#9b2c2c",
    particleKind: "mist",
    particleColor: "rgba(241, 245, 249, 0.72)",
    landmarkStyle: "harbor",
    zone1Title: "1구역 · 강화도 초지진",
    zone2Title: "2구역 · 위조 조약문·우정총국",
    zone3Title: "3구역 · 개혁 광장 & 나루터",
  },
  "case-07": {
    groundBg: "#e8eae6",
    zone1Tint: "rgba(30, 58, 95, 0.07)",
    zone2Tint: "rgba(155, 44, 44, 0.1)",
    zone3Tint: "rgba(31, 81, 63, 0.09)",
    pathColor: "#d0d4cc",
    roofColor: "#1e3a5f",
    accentColor: "#1f513f",
    entityCoreColor: "#9b2c2c",
    particleKind: "newspaper",
    particleColor: "rgba(255, 255, 255, 0.85)",
    landmarkStyle: "independence",
    zone1Title: "1구역 · 독립문 아치",
    zone2Title: "2구역 · 이권 그림자 중심",
    zone3Title: "3구역 · 만민 공동회 & 대한문",
  },
};

export function getSiteMapTheme(caseId: string): SiteMapTheme {
  return SITE_MAP_THEMES[caseId] ?? SITE_MAP_THEMES["case-01"];
}
