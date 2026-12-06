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
  | "newspaper"
  | "spark"
  | "ember";

export type LandmarkStyle =
  | "hanok"
  | "library"
  | "fortress"
  | "hwaseong"
  | "market"
  | "harbor"
  | "independence"
  | "tramway"
  | "memorial";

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
  sitePhotoSrc: string;
  sitePhotoLabel: string;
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
    sitePhotoSrc: "/images/social/sites/case-01.jpg",
    sitePhotoLabel: "실사 배경 · 안동 하회마을 양진당 종갓집",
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
    sitePhotoSrc: "/images/social/sites/case-02.jpg",
    sitePhotoLabel: "실사 배경 · 경복궁 근정전",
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
    sitePhotoSrc: "/images/social/sites/case-03.jpg",
    sitePhotoLabel: "실사 배경 · 남한산성 수어장대·성곽",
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
    sitePhotoSrc: "/images/social/sites/case-04.jpg",
    sitePhotoLabel: "실사 배경 · 수원 화성행궁",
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
    sitePhotoSrc: "/images/social/sites/case-05.jpg",
    sitePhotoLabel: "실사 배경 · 한국민속촌 장터 어귀",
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
    sitePhotoSrc: "/images/social/sites/case-06.jpg",
    sitePhotoLabel: "실사 배경 · 강화도 광성보 전적비",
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
    sitePhotoSrc: "/images/social/sites/case-07.jpg",
    sitePhotoLabel: "실사 배경 · 독립문과 근대 거리",
    zone1Title: "1구역 · 독립문 아치",
    zone2Title: "2구역 · 이권 그림자 중심",
    zone3Title: "3구역 · 만민 공동회 & 대한문",
  },
  "case-08": {
    groundBg: "#e4e7ec",
    zone1Tint: "rgba(30, 58, 95, 0.07)",
    zone2Tint: "rgba(180, 83, 9, 0.1)",
    zone3Tint: "rgba(31, 81, 63, 0.08)",
    pathColor: "#c9d0da",
    roofColor: "#334155",
    accentColor: "#b45309",
    entityCoreColor: "#c2410c",
    particleKind: "spark",
    particleColor: "rgba(251, 191, 36, 0.82)",
    landmarkStyle: "tramway",
    sitePhotoSrc: "/images/social/sites/case-08.jpg",
    sitePhotoLabel: "실사 배경 · 옛 서울 전차 381호",
    zone1Title: "1구역 · 경복궁 전등·전차역",
    zone2Title: "2구역 · 교환선·철도 발원지",
    zone3Title: "3구역 · 근대 학교 & 양옥 출구",
  },
  "case-09": {
    groundBg: "#e1e3e6",
    zone1Tint: "rgba(30, 58, 95, 0.08)",
    zone2Tint: "rgba(155, 44, 44, 0.12)",
    zone3Tint: "rgba(31, 81, 63, 0.08)",
    pathColor: "#c6cad0",
    roofColor: "#1e293b",
    accentColor: "#9b2c2c",
    entityCoreColor: "#dc2626",
    particleKind: "ember",
    particleColor: "rgba(248, 113, 113, 0.85)",
    landmarkStyle: "memorial",
    sitePhotoSrc: "/images/social/sites/case-09.jpg",
    sitePhotoLabel: "실사 배경 · 덕수궁 중명전",
    zone1Title: "1구역 · 현충문·손기정 기록관",
    zone2Title: "2구역 · 을사늑약·헤이그 균열",
    zone3Title: "3구역 · 항일 의병·만주 출구",
  },
};

export function getSiteMapTheme(caseId: string): SiteMapTheme {
  return SITE_MAP_THEMES[caseId] ?? SITE_MAP_THEMES["case-01"];
}
