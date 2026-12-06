"use client";

import { useCallback, useEffect, useState } from "react";
import type { PlayerExpeditionLog } from "./social-types";

export interface CaseStepProgress {
  guidelinesRead: boolean;
  fieldCleared: boolean;
  drillCleared: boolean;
  bestSealScore: number;
}

export interface MockExamRecord {
  date: string;
  score: number;
  total: number;
}

export interface SocialStudyProgress {
  sealedCases: string[];
  caseSteps: Record<string, CaseStepProgress>;
  xp: number;
  wrongQuestionIds: string[];
  timelineBestScore: number;
  mockExamHistory: MockExamRecord[];
  checkedArchiveCards: string[];
  collectedItemIds: string[];
  seenQuestionIds: string[];
  masteredQuestionIds: string[];
  caseRunCounts: Record<string, number>;
  rescuedPeopleTotal: number;
  expeditionLogs: PlayerExpeditionLog[];
}

export const DEFAULT_SOCIAL_PROGRESS: SocialStudyProgress = {
  sealedCases: [],
  caseSteps: {},
  xp: 0,
  wrongQuestionIds: [],
  timelineBestScore: 0,
  mockExamHistory: [],
  checkedArchiveCards: [],
  collectedItemIds: [],
  seenQuestionIds: [],
  masteredQuestionIds: [],
  caseRunCounts: {},
  rescuedPeopleTotal: 0,
  expeditionLogs: [],
};

const STORAGE_KEY = "junovel_study_social_g5_2";
const SUBJECT_KEY = "social-g5-2";

export interface AgentRankInfo {
  title: string;
  minXp: number;
  nextTitle: string | null;
  nextMinXp: number | null;
}

const RANK_TABLE: Array<{ title: string; minXp: number }> = [
  { title: "견습 탐사원", minXp: 0 },
  { title: "현장 수습 요원", minXp: 120 },
  { title: "사적 분석관", minXp: 280 },
  { title: "특임 조사관", minXp: 480 },
  { title: "수석 격리 요원", minXp: 700 },
  { title: "분소 부국장", minXp: 950 },
  { title: "한국사 이상현상 연구원장", minXp: 1200 },
];

export function getAgentRank(xp: number): AgentRankInfo {
  let current = RANK_TABLE[0];
  let next: { title: string; minXp: number } | null = RANK_TABLE[1] ?? null;

  for (let i = 0; i < RANK_TABLE.length; i++) {
    if (xp >= RANK_TABLE[i].minXp) {
      current = RANK_TABLE[i];
      next = RANK_TABLE[i + 1] ?? null;
    }
  }

  return {
    title: current.title,
    minXp: current.minXp,
    nextTitle: next ? next.title : null,
    nextMinXp: next ? next.minXp : null,
  };
}

function normalizeStringArray(val: unknown): string[] {
  return Array.isArray(val)
    ? Array.from(
        new Set(val.filter((v): v is string => typeof v === "string"))
      )
    : [];
}

function normalizeRunCounts(val: unknown): Record<string, number> {
  if (!val || typeof val !== "object") return {};
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(val)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      result[k] = Math.floor(v);
    }
  }
  return result;
}

function normalizeProgress(raw: unknown): SocialStudyProgress {
  if (!raw || typeof raw !== "object") return DEFAULT_SOCIAL_PROGRESS;
  const obj = raw as Partial<SocialStudyProgress>;
  return {
    sealedCases: normalizeStringArray(obj.sealedCases),
    caseSteps:
      obj.caseSteps && typeof obj.caseSteps === "object" ? obj.caseSteps : {},
    xp: typeof obj.xp === "number" && Number.isFinite(obj.xp) ? obj.xp : 0,
    wrongQuestionIds: normalizeStringArray(obj.wrongQuestionIds),
    timelineBestScore:
      typeof obj.timelineBestScore === "number" ? obj.timelineBestScore : 0,
    mockExamHistory: Array.isArray(obj.mockExamHistory)
      ? obj.mockExamHistory.slice(0, 20)
      : [],
    checkedArchiveCards: normalizeStringArray(obj.checkedArchiveCards),
    collectedItemIds: normalizeStringArray(obj.collectedItemIds),
    seenQuestionIds: normalizeStringArray(obj.seenQuestionIds),
    masteredQuestionIds: normalizeStringArray(obj.masteredQuestionIds),
    caseRunCounts: normalizeRunCounts(obj.caseRunCounts),
    rescuedPeopleTotal:
      typeof obj.rescuedPeopleTotal === "number" &&
      Number.isFinite(obj.rescuedPeopleTotal)
        ? Math.max(0, Math.floor(obj.rescuedPeopleTotal))
        : 0,
    expeditionLogs: Array.isArray(obj.expeditionLogs)
      ? obj.expeditionLogs
          .filter(
            (l): l is PlayerExpeditionLog =>
              Boolean(l) &&
              typeof l === "object" &&
              typeof (l as PlayerExpeditionLog).id === "string" &&
              typeof (l as PlayerExpeditionLog).caseId === "string"
          )
          .slice(0, 25)
      : [],
  };
}

