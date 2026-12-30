import { differenceInCalendarDays } from "date-fns";

import { parseDateKey } from "@/lib/date";

import type { UserProfile } from "./types";

export type StudyPhase = 1 | 2 | 3;
export type FitnessPhase = 1 | 2 | 3;

export function getProgramWeek(dateKey: string, profile: UserProfile): number {
  const diff = differenceInCalendarDays(
    parseDateKey(dateKey),
    parseDateKey(profile.programStartDate),
  );
  const week = Math.floor(Math.max(0, diff) / 7) + 1;
  return Math.min(12, Math.max(1, week));
}

/** Exam plan: weeks 1–4 foundations, 5–8 practice, 9–12 mock exams. */
export function getStudyPhase(week: number): StudyPhase {
  if (week <= 4) return 1;
  if (week <= 8) return 2;
  return 3;
}

/** Fitness plan: weeks 1–2 full-body basics, 3–6 split, 7–12 progression. */
export function getFitnessPhase(week: number): FitnessPhase {
  if (week <= 2) return 1;
  if (week <= 6) return 2;
  return 3;
}
