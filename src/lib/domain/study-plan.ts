import {
  addDaysToKey,
  formatShortDate,
  parseDateKey,
} from "@/lib/date";

import {
  countTasks,
  generateTemplateTasks,
  getProgramWeek,
  type StudyPhase,
} from "./planner";
import type { DayRecord, SubjectKey, UserProfile } from "./types";

export interface StudyPhaseDefinition {
  phase: StudyPhase;
  fromWeek: number;
  toWeek: number;
  label: string;
  shortLabel: string;
  description: string;
}

export const STUDY_PHASES: StudyPhaseDefinition[] = [
  {
    phase: 1,
    fromWeek: 1,
    toWeek: 4,
    label: "基础知识学习",
    shortLabel: "基础",
    description: "先把两科的基础框架搭起来，不急着追求刷题量。",
  },
  {
    phase: 2,
    fromWeek: 5,
    toWeek: 8,
    label: "专项训练和真题强化",
    shortLabel: "专项",
    description: "围绕薄弱模块做专项训练，用真题检验，把错题记下来。",
  },
  {
    phase: 3,
    fromWeek: 9,
    toWeek: 12,
    label: "限时模拟和查漏补缺",
    shortLabel: "冲刺",
    description: "用限时模拟训练节奏，优先补反复出错的地方。",
  },
];

export const WEEKDAY_SHORT = ["一", "二", "三", "四", "五", "六", "日"] as const;

export function clampStudyWeek(week: number): number {
  return Math.min(12, Math.max(1, Math.round(week)));
}

export function getStudyPhaseDefinition(week: number): StudyPhaseDefinition {
  const normalized = clampStudyWeek(week);
  return (
    STUDY_PHASES.find(
      (phase) => normalized >= phase.fromWeek && normalized <= phase.toWeek,
    ) ?? STUDY_PHASES[STUDY_PHASES.length - 1]
  );
}

export function getStudyWeekStartDate(
  week: number,
  profile: UserProfile,
): string {
  return addDaysToKey(
    profile.programStartDate,
    (clampStudyWeek(week) - 1) * 7,
  );
}

export function getStudyWeekDateKeys(
  week: number,
  profile: UserProfile,
): string[] {
  const startDate = getStudyWeekStartDate(week, profile);
  return Array.from({ length: 7 }, (_, index) =>
    addDaysToKey(startDate, index),
  );
}

export function getStudyWeekEndDate(
  week: number,
  profile: UserProfile,
): string {
  return addDaysToKey(getStudyWeekStartDate(week, profile), 6);
}

export function formatMonthDayRange(
  startDate: string,
  endDate: string,
): string {
  const start = parseDateKey(startDate);
  const end = parseDateKey(endDate);
  return `${start.getMonth() + 1}/${start.getDate()}–${end.getMonth() + 1}/${end.getDate()}`;
}

export function getStudyWeekRange(week: number, profile: UserProfile): {
  week: number;
  startDate: string;
  endDate: string;
  label: string;
} {
  const normalized = clampStudyWeek(week);
  const startDate = getStudyWeekStartDate(normalized, profile);
  const endDate = addDaysToKey(startDate, 6);
  return {
    week: normalized,
    startDate,
    endDate,
    label: formatMonthDayRange(startDate, endDate),
  };
}

export function getStudyWeekGoals(
  week: number,
  profile: UserProfile,
): string[] {
  const phase = getStudyPhaseDefinition(week).phase;
  const subjectOne = profile.examSubjects.subjectOne;
  const subjectTwo = profile.examSubjects.subjectTwo;

  if (phase === 1) {
    return [
      `科目一 · ${subjectOne}：精读本周章节，标出关键词`,
      `科目二 · ${subjectTwo}：梳理本周知识模块，用自己的话复述`,
      "周日复盘：回看错题与笔记，定下下周要补的两个点",
    ];
  }
  if (phase === 2) {
    return [
      `科目一 · ${subjectOne}：围绕薄弱章节做专项练习，整理错题`,
      `科目二 · ${subjectTwo}：专项训练后回到教材，补全模糊的知识点`,
      "周日复盘：重做本周错题，写下正确思路",
    ];
  }
  return [
    `科目一 · ${subjectOne}：限时小练，训练答题节奏`,
    `科目二 · ${subjectTwo}：限时主观题练习，先列提纲再作答`,
    "周日复盘：查漏补缺，只复习反复出错的内容",
  ];
}

