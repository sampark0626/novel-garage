import type { CaseQuestion, ExpeditionPhase } from "@/lib/study/social-types";
import type { SocialStudyProgress } from "@/lib/study/use-social-progress";

function seededHash(text: string, seed: number): number {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffleQuestionOptions(
  question: CaseQuestion,
  runSeed: number
): CaseQuestion {
  if (question.kind === "ox" || question.options.length <= 2) {
    return question;
  }

  const indexed = question.options.map((text, idx) => ({
    text,
    isAnswer: idx === question.correctIndex,
    weight: seededHash(`${question.id}:opt:${idx}`, runSeed),
  }));

  indexed.sort((a, b) => a.weight - b.weight);

  const nextCorrect = indexed.findIndex((item) => item.isAnswer);
  return {
    ...question,
    options: indexed.map((item) => item.text),
    correctIndex: nextCorrect >= 0 ? nextCorrect : question.correctIndex,
  };
}

function pickPhaseQuestions(
  pool: CaseQuestion[],
  phase: ExpeditionPhase,
  count: number,
  progress: SocialStudyProgress,
  runSeed: number
): CaseQuestion[] {
  const phasePool = pool.filter((q) => q.phase === phase);
  const wrongSet = new Set(progress.wrongQuestionIds);
  const seenSet = new Set(progress.seenQuestionIds);
  const masteredSet = new Set(progress.masteredQuestionIds);

  const rankBucket = (q: CaseQuestion): number => {
    if (wrongSet.has(q.id)) return 0; // Priority 1: previously missed
    if (!seenSet.has(q.id)) return 1; // Priority 2: never seen yet
    if (!masteredSet.has(q.id)) return 2; // Priority 3: seen, not yet mastered
    return 3; // Priority 4: mastered (rotate freshly across runs)
  };

  const ordered = [...phasePool].sort((a, b) => {
    const ba = rankBucket(a);
    const bb = rankBucket(b);
    if (ba !== bb) return ba - bb;
    return seededHash(a.id, runSeed) - seededHash(b.id, runSeed);
  });

  return ordered
    .slice(0, count)
    .map((q) => shuffleQuestionOptions(q, runSeed));
}

export interface ExpeditionRunBundle {
  entry: CaseQuestion[];
  entity: CaseQuestion[];
  rescue: CaseQuestion[];
  allSix: CaseQuestion[];
}

export function selectExpeditionQuizzes(
  caseQuestions: CaseQuestion[],
  progress: SocialStudyProgress,
  runSeed: number
): ExpeditionRunBundle {
  const entry = pickPhaseQuestions(
    caseQuestions,
    "entry",
    2,
    progress,
    runSeed
  );
  const entity = pickPhaseQuestions(
    caseQuestions,
    "entity",
    2,
    progress,
    runSeed + 17
  );
  const rescue = pickPhaseQuestions(
    caseQuestions,
    "rescue",
    2,
    progress,
    runSeed + 31
  );

  return {
    entry,
    entity,
    rescue,
    allSix: [...entry, ...entity, ...rescue],
  };
}
