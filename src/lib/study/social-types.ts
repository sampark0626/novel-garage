export type ExpeditionPhase = "entry" | "entity" | "rescue";

export interface GuidelineRule {
  ruleNo: string;
  title: string;
  body: string;
  keywords: string[];
  glossary?: { term: string; meaning: string }[];
}

export interface ConceptItem {
  id: string;
  caseId: string;
  stage: ExpeditionPhase;
  name: string;
  pageRef: string;
  roleLabel: string;
  lore: string;
  examCore: string;
}

export type DrillSpec =
  | {
      type: "match";
      title: string;
      instruction: string;
      pairs: Array<{ id: string; left: string; right: string }>;
    }
  | {
      type: "sort";
      title: string;
      instruction: string;
      bins: [
        { id: string; label: string; hint: string },
        { id: string; label: string; hint: string },
      ];
      items: Array<{ id: string; text: string; correctBin: string; note: string }>;
    }
  | {
      type: "order";
      title: string;
      instruction: string;
      steps: Array<{ id: string; text: string; hint: string }>;
    }
  | {
      type: "redline";
      title: string;
      instruction: string;
      clauses: Array<{
        id: string;
        code: string;
        text: string;
        isAnomaly: boolean;
        reason: string;
      }>;
    };

export interface CaseQuestion {
  id: string;
  caseId: string;
  caseCode: string;
  phase: ExpeditionPhase;
  conceptTitle: string;
  kind: "choice" | "ox";
  sceneLead?: string;
  trappedPerson?: string;
  prompt: string;
  sourceQuote?: string;
  options: string[];
  correctIndex: number;
  teachingPoint: string;
  explanation: string;
}

export interface ArchiveCard {
  id: string;
  caseId: string;
  pageRef: string;
  title: string;
  summary: string;
  mustKnow: string;
}

export type SeniorKey = "seoyun" | "taeho" | "jiwoo" | "minjae" | "director";

export interface MarginBanterNote {
  writerKey: SeniorKey;
  writerName: string;
  inkColor: "navy" | "crimson" | "emerald" | "amber";
  note: string;
  replyKey?: SeniorKey;
  replyName?: string;
  replyText?: string;
}

export interface CrisisResponseEntry {
  threat: string;
  countermeasure: string;
}

export interface SeniorFieldLog {
  logCode: string;
  leadSeniorKey: SeniorKey;
  author: string;
  recordedPeriod: string;
  entryProtocol: string;
  exitProtocol: string;
  exitTrapOption: string;
  summaryNarrative: string;
  crisisResponses: CrisisResponseEntry[];
  marginNotes: MarginBanterNote[];
}

export interface PlayerExpeditionLogEntry {
  phase: ExpeditionPhase;
  conceptTitle: string;
  teachingPoint: string;
  isCorrect: boolean;
}

export interface PlayerExpeditionLog {
  id: string;
  caseId: string;
  caseCode: string;
  siteName: string;
  caseTitle: string;
  runNumber: number;
  dateLabel: string;
  score: number;
  total: number;
  rescuedCount: number;
  sealed: boolean;
  entryProtocol: string;
  exitProtocol: string;
  entries: PlayerExpeditionLogEntry[];
}

export interface SocialCaseFile {
  id: string;
  code: string;
  title: string;
  siteName: string;
  pageRange: string;
  anomalyLevel: "주의" | "경계" | "심각" | "위급";
  entityName: string;
  briefing: string;
  entryBrief: string;
  entityBrief: string;
  rescueBrief: string;
  fixedItems: [ConceptItem, ConceptItem, ConceptItem];
  sealName: string;
  seniorLog: SeniorFieldLog;
  guidelines: GuidelineRule[];
  drill: DrillSpec;
  questions: CaseQuestion[];
  archiveCards: ArchiveCard[];
}

export interface TimelineEvent {
  id: string;
  year: number;
  yearLabel: string;
  title: string;
  detail: string;
  caseId: string;
}
