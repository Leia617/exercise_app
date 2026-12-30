"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  Dumbbell,
  Leaf,
  LoaderCircle,
  Minus,
  MoonStar,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  EXERCISES,
  EXERCISE_CATEGORY_LABEL,
  getExerciseById,
} from "@/lib/domain/exercise-library";
import { validateWorkoutPlanDraft } from "@/lib/domain/fitness-validation";
import type { FitnessPhase } from "@/lib/domain/program";
import {
  DEFAULT_RECOVERY_ITEMS,
  WORKOUT_FOCUS_LABEL,
  createPlanExercise,
  getDefaultFocusTitle,
  getSuggestedExercisesForFocus,
} from "@/lib/domain/workout-plan";
import {
  EXERCISE_CATEGORIES,
  WORKOUT_FOCUSES,
  type ExerciseCategory,
  type PlanExercise,
  type WorkoutDayType,
  type WorkoutFocus,
  type WorkoutPlan,
  type WorkoutPlanDraft,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { ExerciseIllustration } from "./exercise-illustrations";

interface WorkoutPlanSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: WorkoutPlan;
  phase: FitnessPhase;
  hasOverride: boolean;
  onSave: (draft: WorkoutPlanDraft) => Promise<boolean>;
  onReset: () => Promise<boolean>;
}

const DAY_TYPE_OPTIONS: Array<{
  value: WorkoutDayType;
  label: string;
  icon: typeof Dumbbell;
}> = [
  { value: "training", label: "力量训练", icon: Dumbbell },
  { value: "recovery", label: "恢复日", icon: Leaf },
  { value: "rest", label: "休息日", icon: MoonStar },
];

const CATEGORY_FILTERS: Array<"all" | ExerciseCategory> = [
  "all",
  ...EXERCISE_CATEGORIES,
];

const DEFAULT_FOCUS_TITLES = [
  "全身基础力量 · 动作学习",
  "全身基础力量 · 稳步练习",
  "全身基础力量 · 稳步进阶",
  "上肢力量 · 推拉基础",
  "上肢力量 · 稳步进阶",
  "下肢力量 · 稳定与髋膝",
  "下肢力量 · 稳步进阶",
  "恢复日 · 轻松步行与拉伸",
  "休息日",
];

