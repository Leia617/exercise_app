"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, CheckCheck, Info, MoonStar, Pencil } from "lucide-react";
import { toast } from "sonner";

import { SectionHeading } from "@/components/home/section-heading";
import { Button } from "@/components/ui/button";
import {
  formatHeaderDate,
  getWeekdayIndex,
  nowIso,
  parseDateKey,
} from "@/lib/date";
import { getExerciseById } from "@/lib/domain/exercise-library";
import {
  getFitnessPhase,
  getProgramWeek,
  type FitnessPhase,
} from "@/lib/domain/program";
import {
  WEEKDAY_SHORT,
  WORKOUT_DAY_TYPE_LABEL,
  WORKOUT_FOCUS_LABEL,
  createBlankSet,
  getCurrentFitnessWeek,
  getDefaultWorkoutPlan,
  getFitnessPhaseDefinition,
  getFitnessWeekRange,
  getWorkoutDaySummary,
  withComputedCompletion,
  type WorkoutDaySummary,
} from "@/lib/domain/workout-plan";
import type {
  UserProfile,
  WorkoutLog,
  WorkoutPlan,
  WorkoutPlanDraft,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { ExerciseSessionCard } from "./exercise-session-card";
import {
  DAY_TYPE_VISUAL,
  FITNESS_PHASE_VISUAL,
} from "./presentation";
import { WorkoutPlanSheet } from "./workout-plan-sheet";

interface WeekSummary {
  week: number;
  startDate: string;
  endDate: string;
  label: string;
  phase: FitnessPhase;
  days: WorkoutDaySummary[];
  trainingDays: number;
  recoveryDays: number;
  restDays: number;
  plannedSessions: number;
  completedSessions: number;
}

interface FitnessPlanViewProps {
  todayKey: string;
  profile: UserProfile;
  plans: Record<string, WorkoutPlan>;
  logs: Record<string, WorkoutLog>;
  selectedWeek: number;
  selectedDate: string;
  onSelectWeek: (week: number) => void;
  onSelectDate: (dateKey: string) => void;
  onGoCurrentWeek: () => void;
  onSavePlan: (dateKey: string, draft: WorkoutPlanDraft) => Promise<boolean>;
  onResetPlan: (dateKey: string) => Promise<boolean>;
  onEnsureLog: (plan: WorkoutPlan) => Promise<void>;
  onSaveLog: (log: WorkoutLog) => Promise<boolean>;
}

function SessionSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="正在准备这一天的训练记录"
      className="paper-card rounded-card p-4 sm:p-5"
    >
      <div className="animate-pulse space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-[13px] bg-[#e6e2d8]" />
            <div className="space-y-2">
              <div className="h-4 w-28 rounded-full bg-[#e1ddd3]" />
              <div className="h-2.5 w-36 rounded-full bg-[#ebe7de]" />
            </div>
          </div>
          <div className="h-6 w-14 rounded-full bg-[#eae6dd]" />
        </div>
        <div className="h-[180px] rounded-[20px] bg-[#f1eee7]" />
        <div className="h-9 w-48 rounded-full bg-[#ebe7de]" />
        <div className="h-[52px] rounded-[16px] bg-[#f1eee7]" />
        <div className="h-[52px] rounded-[16px] bg-[#f1eee7]" />
      </div>
    </div>
  );
}

function CompletionBanner({ text }: { text: string }) {
  return (
    <div
      data-testid="workout-complete-banner"
      className="flex items-start gap-3 rounded-card border border-study/20 bg-study-wash px-5 py-4"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-study-soft text-study"
      >
        <CheckCheck className="size-[17px]" strokeWidth={2} />
      </span>
      <div>
        <p className="text-[14px] leading-snug font-semibold text-foreground">
          这一天的安排完成了
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">{text}</p>
      </div>
    </div>
  );
}

