import {
  addDaysToKey,
  getWeekdayIndex,
  newId,
  nowIso,
} from "@/lib/date";

import {
  getExerciseById,
  type ExerciseDefinition,
} from "./exercise-library";
import {
  getFitnessPhase,
  getProgramWeek,
  type FitnessPhase,
} from "./program";
import type {
  DayRecord,
  PlanExercise,
  Task,
  UserProfile,
  WorkoutDayType,
  WorkoutExerciseLog,
  WorkoutFocus,
  WorkoutLog,
  WorkoutPlan,
  WorkoutSetLog,
} from "./types";

export interface FitnessPhaseDefinition {
  phase: FitnessPhase;
  fromWeek: number;
  toWeek: number;
  label: string;
  shortLabel: string;
  description: string;
  trainingDays: number[];
}

export const FITNESS_PHASES: FitnessPhaseDefinition[] = [
  {
    phase: 1,
    fromWeek: 1,
    toWeek: 2,
    label: "全身基础力量",
    shortLabel: "基础",
    description:
      "每周三次全身基础力量训练，学习动作。重量轻一点，先把姿势做稳。",
    trainingDays: [1, 3, 5],
  },
  {
    phase: 2,
    fromWeek: 3,
    toWeek: 6,
    label: "上下肢分化",
    shortLabel: "分化",
    description:
      "每周四次，上肢和下肢分化训练，逐渐建立稳定的训练节奏。",
    trainingDays: [1, 2, 4, 5],
  },
  {
    phase: 3,
    fromWeek: 7,
    toWeek: 12,
    label: "稳步进阶",
    shortLabel: "进阶",
    description:
      "继续每周四次力量训练，在动作标准的前提下，逐渐增加训练量或重量。",
    trainingDays: [1, 2, 4, 5],
  },
];

export const WORKOUT_DAY_TYPE_LABEL: Record<WorkoutDayType, string> = {
  training: "力量训练日",
  recovery: "恢复日",
  rest: "休息日",
};

export const WORKOUT_DAY_TYPE_SHORT: Record<WorkoutDayType, string> = {
  training: "力量",
  recovery: "恢复",
  rest: "休息",
};

export const WORKOUT_FOCUS_LABEL: Record<WorkoutFocus, string> = {
  fullBody: "全身",
  upper: "上肢",
  lower: "下肢",
};

export const DEFAULT_RECOVERY_ITEMS = [
  "轻松步行 10–15 分钟",
  "肩颈拉伸",
  "髋部拉伸",
];

const FULL_BODY_EXERCISES = [
  "bodyweight_squat",
  "floor_press",
  "one_arm_row",
  "glute_bridge",
  "bird_dog",
  "plank",
];

const UPPER_EXERCISES = [
  "floor_press",
  "one_arm_row",
  "shoulder_press",
  "bicep_curl",
  "overhead_triceps",
];

const LOWER_EXERCISES = [
  "goblet_squat",
  "dumbbell_rdl",
  "reverse_lunge",
  "glute_bridge",
  "dead_bug",
];

export const WEEKDAY_SHORT = ["一", "二", "三", "四", "五", "六", "日"] as const;

export function clampFitnessWeek(week: number): number {
  return Math.min(12, Math.max(1, Math.round(week)));
}

export function getFitnessPhaseDefinition(week: number): FitnessPhaseDefinition {
  const phase = getFitnessPhase(clampFitnessWeek(week));
  return FITNESS_PHASES.find((entry) => entry.phase === phase) ?? FITNESS_PHASES[0];
}

export function getFitnessWeekStartDate(
  week: number,
  profile: UserProfile,
): string {
  return addDaysToKey(
    profile.programStartDate,
    (clampFitnessWeek(week) - 1) * 7,
  );
}

export function getFitnessWeekDateKeys(
  week: number,
  profile: UserProfile,
): string[] {
  const start = getFitnessWeekStartDate(week, profile);
  return Array.from({ length: 7 }, (_, index) => addDaysToKey(start, index));
}

