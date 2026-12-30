import {
  getDateKey,
  getWeekdayIndex,
  newId,
  nowIso,
  toAnchoredMinutes,
  toAnchoredNowMinutes,
} from "@/lib/date";

import {
  getProgramWeek,
  getStudyPhase,
  type StudyPhase,
} from "./program";
import type {
  Category,
  DayMode,
  DayRecord,
  FixedBlock,
  Task,
  TaskStatus,
  UserProfile,
  WorkoutPlan,
} from "./types";
import {
  buildWorkoutTaskFields,
  getDefaultWorkoutPlan,
} from "./workout-plan";

export { getFitnessPhase, type FitnessPhase } from "./program";
export { getProgramWeek, getStudyPhase, type StudyPhase };

function makeTemplateTask(input: {
  dateKey: string;
  templateKey: string;
  category: Category;
  title: string;
  startTime: string;
  endTime: string;
  notes: string;
  timestamp: string;
}): Task {
  return {
    id: newId("task"),
    title: input.title,
    category: input.category,
    date: input.dateKey,
    startTime: input.startTime,
    endTime: input.endTime,
    notes: input.notes,
    status: "pending",
    source: "template",
    templateKey: input.templateKey,
    completedAt: null,
    createdAt: input.timestamp,
    updatedAt: input.timestamp,
  };
}

function buildStudyTasks(
  dateKey: string,
  mode: DayMode,
  profile: UserProfile,
  timestamp: string,
): Task[] {
  if (mode === "rest") return [];

  const subjectOne = profile.examSubjects.subjectOne;
  const subjectTwo = profile.examSubjects.subjectTwo;

  if (mode === "light") {
    return [
      makeTemplateTask({
        dateKey,
        templateKey: "study_light_recall",
        category: "study",
        title: "回看一个知识卡片",
        startTime: "10:00",
        endTime: "10:30",
        notes: "只复习 1 个学过的点：先合上书回忆，再对照笔记补漏。",
        timestamp,
      }),
    ];
  }

  const weekday = getWeekdayIndex(dateKey);
  if (weekday === 0) {
    return [
      makeTemplateTask({
        dateKey,
        templateKey: "study_sunday_review",
        category: "study",
        title: "本周复盘 · 错题与薄弱点",
        startTime: "10:00",
        endTime: "10:50",
        notes: "回看本周的错题和笔记，挑出 2 个下周要补的点。周日不赶新进度。",
        timestamp,
      }),
    ];
  }

  const week = getProgramWeek(dateKey, profile);
  const phase = getStudyPhase(week);

  const subjectOneNotes: Record<StudyPhase, string> = {
    1: `精读 1 个《${subjectOne}》模块，标出 3 个关键词。`,
    2: `《${subjectOne}》专项练习 10–15 题，把错题原因写下来。`,
    3: `《${subjectOne}》限时小练并订正，重点看反复出错的题型。`,
  };
  const subjectTwoNotes: Record<StudyPhase, string> = {
    1: `梳理 1 个《${subjectTwo}》知识模块，用自己的话复述要点。`,
    2: `《${subjectTwo}》专项训练：先回忆，再对照答案补全。`,
    3: `《${subjectTwo}》限时主观题 1 道，先列提纲再作答。`,
  };

  return [
    makeTemplateTask({
      dateKey,
      templateKey: "study_subject_one",
      category: "study",
      title: `科目一 · ${subjectOne}`,
      startTime: "10:00",
      endTime: "10:50",
      notes: subjectOneNotes[phase],
      timestamp,
    }),
    makeTemplateTask({
      dateKey,
      templateKey: "study_subject_two",
      category: "study",
      title: `科目二 · ${subjectTwo}`,
      startTime: "11:10",
      endTime: "12:00",
      notes: subjectTwoNotes[phase],
      timestamp,
    }),
  ];
}

function buildCareerTasks(
  dateKey: string,
  mode: DayMode,
  timestamp: string,
): Task[] {
  if (mode === "rest") return [];

  if (mode === "light") {
    return [
      makeTemplateTask({
        dateKey,
        templateKey: "career_light_save",
        category: "career",
        title: "收藏一个真正想去的岗位",
        startTime: "13:30",
        endTime: "13:55",
        notes: "只找一个。不追求数量，先让求职保持在视线里。",
        timestamp,
      }),
    ];
  }

  return [
    makeTemplateTask({
      dateKey,
      templateKey: "career_screen",
      category: "career",
      title: "岗位筛选与机会收集",
      startTime: "13:00",
      endTime: "14:00",
      notes: "看 3–5 个匹配岗位，优先国企、央企和西南地区机会。",
      timestamp,
    }),
    makeTemplateTask({
      dateKey,
      templateKey: "career_apply",
      category: "career",
      title: "简历微调与投递",
      startTime: "14:00",
      endTime: "15:00",
      notes: "针对一个岗位微调简历，完成 1 次投递或进度跟进。",
      timestamp,
    }),
  ];
}