export function WorkoutPlanSheet({
  open,
  onOpenChange,
  plan,
  phase,
  hasOverride,
  onSave,
  onReset,
}: WorkoutPlanSheetProps) {
  const [dayType, setDayType] = useState<WorkoutDayType>(plan.dayType);
  const [focus, setFocus] = useState<WorkoutFocus | null>(plan.focus);
  const [title, setTitle] = useState(plan.title);
  const [exercises, setExercises] = useState<PlanExercise[]>(plan.exercises);
  const [recoveryItems, setRecoveryItems] = useState<string[]>(
    plan.recoveryItems,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<"all" | ExerciseCategory>(
    "all",
  );
  const [errors, setErrors] = useState<
    ReturnType<typeof validateWorkoutPlanDraft>["errors"]
  >({});
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setDayType(plan.dayType);
    setFocus(plan.focus);
    setTitle(plan.title);
    setExercises(plan.exercises);
    setRecoveryItems(
      plan.recoveryItems.length > 0
        ? plan.recoveryItems
        : plan.dayType === "recovery"
          ? [...DEFAULT_RECOVERY_ITEMS]
          : [],
    );
    setPickerOpen(false);
    setCategoryFilter("all");
    setErrors({});
    setSubmitting(false);
  }, [open, plan]);

  const clearError = (
    key: keyof ReturnType<typeof validateWorkoutPlanDraft>["errors"],
  ) => {
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleDayTypeChange = (nextType: WorkoutDayType) => {
    if (nextType === dayType) return;
    setErrors({});

    if (nextType === "training") {
      const nextFocus: WorkoutFocus = focus ?? "fullBody";
      setFocus(nextFocus);
      if (exercises.length === 0) {
        setExercises(getSuggestedExercisesForFocus(nextFocus, phase));
      }
      if (!title || DEFAULT_FOCUS_TITLES.includes(title)) {
        setTitle(getDefaultFocusTitle(nextFocus, phase));
      }
    } else if (nextType === "recovery") {
      setFocus(null);
      if (recoveryItems.length === 0) {
        setRecoveryItems([...DEFAULT_RECOVERY_ITEMS]);
      }
      if (!title || DEFAULT_FOCUS_TITLES.includes(title)) {
        setTitle("恢复日 · 轻松步行与拉伸");
      }
    } else {
      setFocus(null);
      setTitle("休息日");
    }

    setDayType(nextType);
  };

  const handleFocusChange = (nextFocus: WorkoutFocus) => {
    const previousDefault = focus ? getDefaultFocusTitle(focus, phase) : null;
    const nextDefault = getDefaultFocusTitle(nextFocus, phase);
    if (!title || title === previousDefault || DEFAULT_FOCUS_TITLES.includes(title)) {
      setTitle(nextDefault);
    }
    setFocus(nextFocus);
    clearError("focus");
  };

  const updateExercise = (
    exerciseId: string,
    patch: Partial<Pick<PlanExercise, "targetSets" | "targetReps">>,
  ) => {
    setExercises((previous) =>
      previous.map((item) =>
        item.exerciseId === exerciseId ? { ...item, ...patch } : item,
      ),
    );
    clearError("exercises");
  };

  const addExercise = (exerciseId: string) => {
    if (exercises.some((item) => item.exerciseId === exerciseId)) return;
    const item = createPlanExercise(exerciseId, phase);
    if (!item) return;
    setExercises((previous) => [...previous, item]);
    clearError("exercises");
  };

  const removeExercise = (exerciseId: string) => {
    setExercises((previous) =>
      previous.filter((item) => item.exerciseId !== exerciseId),
    );
    clearError("exercises");
  };

  const updateRecoveryItem = (index: number, value: string) => {
    setRecoveryItems((previous) =>
      previous.map((item, itemIndex) => (itemIndex === index ? value : item)),
    );
    clearError("recoveryItems");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateWorkoutPlanDraft({
      dayType,
      focus,
      title,
      exercises,
      recoveryItems,
    });
    setErrors(result.errors);

    if (!result.ok) {
      if (result.errors.title) titleRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const saved = await onSave(result.value);
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  const handleReset = async () => {
    if (submitting) return;
    setSubmitting(true);
    const saved = await onReset();
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  const pickerExercises =
    categoryFilter === "all"
      ? EXERCISES
      : EXERCISES.filter((exercise) => exercise.category === categoryFilter);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[600px]">
        <SheetHeader className="pr-14">
          <SheetTitle>编辑训练计划</SheetTitle>
          <SheetDescription>
            可以修改这一天的类型、训练重点、动作、目标组数和次数。保存后会同步首页的健身任务。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <Label id="plan-day-type-label" className="mb-2">
                这一天的安排
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="plan-day-type-label"
                className="grid grid-cols-3 gap-2"
              >
                {DAY_TYPE_OPTIONS.map((option) => {
                  const selected = dayType === option.value;
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`plan-day-type-${option.value}`}
                      onClick={() => handleDayTypeChange(option.value)}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-2xl border text-[12px] font-medium outline-none transition-all active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                        selected
                          ? option.value === "training"
                            ? "border-transparent bg-fitness-soft text-fitness ring-[1.5px] ring-fitness/20"
                            : option.value === "recovery"
                              ? "border-transparent bg-study-soft text-study ring-[1.5px] ring-study/20"
                              : "border-transparent bg-secondary text-ink-soft ring-[1.5px] ring-ink-faint/20"
                          : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                      )}
                    >
                      <Icon className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {dayType === "rest" ? (
              <div className="rounded-[22px] bg-[#f8f6f1] px-4 py-5 text-center">
                <span
                  aria-hidden="true"
                  className="mx-auto flex size-11 items-center justify-center rounded-full bg-card text-ink-soft"
                >
                  <MoonStar className="size-[18px]" strokeWidth={1.8} />
                </span>
                <p className="mt-3 text-[14px] font-medium text-foreground">
                  今天是休息日
                </p>
                <p className="mx-auto mt-1.5 max-w-[320px] text-[12px] leading-relaxed text-muted-foreground">
                  不安排训练，也不需要恢复清单。好好吃饭、睡觉，或者随便走走。休息也是计划的一部分。
                </p>
              </div>
            ) : null}

            {dayType !== "rest" ? (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label htmlFor="plan-title">这一天叫什么</Label>
                  <span className="text-[11px] text-ink-faint tabular">
                    {title.length}/40
                  </span>
                </div>
                <Input
                  ref={titleRef}
                  id="plan-title"
                  data-testid="plan-title-input"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    clearError("title");
                  }}
                  placeholder={
                    dayType === "training"
                      ? "例如：上肢力量 · 推拉基础"
                      : "例如：恢复日 · 轻松步行与拉伸"
                  }
                  maxLength={40}
                  autoComplete="off"
                  aria-invalid={Boolean(errors.title)}
                />
                {errors.title ? (
                  <p
                    role="alert"
                    className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                  >
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {errors.title}
                  </p>
                ) : null}
              </div>
            ) : null}

            {dayType === "training" ? (
              <>
                <div>
                  <Label id="plan-focus-label" className="mb-2">
                    训练重点
                  </Label>
                  <div
                    role="radiogroup"
                    aria-labelledby="plan-focus-label"
                    className="grid grid-cols-3 gap-2"
                  >
                    {WORKOUT_FOCUSES.map((focusOption) => {
                      const selected = focus === focusOption;
                      return (
                        <button
                          key={focusOption}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          data-testid={`plan-focus-${focusOption}`}
                          onClick={() => handleFocusChange(focusOption)}
                          className={cn(
                            "flex h-11 items-center justify-center rounded-2xl border text-[12.5px] font-medium outline-none transition-all active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                            selected
                              ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary/20"
                              : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                          )}
                        >
                          {WORKOUT_FOCUS_LABEL[focusOption]}
                        </button>
                      );
                    })}
                  </div>
                  {errors.focus ? (
                    <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                      {errors.focus}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <Label>
                      训练动作
                      <span className="font-normal text-ink-faint">
                        （{exercises.length} 个）
                      </span>
                    </Label>
                    <button
                      type="button"
                      data-testid="plan-toggle-picker"
                      aria-expanded={pickerOpen}
                      onClick={() => setPickerOpen((previous) => !previous)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-accent px-3 text-[11.5px] font-medium text-accent-foreground outline-none transition-colors hover:bg-study-soft focus-visible:ring-[3px] focus-visible:ring-ring/35"
                    >
                      <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
                      {pickerOpen ? "收起动作库" : "添加动作"}
                    </button>
                  </div>

                  {errors.exercises ? (
                    <p
                      role="alert"
                      className="mb-2.5 flex items-start gap-1.5 rounded-2xl bg-destructive/8 px-3 py-2.5 text-[12px] leading-relaxed text-destructive"
                    >
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      {errors.exercises}
                    </p>
                  ) : null}

                  {pickerOpen ? (
                    <div className="mb-3 rounded-[22px] border border-border bg-[#fbfaf7] p-3">
                      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
                        {CATEGORY_FILTERS.map((filter) => {
                          const active = categoryFilter === filter;
                          return (
                            <button
                              key={filter}
                              type="button"
                              onClick={() => setCategoryFilter(filter)}
                              aria-pressed={active}
                              className={cn(
                                "inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[11.5px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/35",
                                active
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-card text-ink-soft hover:bg-secondary/60",
                              )}
                            >
                              {filter === "all"
                                ? "全部"
                                : EXERCISE_CATEGORY_LABEL[filter]}
                            </button>
                          );
                        })}
                      </div>

                      <ul className="mt-2.5 max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
                        {pickerExercises.map((definition) => {
                          const added = exercises.some(
                            (item) => item.exerciseId === definition.id,
                          );
                          return (
                            <li key={definition.id}>
                              <button
                                type="button"
                                disabled={added}
                                data-testid={`plan-add-exercise-${definition.id}`}
                                onClick={() => addExercise(definition.id)}
                                className={cn(
                                  "flex w-full items-center gap-2.5 rounded-[16px] border px-2.5 py-2 text-left outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
                                  added
                                    ? "cursor-default border-transparent bg-secondary/45 opacity-70"
                                    : "border-border bg-card hover:border-primary/30 hover:bg-secondary/30 active:scale-[0.99]",
                                )}
                              >
                                <span className="w-[64px] shrink-0 overflow-hidden rounded-lg bg-[#fbf8f3] px-1 py-0.5">
                                  <ExerciseIllustration exerciseId={definition.id} />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[12.5px] leading-tight font-medium text-foreground">
                                    {definition.name}
                                  </span>
                                  <span className="mt-1 block truncate text-[10.5px] leading-none text-ink-faint">
                                    {definition.categoryLabel} ·{" "}
                                    {definition.muscleGroups.join("、")}
                                  </span>
                                </span>
                                <span
                                  className={cn(
                                    "shrink-0 text-[11px] leading-none font-medium",
                                    added ? "text-ink-faint" : "text-primary",
                                  )}
                                >
                                  {added ? "已添加" : "+ 添加"}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : null}

                  {exercises.length === 0 ? (
                    <div className="rounded-[20px] border border-dashed border-border px-4 py-6 text-center">
                      <p className="text-[13px] font-medium text-foreground">
                        还没有训练动作
                      </p>
                      <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                        点击右上角「添加动作」，从动作库里选几个。刚开始 3–5 个就够。
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {exercises.map((item) => {
                        const definition = getExerciseById(item.exerciseId);
                        if (!definition) return null;
                        return (
                          <li
                            key={item.exerciseId}
                            data-testid={`plan-exercise-row-${item.exerciseId}`}
                            className="rounded-[20px] border border-border bg-card p-3"
                          >
                            <div className="flex items-start gap-3">
                              <span className="w-[76px] shrink-0 overflow-hidden rounded-xl border border-border/60 bg-[#fbf8f3] px-1 py-1">
                                <ExerciseIllustration exerciseId={definition.id} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[13px] leading-tight font-semibold text-foreground">
                                      {definition.name}
                                    </p>
                                    <p className="mt-1 text-[10.5px] leading-tight text-ink-faint">
                                      {definition.categoryLabel} ·{" "}
                                      {definition.equipment}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    aria-label={`移除动作：${definition.name}`}
                                    data-testid={`plan-remove-exercise-${definition.id}`}
                                    onClick={() => removeExercise(definition.id)}
                                    className="-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35"
                                  >
                                    <X className="size-3.5" aria-hidden="true" />
                                  </button>
                                </div>

                                <div className="mt-2.5 flex flex-wrap items-end gap-x-3 gap-y-2">
                                  <div>
                                    <p className="mb-1 text-[10.5px] leading-none font-medium text-ink-faint">
                                      目标组数
                                    </p>
                                    <div className="flex h-9 items-center gap-0.5 rounded-full bg-secondary/70 p-1">
                                      <button
                                        type="button"
                                        aria-label={`减少${definition.name}的目标组数`}
                                        onClick={() =>
                                          updateExercise(definition.id, {
                                            targetSets: Math.max(
                                              1,
                                              item.targetSets - 1,
                                            ),
                                          })
                                        }
                                        className="flex size-7 items-center justify-center rounded-full text-ink-soft outline-none transition-colors hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/35"
                                      >
                                        <Minus className="size-3" aria-hidden="true" />
                                      </button>
                                      <span
                                        data-testid={`plan-sets-${definition.id}`}
                                        className="w-7 text-center text-[12.5px] leading-none font-semibold text-foreground tabular"
                                      >
                                        {item.targetSets}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label={`增加${definition.name}的目标组数`}
                                        onClick={() =>
                                          updateExercise(definition.id, {
                                            targetSets: Math.min(
                                              8,
                                              item.targetSets + 1,
                                            ),
                                          })
                                        }
                                        className="flex size-7 items-center justify-center rounded-full text-ink-soft outline-none transition-colors hover:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/35"
                                      >
                                        <Plus className="size-3" aria-hidden="true" />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="min-w-[112px] flex-1">
                                    <label
                                      htmlFor={`plan-reps-${definition.id}`}
                                      className="mb-1 block text-[10.5px] leading-none font-medium text-ink-faint"
                                    >
                                      目标{definition.metricLabel === "秒数" ? "时间" : "次数"}
                                    </label>
                                    <Input
                                      id={`plan-reps-${definition.id}`}
                                      data-testid={`plan-reps-${definition.id}`}
                                      value={item.targetReps}
                                      onChange={(event) =>
                                        updateExercise(definition.id, {
                                          targetReps: event.target.value,
                                        })
                                      }
                                      placeholder={
                                        definition.metric === "seconds"
                                          ? "30–40 秒"
                                          : "8–12 次"
                                      }
                                      maxLength={16}
                                      autoComplete="off"
                                      className="h-9 rounded-xl px-2.5 text-[12.5px]"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <p className="mt-3 px-1 text-[11.5px] leading-relaxed text-ink-faint">
                    新手建议：每个动作 2–3 组，保留 1–2 次余力。重量以动作不变形为准，不追求一次加很多。
                  </p>
                </div>
              </>
            ) : null}

            {dayType === "recovery" ? (
              <div>
                <Label className="mb-2">恢复活动</Label>
                {errors.recoveryItems ? (
                  <p
                    role="alert"
                    className="mb-2.5 flex items-start gap-1.5 rounded-2xl bg-destructive/8 px-3 py-2.5 text-[12px] leading-relaxed text-destructive"
                  >
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    {errors.recoveryItems}
                  </p>
                ) : null}
                <ul className="space-y-2">
                  {recoveryItems.map((item, index) => (
                    <li key={index} className="flex items-center gap-2">
                      <Input
                        aria-label={`恢复活动 ${index + 1}`}
                        data-testid={`recovery-item-${index}`}
                        value={item}
                        onChange={(event) =>
                          updateRecoveryItem(index, event.target.value)
                        }
                        placeholder="例如：轻松步行 10–15 分钟"
                        maxLength={40}
                        autoComplete="off"
                        className="h-11"
                      />
                      <button
                        type="button"
                        aria-label={`删除恢复活动 ${index + 1}`}
                        onClick={() => {
                          setRecoveryItems((previous) =>
                            previous.filter(
                              (_, itemIndex) => itemIndex !== index,
                            ),
                          );
                          clearError("recoveryItems");
                        }}
                        className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
                {recoveryItems.length < 8 ? (
                  <button
                    type="button"
                    data-testid="add-recovery-item-button"
                    onClick={() => {
                      setRecoveryItems((previous) => [...previous, ""]);
                      clearError("recoveryItems");
                    }}
                    className="mt-2.5 inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-border px-3.5 text-[12px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/40 focus-visible:ring-[3px] focus-visible:ring-ring/35"
                  >
                    <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
                    添加一项
                  </button>
                ) : null}
                <p className="mt-3 px-1 text-[11.5px] leading-relaxed text-ink-faint">
                  恢复日不需要力量训练。散步、拉伸，或者只是睡个好觉，都算数。
                </p>
              </div>
            ) : null}

            {hasOverride ? (
              <div className="border-t border-line-soft pt-4">
                <button
                  type="button"
                  data-testid="reset-plan-button"
                  disabled={submitting}
                  onClick={() => void handleReset()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:opacity-50"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  恢复默认计划
                </button>
                <p className="mt-1 px-3 text-[11px] leading-relaxed text-ink-faint">
                  会按 12 周计划的默认安排重算这一天，已经填写的训练记录不会丢失。
                </p>
              </div>
            ) : null}
          </div>

          <SheetFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              className="h-12 w-full sm:h-11 sm:w-auto"
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              data-testid="plan-save-button"
              className="h-12 w-full sm:h-11 sm:min-w-[132px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              保存计划
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
