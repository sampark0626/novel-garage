import type { SocialCaseFile } from "@/lib/study/social-types";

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

export function getJunseonSpeaker(mood: RpgMood = "agent"): RpgSpeaker {
  return {
    name: "요원 준선",
    role: "한국사 이상현상 연구원 · 현장 요원",
    avatarSrc: "/images/social/junseon.jpg",
    mood,
  };
}

export function getSeniorSpeaker(
  caseFile: SocialCaseFile,
  mood: RpgMood = "senior"
): RpgSpeaker {
  const shortAuthor = caseFile.seniorLog.author.split("(")[0].trim();
  return {
    name: shortAuthor || "선배 요원",
    role: `${caseFile.code} 선발대 무전 교신`,
    avatarSrc: "/images/social/senior_agent.jpg",
    mood,
  };
}

export function getEntitySpeaker(caseFile: SocialCaseFile): RpgSpeaker {
  const isShadowVariant =
    caseFile.id === "case-03" ||
    caseFile.id === "case-05" ||
    caseFile.id === "case-07";
  return {
    name: caseFile.entityName,
    role: `이상현상 발원지 개체 · 위험도 ${caseFile.anomalyLevel}`,
    avatarSrc: isShadowVariant
      ? "/images/social/entity_shadow.jpg"
      : "/images/social/entity_archive.jpg",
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