function buildFitnessTasks(
  dateKey: string,
  mode: DayMode,
  profile: UserProfile,
  timestamp: string,
  fitnessPlanOverride?: WorkoutPlan | null,
): Task[] {
  if (mode === "rest") return [];

  if (mode === "light") {
    return [
      makeTemplateTask({
        dateKey,
        templateKey: "fitness_light_walk",
        category: "fitness",
        title: "轻松散步或拉伸",
        startTime: "15:30",
        endTime: "15:50",
        notes: "15 分钟就够。不为打卡，只是让身体动一动。",
        timestamp,
      }),
    ];
  }

  const plan =
    fitnessPlanOverride ?? getDefaultWorkoutPlan(dateKey, profile);
  const fields = buildWorkoutTaskFields(plan);
  if (!fields) return [];

  return [
    makeTemplateTask({
      dateKey,
      templateKey: fields.templateKey,
      category: "fitness",
      title: fields.title,
      startTime: fields.startTime,
      endTime: fields.endTime,
      notes: fields.notes,
      timestamp,
    }),
  ];
}

export function generateTemplateTasks(
  dateKey: string,
  mode: DayMode,
  profile: UserProfile,
  fitnessPlanOverride?: WorkoutPlan | null,
): Task[] {
  if (mode === "rest") return [];

  const timestamp = nowIso();
  return [
    ...buildStudyTasks(dateKey, mode, profile, timestamp),
    ...buildCareerTasks(dateKey, mode, timestamp),
    ...buildFitnessTasks(
      dateKey,
      mode,
      profile,
      timestamp,
      fitnessPlanOverride,
    ),
  ];
}

export function createDayRecord(
  dateKey: string,
  profile: UserProfile,
  mode: DayMode = "standard",
  fitnessPlanOverride?: WorkoutPlan | null,
): DayRecord {
  const timestamp = nowIso();
  return {
    date: dateKey,
    mode,
    tasks: generateTemplateTasks(dateKey, mode, profile, fitnessPlanOverride),
    reflection: "",
    reflectionUpdatedAt: null,
    generatedAt: timestamp,
    updatedAt: timestamp,
  };
}

/**
 * Regenerates template tasks for the new rhythm. Custom and rescheduled
 * tasks are always preserved — only automatic plan items are replaced.
 */
export function applyDayMode(
  day: DayRecord,
  mode: DayMode,
  profile: UserProfile,
  fitnessPlanOverride?: WorkoutPlan | null,
): DayRecord {
  if (day.mode === mode) return day;

  const kept = day.tasks.filter((task) => task.source !== "template");
  const generated = generateTemplateTasks(
    day.date,
    mode,
    profile,
    fitnessPlanOverride,
  );

  return {
    ...day,
    mode,
    tasks: [...generated, ...kept],
    updatedAt: nowIso(),
  };
}

