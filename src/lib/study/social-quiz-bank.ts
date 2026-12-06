import { QUIZ_BANK_PART_A } from "@/lib/study/social-quiz-bank-a";
import { QUIZ_BANK_PART_B } from "@/lib/study/social-quiz-bank-b";
import { QUIZ_BANK_PART_C } from "@/lib/study/social-quiz-bank-c";
import type { CaseQuestion } from "@/lib/study/social-types";

export const SOCIAL_QUIZ_BANK: CaseQuestion[] = [
  ...QUIZ_BANK_PART_A,
  ...QUIZ_BANK_PART_B,
  ...QUIZ_BANK_PART_C,
];

export function getQuestionsForCase(caseId: string): CaseQuestion[] {
  return SOCIAL_QUIZ_BANK.filter((q) => q.caseId === caseId);
}