function mergeProgress(
  local: SocialStudyProgress,
  remote: SocialStudyProgress
): SocialStudyProgress {
  const sealedSet = new Set([...local.sealedCases, ...remote.sealedCases]);
  const wrongSet = new Set([
    ...local.wrongQuestionIds,
    ...remote.wrongQuestionIds,
  ]);
  const archiveSet = new Set([
    ...local.checkedArchiveCards,
    ...remote.checkedArchiveCards,
  ]);
  const mergedCaseSteps: Record<string, CaseStepProgress> = {
    ...remote.caseSteps,
  };

  for (const [id, step] of Object.entries(local.caseSteps)) {
    const r = mergedCaseSteps[id];
    if (!r) {
      mergedCaseSteps[id] = step;
    } else {
      mergedCaseSteps[id] = {
        guidelinesRead: r.guidelinesRead || step.guidelinesRead,
        fieldCleared: r.fieldCleared || step.fieldCleared,
        drillCleared: r.drillCleared || step.drillCleared,
        bestSealScore: Math.max(r.bestSealScore, step.bestSealScore),
      };
    }
  }

  const mergedRunCounts: Record<string, number> = { ...remote.caseRunCounts };
  for (const [id, count] of Object.entries(local.caseRunCounts)) {
    mergedRunCounts[id] = Math.max(mergedRunCounts[id] ?? 0, count);
  }

  return {
    sealedCases: Array.from(sealedSet),
    caseSteps: mergedCaseSteps,
    xp: Math.max(local.xp, remote.xp),
    wrongQuestionIds: Array.from(wrongSet),
    timelineBestScore: Math.max(
      local.timelineBestScore,
      remote.timelineBestScore
    ),
    mockExamHistory:
      local.mockExamHistory.length >= remote.mockExamHistory.length
        ? local.mockExamHistory
        : remote.mockExamHistory,
    checkedArchiveCards: Array.from(archiveSet),
    collectedItemIds: Array.from(
      new Set([...local.collectedItemIds, ...remote.collectedItemIds])
    ),
    seenQuestionIds: Array.from(
      new Set([...local.seenQuestionIds, ...remote.seenQuestionIds])
    ),
    masteredQuestionIds: Array.from(
      new Set([...local.masteredQuestionIds, ...remote.masteredQuestionIds])
    ),
    caseRunCounts: mergedRunCounts,
    rescuedPeopleTotal: Math.max(
      local.rescuedPeopleTotal,
      remote.rescuedPeopleTotal
    ),
    expeditionLogs: (() => {
      const seenIds = new Set<string>();
      const merged: PlayerExpeditionLog[] = [];
      for (const item of [...local.expeditionLogs, ...remote.expeditionLogs]) {
        if (!seenIds.has(item.id)) {
          seenIds.add(item.id);
          merged.push(item);
        }
      }
      return merged.slice(0, 25);
    })(),
  };
}

export function useSocialProgress() {
  const [progress, setProgress] = useState<SocialStudyProgress>(
    DEFAULT_SOCIAL_PROGRESS
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      let localData = DEFAULT_SOCIAL_PROGRESS;
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored) {
          localData = normalizeProgress(JSON.parse(stored));
        }
      } catch {
        localData = DEFAULT_SOCIAL_PROGRESS;
      }

      if (active) {
        setProgress(localData);
      }

      try {
        const res = await fetch(
          `/api/study/progress?subject=${encodeURIComponent(SUBJECT_KEY)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            localOnly?: boolean;
            progress?: unknown;
          };
          if (!data.localOnly && data.progress && active) {
            const remoteData = normalizeProgress(data.progress);
            const merged = mergeProgress(localData, remoteData);
            setProgress(merged);
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {
              // ignore storage quota errors
            }
          }
        }
      } catch {
        // Offline or local-dev mode keeps localStorage state
      } finally {
        if (active) setLoaded(true);
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const updateProgress = useCallback(
    (updater: (prev: SocialStudyProgress) => SocialStudyProgress) => {
      setProgress((prev) => {
        const next = normalizeProgress(updater(prev));
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        void fetch("/api/study/progress", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject: SUBJECT_KEY, progress: next }),
        }).catch(() => {
          // ignore offline sync errors
        });
        return next;
      });
    },
    []
  );

  const resetProgress = useCallback(() => {
    updateProgress(() => DEFAULT_SOCIAL_PROGRESS);
  }, [updateProgress]);

  return {
    progress,
    loaded,
    rank: getAgentRank(progress.xp),
    updateProgress,
    resetProgress,
  };
}