export function getFitnessWeekRange(week: number, profile: UserProfile): {
  week: number;
  startDate: string;
  endDate: string;
  label: string;
} {
  const normalized = clampFitnessWeek(week);
  const startDate = getFitnessWeekStartDate(normalized, profile);
  const endDate = addDaysToKey(startDate, 6);
  return { week: normalized, startDate, endDate, label: formatShortRange(startDate, endDate) };
}

function formatShortRange(startDate: string, endDate: string): string {
  const start = startDate.split("-").map(Number);
  const end = endDate.split("-").map(Number);
  return `${start[1]}/${start[2]}–${end[1]}/${end[2]}`;
}

export function getCurrentFitnessWeek(
  todayKey: string,
  profile: UserProfile,
): number {
  return getProgramWeek(todayKey, profile);
}

export function getDefaultFocusTitle(
  focus: WorkoutFocus,
  phase: FitnessPhase,
): string {
  if (focus === "fullBody") {
    if (phase === 1) return "全身基础力量 · 动作学习";
    if (phase === 2) return "全身基础力量 · 稳步练习";
    return "全身基础力量 · 稳步进阶";
  }
  if (focus === "upper") {
    return phase === 3 ? "上肢力量 · 稳步进阶" : "上肢力量 · 推拉基础";
  }
  return phase === 3 ? "下肢力量 · 稳步进阶" : "下肢力量 · 稳定与髋膝";
}

export function createPlanExercise(
  exerciseId: string,
  phase: FitnessPhase,
): PlanExercise | null {
  const definition = getExerciseById(exerciseId);
  if (!definition) return null;
  return {
    exerciseId: definition.id,
    targetSets: definition.defaultSetsByPhase[phase],
    targetReps: definition.defaultRepsByPhase[phase],
  };
}

function buildExercises(ids: string[], phase: FitnessPhase): PlanExercise[] {
  return ids
    .map((id) => createPlanExercise(id, phase))
    .filter((item): item is PlanExercise => item !== null);
}

function restPlan(dateKey: string): WorkoutPlan {
  return {
    date: dateKey,
    dayType: "rest",
    focus: null,
    title: "休息日",
    exercises: [],
    recoveryItems: [],
    updatedAt: "",
  };
}

function recoveryPlan(dateKey: string): WorkoutPlan {
  return {
    date: dateKey,
    dayType: "recovery",
    focus: null,
    title: "恢复日 · 轻松步行与拉伸",
    exercises: [],
    recoveryItems: [...DEFAULT_RECOVERY_ITEMS],
    updatedAt: "",
  };
}

function trainingPlan(
  dateKey: string,
  focus: WorkoutFocus,
  phase: FitnessPhase,
): WorkoutPlan {
  const ids =
    focus === "fullBody"
      ? FULL_BODY_EXERCISES
      : focus === "upper"
        ? UPPER_EXERCISES
        : LOWER_EXERCISES;

  return {
    date: dateKey,
    dayType: "training",
    focus,
    title: getDefaultFocusTitle(focus, phase),
    exercises: buildExercises(ids, phase),
    recoveryItems: [],
    updatedAt: "",
  };
}

/**
 * The 12-week default schedule, shared by the fitness module and the home
 * dashboard's auto-generated fitness task.
 */
export function getDefaultWorkoutPlan(
  dateKey: string,
  profile: UserProfile,
): WorkoutPlan {
  const weekday = getWeekdayIndex(dateKey);
  const week = getProgramWeek(dateKey, profile);
  const phase = getFitnessPhase(week);
  const phaseDef = getFitnessPhaseDefinition(week);

  if (weekday === 0) return restPlan(dateKey);
  if (!phaseDef.trainingDays.includes(weekday)) return recoveryPlan(dateKey);

  if (phase === 1) return trainingPlan(dateKey, "fullBody", phase);

  const isUpper = weekday === 1 || weekday === 4;
  return trainingPlan(dateKey, isUpper ? "upper" : "lower", phase);
}