export function FitnessPlanView({
  todayKey,
  profile,
  plans,
  logs,
  selectedWeek,
  selectedDate,
  onSelectWeek,
  onSelectDate,
  onGoCurrentWeek,
  onSavePlan,
  onResetPlan,
  onEnsureLog,
  onSaveLog,
}: FitnessPlanViewProps) {
  const [planSheetOpen, setPlanSheetOpen] = useState(false);

  const currentWeek = getCurrentFitnessWeek(todayKey, profile);
  const selectedWeekNumber = Math.min(12, Math.max(1, selectedWeek));

  const selectedPlan = useMemo(
    () => plans[selectedDate] ?? getDefaultWorkoutPlan(selectedDate, profile),
    [plans, selectedDate, profile],
  );

  const selectedPhase = getFitnessPhase(getProgramWeek(selectedDate, profile));

  const weekSummaries = useMemo<WeekSummary[]>(
    () =>
      Array.from({ length: 12 }, (_, index) => {
        const week = index + 1;
        const range = getFitnessWeekRange(week, profile);
        const days = Array.from({ length: 7 }, (_, dayIndex) => {
          const date = addDays(range.startDate, dayIndex);
          const plan = plans[date] ?? getDefaultWorkoutPlan(date, profile);
          return getWorkoutDaySummary(date, plan, logs[date] ?? null);
        });
        const trainingDays = days.filter((day) => day.plan.dayType === "training").length;
        const recoveryDays = days.filter((day) => day.plan.dayType === "recovery").length;
        const restDays = days.length - trainingDays - recoveryDays;
        const plannedSessions = days.filter((day) => day.plan.dayType !== "rest").length;
        const completedSessions = days.filter(
          (day) => day.plan.dayType !== "rest" && day.status === "completed",
        ).length;
        return {
          week,
          startDate: range.startDate,
          endDate: range.endDate,
          label: range.label,
          phase: getFitnessPhase(week),
          days,
          trainingDays,
          recoveryDays,
          restDays,
          plannedSessions,
          completedSessions,
        };
      }),
    [profile, plans, logs],
  );

  const selectedWeekSummary = weekSummaries[selectedWeekNumber - 1];
  const selectedDaySummary =
    selectedWeekSummary.days.find((day) => day.date === selectedDate) ??
    getWorkoutDaySummary(selectedDate, selectedPlan, logs[selectedDate] ?? null);

  const rawLog = logs[selectedDate] ?? null;
  const relevantLog =
    rawLog && rawLog.dayType === selectedPlan.dayType ? rawLog : null;

  // Reconcile the persisted log with the plan (adds blank sets for new exercises).
  useEffect(() => {
    if (selectedPlan.dayType === "rest") return;
    void onEnsureLog(selectedPlan);
  }, [selectedPlan, onEnsureLog]);

  const openPlanEditor = () => setPlanSheetOpen(true);

  const saveLog = (nextLog: WorkoutLog) => {
    const computed = withComputedCompletion(selectedPlan, nextLog);
    void onSaveLog(computed);
  };

  const handleCommitSetValue = (
    exerciseId: string,
    setId: string,
    patch: { reps: number | null; weightKg: number | null },
  ) => {
    if (!relevantLog) return;
    const exercises = relevantLog.exercises.map((entry) => {
      if (entry.exerciseId !== exerciseId) return entry;
      return {
        ...entry,
        sets: entry.sets.map((set) => {
          if (set.id !== setId) return set;
          const next = { ...set, ...patch };
          if (next.completed && (next.reps === null || next.weightKg === null)) {
            next.completed = false;
          }
          return next;
        }),
      };
    });
    saveLog({ ...relevantLog, exercises, updatedAt: nowIso() });
  };

  const handleToggleSet = (
    exerciseId: string,
    setId: string,
    completed: boolean,
    values: { reps: number | null; weightKg: number | null },
  ) => {
    if (!relevantLog) return;
    const entry = relevantLog.exercises.find(
      (item) => item.exerciseId === exerciseId,
    );
    const target = entry?.sets.find((set) => set.id === setId);
    const definition = getExerciseById(exerciseId);
    if (!entry || !target || !definition) return;
    const setIndex = entry.sets.findIndex((set) => set.id === setId);

    if (completed) {
      if (values.reps === null || values.reps < 1) {
        toast.error(
          `先填写第 ${setIndex + 1} 组的实际${
            definition.metric === "seconds" ? "秒数" : "次数"
          }。`,
        );
        return;
      }
      if (values.weightKg === null || values.weightKg < 0) {
        toast.error("请填写这一组的重量；徒手动作可以写 0。");
        return;
      }
    }

    const exercises = relevantLog.exercises.map((item) =>
      item.exerciseId !== exerciseId
        ? item
        : {
            ...item,
            sets: item.sets.map((set) =>
              set.id === setId
                ? {
                    ...set,
                    reps: values.reps,
                    weightKg: values.weightKg,
                    completed,
                  }
                : set,
            ),
          },
    );
    saveLog({ ...relevantLog, exercises, updatedAt: nowIso() });
  };

  const handleAddSet = (exerciseId: string) => {
    if (!relevantLog) return;
    const definition = getExerciseById(exerciseId);
    if (!definition) return;
    const exercises = relevantLog.exercises.map((entry) =>
      entry.exerciseId === exerciseId
        ? { ...entry, sets: [...entry.sets, createBlankSet(definition)] }
        : entry,
    );
    saveLog({ ...relevantLog, exercises, updatedAt: nowIso() });
  };

  const handleRemoveSet = (exerciseId: string, setId: string) => {
    if (!relevantLog) return;
    const exercises = relevantLog.exercises.map((entry) => {
      if (entry.exerciseId !== exerciseId) return entry;
      if (entry.sets.length <= 1) return entry;
      return { ...entry, sets: entry.sets.filter((set) => set.id !== setId) };
    });
    saveLog({ ...relevantLog, exercises, updatedAt: nowIso() });
  };

  const handleToggleRecovery = (index: number) => {
    if (!relevantLog) return;
    const recoveryChecks = relevantLog.recoveryChecks.map((check, checkIndex) =>
      checkIndex === index ? { ...check, done: !check.done } : check,
    );
    saveLog({ ...relevantLog, recoveryChecks, updatedAt: nowIso() });
  };

  const selectedPhaseDef = getFitnessPhaseDefinition(selectedWeekNumber);
  const dayTypeVisual = DAY_TYPE_VISUAL[selectedPlan.dayType];
  const SelectedDayIcon = dayTypeVisual.icon;

  /* ----------------------------- Selected-day header ----------------------------- */

  const trainingSummary = selectedDaySummary;
  const trainingPercent =
    trainingSummary.totalSets === 0
      ? 0
      : Math.round(
          (trainingSummary.completedSets / trainingSummary.totalSets) * 100,
        );

  const recoveryChecksDisplay =
    selectedPlan.dayType === "recovery"
      ? relevantLog?.recoveryChecks ??
        selectedPlan.recoveryItems.map((label) => ({ label, done: false }))
      : [];
  const recoveryCompleted = recoveryChecksDisplay.filter((check) => check.done).length;
  const recoveryPercent =
    recoveryChecksDisplay.length === 0
      ? 0
      : Math.round((recoveryCompleted / recoveryChecksDisplay.length) * 100);

  return (
    <div className="space-y-7">
      {/* Week strip */}
      <section aria-labelledby="fitness-weeks-heading">
        <SectionHeading
          id="fitness-weeks-heading"
          title="12 周训练日历"
          meta={`第 ${selectedWeekNumber} 周 · ${selectedPhaseDef.label}`}
          action={
            selectedWeekNumber !== currentWeek ? (
              <button
                type="button"
                onClick={onGoCurrentWeek}
                data-testid="fitness-go-current-week"
                className="inline-flex h-9 items-center rounded-full px-3 text-[12px] font-medium text-primary outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/35"
              >
                回到本周
              </button>
            ) : (
              <span className="inline-flex h-9 items-center rounded-full bg-accent px-3 text-[11.5px] font-medium text-accent-foreground">
                正在进行
              </span>
            )
          }
        />

        <div
          role="group"
          aria-label="选择训练周"
          className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-pl-5 gap-2.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:scroll-pl-0 sm:px-0"
        >
          {weekSummaries.map((summary) => {
            const phaseDef = getFitnessPhaseDefinition(summary.week);
            const visual = FITNESS_PHASE_VISUAL[summary.phase];
            const selected = summary.week === selectedWeekNumber;
            const isCurrent = summary.week === currentWeek;

            return (
              <button
                key={summary.week}
                type="button"
                data-testid={`fitness-week-${summary.week}`}
                aria-pressed={selected}
                aria-label={`第 ${summary.week} 周，${summary.label}，${phaseDef.label}，力量 ${summary.trainingDays} 天，恢复 ${summary.recoveryDays} 天，完成 ${summary.completedSessions} / ${summary.plannedSessions} 次`}
                onClick={() => onSelectWeek(summary.week)}
                className={cn(
                  "w-[122px] shrink-0 snap-start rounded-[22px] border p-3.5 text-left outline-none transition-all duration-200 active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                  selected
                    ? "-translate-y-0.5 border-transparent bg-card shadow-card ring-2 ring-primary/40"
                    : "border-white/70 bg-card/55 hover:-translate-y-0.5 hover:bg-card/90 hover:shadow-card sm:border-border/60",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2 py-1 text-[10px] leading-none font-medium",
                      visual.soft,
                      visual.text,
                    )}
                  >
                    {phaseDef.shortLabel}
                  </span>
                  {isCurrent ? (
                    <span className="text-[10px] leading-none font-medium text-primary">
                      本周
                    </span>
                  ) : null}
                </div>

                <p className="mt-3 text-[16px] leading-none font-semibold tracking-[-0.02em] text-foreground">
                  第 {summary.week} 周
                </p>
                <p className="mt-1.5 text-[10.5px] leading-none text-muted-foreground tabular">
                  {summary.label}
                </p>

                <div className="mt-3.5 flex items-center gap-1" aria-hidden="true">
                  {summary.days.map((day) => {
                    const typeVisual = DAY_TYPE_VISUAL[day.plan.dayType];
                    return (
                      <span
                        key={day.date}
                        className={cn(
                          "size-1.5 rounded-full",
                          typeVisual.dot,
                          day.plan.dayType === "rest" && "opacity-55",
                        )}
                      />
                    );
                  })}
                </div>

                <p className="mt-2.5 text-[10px] leading-none text-ink-faint tabular">
                  {summary.plannedSessions > 0
                    ? `完成 ${summary.completedSessions}/${summary.plannedSessions} 次`
                    : "休息周"}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Week days */}
      <section aria-label="本周每日安排">
        <div className="mb-3 flex items-end justify-between gap-3 px-1">
          <div>
            <h2 className="text-[15px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
              本周安排
            </h2>
            <p className="mt-1 text-[11.5px] leading-none text-muted-foreground">
              {selectedWeekSummary.trainingDays} 天力量 · {selectedWeekSummary.recoveryDays} 天恢复 ·{" "}
              {selectedWeekSummary.restDays} 天休息
            </p>
          </div>
          <span className="text-[11px] leading-none text-ink-faint tabular">
            第 {selectedWeekNumber} 周
          </span>
        </div>

        <div
          role="group"
          aria-label="选择训练日期"
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
        >
          {selectedWeekSummary.days.map((summary) => {
            const typeVisual = DAY_TYPE_VISUAL[summary.plan.dayType];
            const TypeIcon = typeVisual.icon;
            const dateObj = parseDateKey(summary.date);
            const weekdayIndex = getWeekdayIndex(summary.date);
            const weekdayLabel = WEEKDAY_SHORT[(weekdayIndex + 6) % 7];
            const selected = summary.date === selectedDate;
            const isToday = summary.date === todayKey;
            const done = summary.status === "completed";
            const inProgress = summary.status === "in-progress";

            return (
              <button
                key={summary.date}
                type="button"
                data-testid={`fitness-day-${summary.date}`}
                data-date={summary.date}
                data-day-type={summary.plan.dayType}
                aria-pressed={selected}
                aria-label={`${formatHeaderDate(summary.date)}${isToday ? "，今天" : ""}，${WORKOUT_DAY_TYPE_LABEL[summary.plan.dayType]}，${summary.plan.title}`}
                onClick={() => onSelectDate(summary.date)}
                className={cn(
                  "relative flex min-h-[94px] flex-col items-center justify-center rounded-[20px] border px-0.5 py-2.5 outline-none transition-all duration-200 active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                  typeVisual.tile,
                  selected
                    ? cn("-translate-y-0.5 shadow-card", typeVisual.tileSelected)
                    : "hover:-translate-y-0.5",
                )}
              >
                <span
                  className={cn(
                    "flex items-center gap-1 text-[10px] leading-none font-medium",
                    typeVisual.text,
                  )}
                >
                  周{weekdayLabel}
                  {isToday ? (
                    <span
                      aria-hidden="true"
                      className={cn("size-1 rounded-full", typeVisual.dot)}
                    />
                  ) : null}
                </span>
                <span className="mt-2 text-[16px] leading-none font-semibold tracking-[-0.01em] text-foreground tabular">
                  {dateObj.getDate()}
                </span>
                <span
                  className={cn(
                    "mt-2 inline-flex items-center gap-0.5 rounded-full px-1 py-0.5 text-[9px] leading-none font-medium whitespace-nowrap",
                    typeVisual.soft,
                    typeVisual.text,
                  )}
                >
                  <TypeIcon className="size-2.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="max-[359px]:hidden">{typeVisual.shortLabel}</span>
                </span>

                {done ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-study text-primary-foreground"
                  >
                    <Check className="size-2.5 stroke-[3]" />
                  </span>
                ) : inProgress ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 size-1.5 rounded-full bg-fitness"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected day */}
      <section aria-label="当天安排与训练记录" className="space-y-4">
        <div
          data-testid="selected-day-card"
          data-day-type={selectedPlan.dayType}
          className="paper-card rounded-card p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3.5">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-[16px]",
                  dayTypeVisual.iconTile,
                )}
              >
                <SelectedDayIcon className="size-[19px]" strokeWidth={1.85} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-1 text-[10.5px] leading-none font-medium",
                      dayTypeVisual.badge,
                    )}
                  >
                    {WORKOUT_DAY_TYPE_LABEL[selectedPlan.dayType]}
                  </span>
                  <span className="text-[11.5px] leading-none text-ink-faint">
                    {formatHeaderDate(selectedDate)}
                    {selectedDate === todayKey ? " · 今天" : ""}
                  </span>
                </div>

                <h2
                  data-testid="selected-day-title"
                  className="mt-2.5 text-[21px] leading-snug font-semibold tracking-[-0.02em] text-foreground"
                >
                  {selectedPlan.title}
                </h2>

                {selectedPlan.dayType === "training" ? (
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                    {selectedPlan.focus
                      ? WORKOUT_FOCUS_LABEL[selectedPlan.focus]
                      : "力量"}{" "}
                    训练 · {selectedPlan.exercises.length} 个动作 · 共{" "}
                    {selectedPlan.exercises.reduce(
                      (total, item) => total + item.targetSets,
                      0,
                    )}{" "}
                    组
                  </p>
                ) : selectedPlan.dayType === "recovery" ? (
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                    轻松活动 · {recoveryChecksDisplay.length} 件恢复小事
                  </p>
                ) : (
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                    不安排训练，也不需要打卡
                  </p>
                )}
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              data-testid="edit-day-plan-button"
              onClick={openPlanEditor}
              className="h-10 shrink-0 self-start gap-1.5 px-4 text-[12.5px]"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              编辑计划
            </Button>
          </div>

          {selectedPlan.dayType === "training" ? (
            <div className="mt-5 rounded-2xl bg-fitness-wash px-3.5 py-3">
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="font-medium text-ink-soft">
                  本次训练进度
                </span>
                <span
                  data-testid="workout-set-progress"
                  className="font-medium text-fitness tabular"
                >
                  已完成 {trainingSummary.completedSets} / {trainingSummary.totalSets} 组
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-fitness transition-[width] duration-500"
                  style={{ width: `${trainingPercent}%` }}
                />
              </div>
              <p className="mt-2.5 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-ink-soft">
                <Info
                  className="mt-0.5 size-3.5 shrink-0 text-fitness/80"
                  aria-hidden="true"
                />
                动作质量优先于重量。每组结束后填写实际次数和重量，再把这一组标记为完成。
              </p>
            </div>
          ) : null}

          {selectedPlan.dayType === "recovery" ? (
            <div className="mt-5 rounded-2xl bg-study-wash px-3.5 py-3">
              <div className="flex items-center justify-between gap-3 text-[12px]">
                <span className="font-medium text-ink-soft">恢复进度</span>
                <span
                  data-testid="recovery-progress"
                  className="font-medium text-study tabular"
                >
                  已完成 {recoveryCompleted} / {recoveryChecksDisplay.length} 项
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-study transition-[width] duration-500"
                  style={{ width: `${recoveryPercent}%` }}
                />
              </div>
            </div>
          ) : null}

          {selectedPlan.dayType === "rest" ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl bg-[#f8f6f1] px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft">
              <MoonStar
                className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
                aria-hidden="true"
              />
              <span>
                今天不安排训练。好好吃饭、睡觉，或者随便走走。休息也是计划的一部分，不需要用训练打卡来证明什么。
              </span>
            </div>
          ) : null}
        </div>

        {/* Training session */}
        {selectedPlan.dayType === "training" ? (
          <div className="space-y-4">
            {!relevantLog ? (
              <SessionSkeleton />
            ) : (
              <>
                {selectedPlan.exercises.map((planExercise, index) => {
                  const definition = getExerciseById(planExercise.exerciseId);
                  if (!definition) return null;
                  const logExercise = relevantLog.exercises.find(
                    (entry) => entry.exerciseId === planExercise.exerciseId,
                  );
                  const sets = logExercise?.sets ?? [];

                  return (
                    <ExerciseSessionCard
                      key={`${selectedDate}-${planExercise.exerciseId}`}
                      planExercise={planExercise}
                      index={index}
                      exercise={definition}
                      sets={sets}
                      onCommitSetValue={(setId, patch) =>
                        handleCommitSetValue(planExercise.exerciseId, setId, patch)
                      }
                      onToggleSet={(setId, completed, values) =>
                        handleToggleSet(
                          planExercise.exerciseId,
                          setId,
                          completed,
                          values,
                        )
                      }
                      onAddSet={() => handleAddSet(planExercise.exerciseId)}
                      onRemoveSet={(setId) =>
                        handleRemoveSet(planExercise.exerciseId, setId)
                      }
                    />
                  );
                })}

                {relevantLog.completed ? (
                  <CompletionBanner text="今天的训练完成了。按自己的节奏来，好好吃饭，给身体一点恢复的时间。" />
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {/* Recovery checklist */}
        {selectedPlan.dayType === "recovery" ? (
          <div className="paper-card rounded-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[15px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
                今天的恢复小事
              </h3>
              <span className="text-[11px] leading-none text-ink-faint">
                做多少算多少
              </span>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
              恢复日不需要力量训练。散步、拉伸，或者什么都不做，都可以。
            </p>

            {relevantLog ? (
              <>
                <ul className="mt-4 space-y-2" aria-label="恢复活动清单">
                  {relevantLog.recoveryChecks.map((check, index) => {
                    const done = check.done;
                    return (
                      <li key={check.label}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={done}
                          data-testid={`recovery-check-${index}`}
                          aria-label={
                            done
                              ? `取消完成恢复活动：${check.label}`
                              : `完成恢复活动：${check.label}`
                          }
                          onClick={() => handleToggleRecovery(index)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-[18px] border px-3.5 py-3 text-left outline-none transition-all active:scale-[0.99] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                            done
                              ? "border-transparent bg-study-wash"
                              : "border-border bg-card hover:bg-secondary/35",
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-[22px] shrink-0 items-center justify-center rounded-[8px] border transition-all",
                              done
                                ? "border-study bg-study text-primary-foreground"
                                : "border-[1.5px] border-ink-faint/45 bg-card",
                            )}
                          >
                            {done ? (
                              <Check
                                className="size-3 animate-check-pop stroke-[2.8]"
                                aria-hidden="true"
                              />
                            ) : null}
                          </span>
                          <span
                            className={cn(
                              "text-[13.5px] leading-snug font-medium",
                              done
                                ? "text-ink-soft line-through decoration-ink-faint/40"
                                : "text-foreground",
                            )}
                          >
                            {check.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {relevantLog.completed ? (
                  <div className="mt-4">
                    <CompletionBanner text="今天的恢复完成了。散步和拉伸都算数，晚上早点休息。" />
                  </div>
                ) : null}
              </>
            ) : (
              <SessionSkeleton />
            )}
          </div>
        ) : null}
      </section>

      <WorkoutPlanSheet
        open={planSheetOpen}
        onOpenChange={setPlanSheetOpen}
        plan={selectedPlan}
        phase={selectedPhase}
        hasOverride={Boolean(plans[selectedDate])}
        onSave={(draft) => onSavePlan(selectedDate, draft)}
        onReset={() => onResetPlan(selectedDate)}
      />
    </div>
  );
}

function addDays(dateKey: string, amount: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + amount);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