export function rescheduleTaskToDate(task: Task, dateKey: string): Task {
  const timestamp = nowIso();
  return {
    ...task,
    id: newId("task"),
    date: dateKey,
    status: "pending",
    source: "rescheduled",
    movedFromDate: task.date,
    completedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createCustomTask(dateKey: string, draft: {
  title: string;
  category: Category;
  startTime: string;
  endTime: string;
  notes: string;
}): Task {
  const timestamp = nowIso();
  return {
    id: newId("task"),
    title: draft.title.trim(),
    category: draft.category,
    date: dateKey,
    startTime: draft.startTime,
    endTime: draft.endTime,
    notes: draft.notes.trim(),
    status: "pending",
    source: "custom",
    completedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/* ----------------------------- Progress ----------------------------- */

export interface TaskCounts {
  total: number;
  completed: number;
  pending: number;
  skipped: number;
  /** Completed + pending. Skipped items are deliberately left out of the denominator. */
  active: number;
  /** 0–100. Zero when there is nothing active to complete. */
  percent: number;
}

export function countTasks(tasks: Task[], category?: Category): TaskCounts {
  const relevant = category
    ? tasks.filter((task) => task.category === category)
    : tasks;

  const completed = relevant.filter((task) => task.status === "completed").length;
  const pending = relevant.filter((task) => task.status === "pending").length;
  const skipped = relevant.filter((task) => task.status === "skipped").length;
  const active = completed + pending;

  return {
    total: relevant.length,
    completed,
    pending,
    skipped,
    active,
    percent: active === 0 ? 0 : Math.round((completed / active) * 100),
  };
}

export type CategoryProgressState =
  | "rest"
  | "empty"
  | "not-started"
  | "in-progress"
  | "done"
  | "let-go";

export interface CategoryProgress extends TaskCounts {
  state: CategoryProgressState;
}

export function getCategoryProgress(
  tasks: Task[],
  category: Category,
  mode: DayMode,
): CategoryProgress {
  const counts = countTasks(tasks, category);

  let state: CategoryProgressState;
  if (counts.total === 0) {
    state = mode === "rest" ? "rest" : "empty";
  } else if (counts.active === 0) {
    state = "let-go";
  } else if (counts.completed === counts.active) {
    state = "done";
  } else if (counts.completed > 0) {
    state = "in-progress";
  } else {
    state = "not-started";
  }

  return { ...counts, state };
}

export type FitnessDayKind = "training" | "recovery" | null;

/**
 * Distinguishes a strength day from a recovery day so the home card can show
 * fitness status at a glance. Recovery is real training, not a missed workout.
 */
export function getFitnessDayKind(tasks: Task[]): FitnessDayKind {
  const fitnessTasks = tasks.filter((task) => task.category === "fitness");
  if (fitnessTasks.length === 0) return null;

  const isRecoveryKey = (key: string | undefined) =>
    key === "fitness_light_walk" ||
    Boolean(key && key.includes("recovery"));
  const hasRecovery = fitnessTasks.some((task) =>
    isRecoveryKey(task.templateKey),
  );
  const hasStrength = fitnessTasks.some(
    (task) =>
      task.templateKey?.startsWith("fitness_") &&
      !isRecoveryKey(task.templateKey),
  );

  if (hasStrength) return "training";
  if (hasRecovery) return "recovery";
  return null;
}

export function getDayEncouragement(counts: TaskCounts, mode: DayMode): string {
  if (mode === "rest") {
    if (counts.active === 0) {
      return "今天是休息日，好好生活就是今天的正事。";
    }
    if (counts.completed === counts.active) {
      return "休息日里的小事也做完了，剩下的时间好好休息。";
    }
    return "今天是休息日，这件小事做不做都可以。";
  }
  if (counts.active === 0) {
    return "今天没有待完成的任务，留白也很好。";
  }
  if (counts.completed === 0) {
    return "不用一次做完，先挑最轻的一件开始。";
  }
  if (counts.completed < counts.active) {
    return `已经完成 ${counts.completed} 项，按自己的节奏继续。`;
  }
  return "今天的安排都完成了，剩下的时间好好享受。";
}

/* ----------------------------- Schedule ----------------------------- */

export type ScheduleItemKind = FixedBlock["kind"] | "task";

export interface ScheduleItem {
  id: string;
  kind: ScheduleItemKind;
  title: string;
  detail: string;
  startTime: string;
  endTime: string;
  category?: Category;
  status?: TaskStatus;
  isNow: boolean;
  order: number;
}

function isWithinRange(
  nowMinutes: number,
  startMinutes: number,
  endMinutes: number,
): boolean {
  const adjustedEnd =
    endMinutes <= startMinutes ? endMinutes + 24 * 60 : endMinutes;
  const adjustedNow =
    nowMinutes < startMinutes ? nowMinutes + 24 * 60 : nowMinutes;
  return adjustedNow >= startMinutes && adjustedNow < adjustedEnd;
}

export function buildSchedule(
  day: DayRecord,
  profile: UserProfile,
  now: Date = new Date(),
): ScheduleItem[] {
  const nowMinutes = toAnchoredNowMinutes(now);

  const taskItems: ScheduleItem[] = day.tasks
    .filter((task) => task.status !== "skipped")
    .map((task) => ({
      id: task.id,
      kind: "task" as const,
      title: task.title,
      detail: task.notes,
      startTime: task.startTime,
      endTime: task.endTime,
      category: task.category,
      status: task.status,
      isNow: isWithinRange(
        nowMinutes,
        toAnchoredMinutes(task.startTime),
        toAnchoredMinutes(task.endTime),
      ),
      order: toAnchoredMinutes(task.startTime),
    }));

  const fixedItems: ScheduleItem[] = profile.fixedBlocks.map((block) => ({
    id: block.id,
    kind: block.kind,
    title: block.title,
    detail: block.detail,
    startTime: block.startTime,
    endTime: block.endTime,
    isNow: isWithinRange(
      nowMinutes,
      toAnchoredMinutes(block.startTime),
      toAnchoredMinutes(block.endTime),
    ),
    order: toAnchoredMinutes(block.startTime),
  }));

  return [...fixedItems, ...taskItems].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.kind === "task" ? -1 : 1;
  });
}

export function getCurrentOrNextItem(
  items: ScheduleItem[],
): { item: ScheduleItem; isNow: boolean } | null {
  const current = items.find((item) => item.isNow);
  if (current) return { item: current, isNow: true };
  return null;
}

export function sortTasks(tasks: Task[]): Task[] {
  const statusWeight: Record<TaskStatus, number> = {
    pending: 0,
    completed: 1,
    skipped: 2,
  };
  return [...tasks].sort((a, b) => {
    const timeDiff = toAnchoredMinutes(a.startTime) - toAnchoredMinutes(b.startTime);
    if (timeDiff !== 0) return timeDiff;
    return statusWeight[a.status] - statusWeight[b.status];
  });
}

export function getTodayKeyForTimestamp(timestamp: string): string {
  return getDateKey(new Date(timestamp));
}

export function replaceTask(
  tasks: Task[],
  taskId: string,
  updater: (task: Task) => Task,
): Task[] {
  return tasks.map((task) => (task.id === taskId ? updater(task) : task));
}

export function withTaskStatus(task: Task, status: TaskStatus): Task {
  const timestamp = nowIso();
  return {
    ...task,
    status,
    completedAt: status === "completed" ? timestamp : null,
    updatedAt: timestamp,
  };
}
