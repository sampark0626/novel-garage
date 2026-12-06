import type { SeniorKey, SocialCaseFile } from "@/lib/study/social-types";

export type RpgMood =
  | "agent"
  | "senior"
  | "entity"
  | "rescue"
  | "danger"
  | "victory";

export interface RpgSpeaker {
  name: string;
  role: string;
  avatarSrc: string;
  mood: RpgMood;
}

export const SENIOR_CAST: Record<
  SeniorKey,
  { name: string; title: string; avatarSrc: string }
> = {
  seoyun: {
    name: "수석 격리 요원 서윤",
    title: "원리원칙 꼼꼼한 기록팀 선배",
    avatarSrc: "/images/social/senior_agent.jpg",
  },
  taeho: {
    name: "수석 분석관 태호",
    title: "장난기 많은 발명·개항 덕후 선배",
    avatarSrc: "/images/social/senior_taeho.jpg",
  },
  jiwoo: {
    name: "특임 조사관 지우",
    title: "씩씩하고 든든한 현장 돌파 선배",
    avatarSrc: "/images/social/senior_jiwoo.jpg",
  },
  minjae: {
    name: "사적 분석관 민재",
    title: "유머 감각 넘치는 실학·지도 선배",
    avatarSrc: "/images/social/senior_minjae.jpg",
  },
  director: {
    name: "연구원장",
    title: "한국사 이상현상 연구원 총괄 원장",
    avatarSrc: "/images/social/senior_director.jpg",
  },
};

export function getJunseonSpeaker(mood: RpgMood = "agent"): RpgSpeaker {
  return {
    name: "요원 준선",
    role: "한국사 이상현상 연구원 · 현장 요원",
    avatarSrc: "/images/social/junseon.jpg",
    mood,
  };
}

export function getSeniorSpeakerByKey(
  key: SeniorKey,
  mood: RpgMood = "senior",
  roleOverride?: string
): RpgSpeaker {
  const cast = SENIOR_CAST[key] ?? SENIOR_CAST.seoyun;
  return {
    name: cast.name,
    role: roleOverride ?? cast.title,
    avatarSrc: cast.avatarSrc,
    mood,
  };
}

export function getSeniorSpeaker(
  caseFile: SocialCaseFile,
  mood: RpgMood = "senior"
): RpgSpeaker {
  const key = caseFile.seniorLog.leadSeniorKey ?? "seoyun";
  const cast = SENIOR_CAST[key] ?? SENIOR_CAST.seoyun;
  return {
    name: cast.name,
    role: `${caseFile.code} 선발대 무전 교신`,
    avatarSrc: cast.avatarSrc,
    mood,
  };
}

export function getEntitySpeaker(caseFile: SocialCaseFile): RpgSpeaker {
  let avatarSrc = "/images/social/entity_archive.jpg";
  if (caseFile.id === "case-08") {
    avatarSrc = "/images/social/entity_modern_tram.jpg";
  } else if (caseFile.id === "case-09") {
    avatarSrc = "/images/social/entity_colonial_rift.jpg";
  } else if (
    caseFile.id === "case-03" ||
    caseFile.id === "case-05" ||
    caseFile.id === "case-07"
  ) {
    avatarSrc = "/images/social/entity_shadow.jpg";
  }
  return {
    name: caseFile.entityName,
    role: `이상현상 발원지 개체 · 위험도 ${caseFile.anomalyLevel}`,
    avatarSrc,
    mood: "entity",
  };
}

export function getTrappedSpeaker(
  index: 0 | 1,
  personName?: string,
  rescued = false
): RpgSpeaker {
  const fallbackName = index === 0 ? "갇힌 학자 연구원" : "갇힌 학생 탐사원";
  return {
    name: personName ?? fallbackName,
    role: rescued ? "구출 합류 · 안전 확보" : "실종자 · 구조 요청",
    avatarSrc:
      index === 0
        ? "/images/social/trapped_scholar.jpg"
        : "/images/social/trapped_student.jpg",
    mood: rescued ? "victory" : "rescue",
  };
}