export function getEffectiveWorkoutPlan(
  dateKey: string,
  profile: UserProfile,
  overrides: Record<string, WorkoutPlan>,
): WorkoutPlan {
  return overrides[dateKey] ?? getDefaultWorkoutPlan(dateKey, profile);
}

export function getSuggestedExercisesForFocus(
  focus: WorkoutFocus,
  phase: FitnessPhase,
): PlanExercise[] {
  const ids =
    focus === "fullBody"
      ? FULL_BODY_EXERCISES
      : focus === "upper"
        ? UPPER_EXERCISES
        : LOWER_EXERCISES;
  return buildExercises(ids, phase);
}

export function getTotalTargetSets(plan: WorkoutPlan): number {
  return plan.exercises.reduce(
    (total, exercise) => total + exercise.targetSets,
    0,
  );
}

/* ----------------------------- Shared task sync ----------------------------- */

export interface WorkoutTaskFields {
  templateKey: string;
  title: string;
  startTime: string;
  endTime: string;
  notes: string;
}

/** Builds the home-dashboard task fields for a plan. Rest days return null. */
export function buildWorkoutTaskFields(
  plan: WorkoutPlan,
): WorkoutTaskFields | null {
  if (plan.dayType === "rest") return null;

  if (plan.dayType === "recovery") {
    const items =
      plan.recoveryItems.length > 0
        ? plan.recoveryItems
        : DEFAULT_RECOVERY_ITEMS;
    return {
      templateKey: "fitness_recovery_plan",
      title: plan.title,
      startTime: "15:30",
      endTime: "16:00",
      notes: `恢复日：${items.join("、")}。恢复也是训练的一部分，今天不需要力量训练。`,
    };
  }

  const summary = plan.exercises
    .map((item) => {
      const definition = getExerciseById(item.exerciseId);
      return `${definition?.name ?? "动作"} ${item.targetSets} 组 × ${item.targetReps}`;
    })
    .join("；");

  return {
    templateKey: "fitness_strength_plan",
    title: plan.title,
    startTime: "15:30",
    endTime: "16:30",
    notes: summary
      ? `今日计划：${summary}。动作质量优先，重量以动作不变形为准。`
      : "动作质量优先，重量以动作不变形为准。",
  };
}

function findTemplateFitnessTask(day: DayRecord): Task | undefined {
  return day.tasks.find(
    (task) => task.category === "fitness" && task.source === "template",
  );
}

/**
 * Keeps the dashboard's auto-generated fitness task aligned with a custom plan
 * when the day is in standard rhythm. Custom / rescheduled tasks are untouched.
 */