export function getCurrentStudyWeek(
  todayKey: string,
  profile: UserProfile,
): number {
  return getProgramWeek(todayKey, profile);
}

export function getSubjectDisplayName(
  subject: SubjectKey,
  profile: UserProfile,
): { shortLabel: string; fullLabel: string; name: string } {
  if (subject === "subjectOne") {
    return {
      shortLabel: "科目一",
      fullLabel: `科目一 · ${profile.examSubjects.subjectOne}`,
      name: profile.examSubjects.subjectOne,
    };
  }
  return {
    shortLabel: "科目二",
    fullLabel: `科目二 · ${profile.examSubjects.subjectTwo}`,
    name: profile.examSubjects.subjectTwo,
  };
}

/* ----------------------------- Calendar stats ----------------------------- */

export interface StudyTaskStats {
  completed: number;
  pending: number;
  skipped: number;
  active: number;
  total: number;
  percent: number;
}

export interface StudyDateStats extends StudyTaskStats {
  date: string;
  /** Whether this date has a persisted day record yet. */
  persisted: boolean;
}

function toStudyStats(tasks: Parameters<typeof countTasks>[0]): StudyTaskStats {
  const counts = countTasks(tasks, "study");
  return {
    completed: counts.completed,
    pending: counts.pending,
    skipped: counts.skipped,
    active: counts.active,
    total: counts.total,
    percent: counts.percent,
  };
}

/**
 * Uses saved tasks when a day exists; otherwise previews the standard plan without
 * persisting anything. This keeps the 12-week calendar populated with real plan
 * data instead of invented completion numbers.
 */
export function getStudyDateStats(
  dateKey: string,
  profile: UserProfile,
  daysByDate: ReadonlyMap<string, DayRecord>,
): StudyDateStats {
  const record = daysByDate.get(dateKey);
  if (record) {
    return { date: dateKey, persisted: true, ...toStudyStats(record.tasks) };
  }

  const preview = generateTemplateTasks(dateKey, "standard", profile);
  return { date: dateKey, persisted: false, ...toStudyStats(preview) };
}

export function getStudyWeekStats(
  week: number,
  profile: UserProfile,
  daysByDate: ReadonlyMap<string, DayRecord>,
): {
  week: number;
  dayStats: StudyDateStats[];
  totals: StudyTaskStats;
} {
  const normalized = clampStudyWeek(week);
  const dayStats = getStudyWeekDateKeys(normalized, profile).map((dateKey) =>
    getStudyDateStats(dateKey, profile, daysByDate),
  );

  const totals = dayStats.reduce<StudyTaskStats>(
    (accumulator, day) => ({
      completed: accumulator.completed + day.completed,
      pending: accumulator.pending + day.pending,
      skipped: accumulator.skipped + day.skipped,
      active: accumulator.active + day.active,
      total: accumulator.total + day.total,
      percent: 0,
    }),
    { completed: 0, pending: 0, skipped: 0, active: 0, total: 0, percent: 0 },
  );

  totals.percent =
    totals.active === 0
      ? 0
      : Math.round((totals.completed / totals.active) * 100);

  return { week: normalized, dayStats, totals };
}

export function getChapterProgress(
  chapters: Array<{ subject: SubjectKey; completed: boolean }>,
  subject: SubjectKey,
): { total: number; completed: number; percent: number } {
  const relevant = chapters.filter((chapter) => chapter.subject === subject);
  const completed = relevant.filter((chapter) => chapter.completed).length;
  return {
    total: relevant.length,
    completed,
    percent:
      relevant.length === 0
        ? 0
        : Math.round((completed / relevant.length) * 100),
  };
}

export function getDayLabel(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return "今天";
  return formatShortDate(dateKey);
}