export function applyWorkoutPlanToDay(
  day: DayRecord,
  plan: WorkoutPlan,
): DayRecord {
  if (day.mode !== "standard") return day;

  const timestamp = nowIso();
  const fields = buildWorkoutTaskFields(plan);
  const templateTasks = day.tasks.filter(
    (task) => task.category === "fitness" && task.source === "template",
  );

  if (!fields) {
    const remaining = day.tasks.filter(
      (task) =>
        !(
          task.category === "fitness" &&
          task.source === "template" &&
          task.status !== "completed"
        ),
    );
    if (remaining.length === day.tasks.length) return day;
    return {
      ...day,
      tasks: remaining,
      updatedAt: timestamp,
    };
  }

  const existing = templateTasks[0];
  if (existing) {
    if (
      existing.title === fields.title &&
      existing.startTime === fields.startTime &&
      existing.endTime === fields.endTime &&
      existing.notes === fields.notes &&
      existing.templateKey === fields.templateKey
    ) {
      return day;
    }

    return {
      ...day,
      tasks: day.tasks.map((task) =>
        task.id === existing.id
          ? {
              ...task,
              title: fields.title,
              startTime: fields.startTime,
              endTime: fields.endTime,
              notes: fields.notes,
              templateKey: fields.templateKey,
              updatedAt: timestamp,
            }
          : task,
      ),
      updatedAt: timestamp,
    };
  }

  const newTask: Task = {
    id: newId("task"),
    title: fields.title,
    category: "fitness",
    date: day.date,
    startTime: fields.startTime,
    endTime: fields.endTime,
    notes: fields.notes,
    status: "pending",
    source: "template",
    templateKey: fields.templateKey,
    completedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return {
    ...day,
    tasks: [...day.tasks, newTask],
    updatedAt: timestamp,
  };
}

/**
 * Mirrors a finished / re-opened workout log onto the dashboard's template
 * fitness task. Non-standard rhythm days are left alone.
 */
export function syncFitnessTaskCompletion(
  day: DayRecord,
  completed: boolean,
): DayRecord {
  if (day.mode !== "standard") return day;
  const target = findTemplateFitnessTask(day);
  if (!target) return day;

  const nextStatus = completed ? "completed" : "pending";
  if (target.status === nextStatus) return day;

  const timestamp = nowIso();
  return {
    ...day,
    tasks: day.tasks.map((task) =>
      task.id === target.id
        ? {
            ...task,
            status: nextStatus,
            completedAt: completed ? timestamp : null,
            updatedAt: timestamp,
          }
        : task,
    ),
    updatedAt: timestamp,
  };
}

/* ----------------------------- Workout logs ----------------------------- */

export function createBlankSet(
  definition: ExerciseDefinition | null,
  overrides: Partial<WorkoutSetLog> = {},
): WorkoutSetLog {
  return {
    id: newId("set"),
    reps: null,
    weightKg: definition?.equipmentType === "bodyweight" ? 0 : null,
    completed: false,
    ...overrides,
  };
}

export function createBlankSets(
  count: number,
  definition: ExerciseDefinition | null,
): WorkoutSetLog[] {
  return Array.from({ length: Math.max(0, count) }, () =>
    createBlankSet(definition),
  );
}

function computeLogCompleted(plan: WorkoutPlan, log: WorkoutLog): boolean {
  if (plan.dayType === "training") {
    if (plan.exercises.length === 0) return false;
    return plan.exercises.every((planExercise) => {
      const entry = log.exercises.find(
        (exercise) => exercise.exerciseId === planExercise.exerciseId,
      );
      return Boolean(
        entry &&
          entry.sets.length > 0 &&
          entry.sets.every((set) => set.completed),
      );
    });
  }
  if (plan.dayType === "recovery") {
    return (
      log.recoveryChecks.length > 0 &&
      log.recoveryChecks.every((check) => check.done)
    );
  }
  return false;
}

function logFingerprint(log: WorkoutLog): string {
  return JSON.stringify({
    date: log.date,
    dayType: log.dayType,
    focus: log.focus,
    title: log.title,
    exercises: log.exercises,
    recoveryChecks: log.recoveryChecks,
    notes: log.notes,
    completed: log.completed,
  });
}

/**
 * Merges a persisted log with the current plan: adds missing exercises / sets
 * and recovery items, preserves recorded values, and recomputes completion.
 */
export function mergeLogWithPlan(
  plan: WorkoutPlan,
  existing: WorkoutLog | null,
  timestamp: string = nowIso(),
): { log: WorkoutLog; changed: boolean } {
  const base = existing && existing.dayType === plan.dayType ? existing : null;

  const exercises: WorkoutExerciseLog[] =
    plan.dayType === "training"
      ? plan.exercises.map((planExercise) => {
          const definition = getExerciseById(planExercise.exerciseId);
          const previous = base?.exercises.find(
            (entry) => entry.exerciseId === planExercise.exerciseId,
          );
          let sets = previous ? previous.sets : [];
          const targetSets = Math.max(1, planExercise.targetSets);
          if (sets.length === 0) {
            sets = createBlankSets(targetSets, definition);
          } else if (sets.length < targetSets) {
            sets = [
              ...sets,
              ...createBlankSets(targetSets - sets.length, definition),
            ];
          } else if (sets.length > targetSets) {
            // Keep extra sets that actually hold data; drop trailing blank ones.
            const kept = sets.slice(0, targetSets);
            const extras = sets
              .slice(targetSets)
              .filter((set) => set.completed || set.reps !== null);
            sets = [...kept, ...extras];
          }
          return { exerciseId: planExercise.exerciseId, sets };
        })
      : [];

  const recoveryChecks =
    plan.dayType === "recovery"
      ? plan.recoveryItems.map((label) => ({
          label,
          done:
            base?.recoveryChecks.find((check) => check.label === label)?.done ??
            false,
        }))
      : [];

  const candidate: WorkoutLog = {
    date: plan.date,
    dayType: plan.dayType,
    focus: plan.focus,
    title: plan.title,
    exercises,
    recoveryChecks,
    notes: base?.notes ?? "",
    completed: false,
    createdAt: base?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  candidate.completed = computeLogCompleted(plan, candidate);

  if (existing && logFingerprint(existing) === logFingerprint(candidate)) {
    return { log: existing, changed: false };
  }

  return { log: candidate, changed: true };
}

/** Recomputes `completed` after a user edits sets or checks. */
export function withComputedCompletion(
  plan: WorkoutPlan,
  log: WorkoutLog,
): WorkoutLog {
  const completed = computeLogCompleted(plan, log);
  if (completed === log.completed) return log;
  return { ...log, completed, updatedAt: nowIso() };
}

export interface WorkoutDaySummary {
  date: string;
  plan: WorkoutPlan;
  status: "completed" | "in-progress" | "todo" | "rest";
  completedSets: number;
  totalSets: number;
  completedRecovery: number;
  totalRecovery: number;
}

export function getWorkoutDaySummary(
  dateKey: string,
  plan: WorkoutPlan,
  log: WorkoutLog | null,
): WorkoutDaySummary {
  const relevantLog = log && log.dayType === plan.dayType ? log : null;

  if (plan.dayType === "rest") {
    return {
      date: dateKey,
      plan,
      status: "rest",
      completedSets: 0,
      totalSets: 0,
      completedRecovery: 0,
      totalRecovery: 0,
    };
  }

  if (plan.dayType === "recovery") {
    const checks =
      relevantLog?.recoveryChecks ??
      plan.recoveryItems.map((label) => ({ label, done: false }));
    const completedRecovery = checks.filter((check) => check.done).length;
    const totalRecovery = checks.length;
    let status: WorkoutDaySummary["status"] = "todo";
    if (relevantLog?.completed) status = "completed";
    else if (completedRecovery > 0) status = "in-progress";
    return {
      date: dateKey,
      plan,
      status,
      completedSets: 0,
      totalSets: 0,
      completedRecovery,
      totalRecovery,
    };
  }

  let completedSets = 0;
  let totalSets = 0;
  for (const planExercise of plan.exercises) {
    const entry = relevantLog?.exercises.find(
      (item) => item.exerciseId === planExercise.exerciseId,
    );
    const sets = entry?.sets ?? [];
    totalSets += Math.max(sets.length, planExercise.targetSets);
    completedSets += sets.filter((set) => set.completed).length;
  }

  let status: WorkoutDaySummary["status"] = "todo";
  if (relevantLog?.completed) status = "completed";
  else if (completedSets > 0) status = "in-progress";

  return {
    date: dateKey,
    plan,
    status,
    completedSets,
    totalSets,
    completedRecovery: 0,
    totalRecovery: 0,
  };
}

export function countExerciseSets(log: WorkoutLog): {
  completed: number;
  total: number;
} {
  let completed = 0;
  let total = 0;
  for (const exercise of log.exercises) {
    total += exercise.sets.length;
    completed += exercise.sets.filter((set) => set.completed).length;
  }
  return { completed, total };
}
