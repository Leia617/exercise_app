"use client";

import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";

import type { ExerciseDefinition } from "@/lib/domain/exercise-library";
import type { PlanExercise, WorkoutSetLog } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { ExerciseIllustration } from "./exercise-illustrations";
import { ExerciseTeachingToggle } from "./exercise-teaching";

interface SetRowProps {
  set: WorkoutSetLog;
  index: number;
  exercise: ExerciseDefinition;
  canRemove: boolean;
  onCommitValue: (
    setId: string,
    patch: { reps: number | null; weightKg: number | null },
  ) => void;
  onToggle: (
    setId: string,
    completed: boolean,
    values: { reps: number | null; weightKg: number | null },
  ) => void;
  onRemove: (setId: string) => void;
}

function SetRow({
  set,
  index,
  exercise,
  canRemove,
  onCommitValue,
  onToggle,
  onRemove,
}: SetRowProps) {
  const [repsText, setRepsText] = useState(
    set.reps === null ? "" : String(set.reps),
  );
  const [weightText, setWeightText] = useState(
    set.weightKg === null ? "" : String(set.weightKg),
  );

  useEffect(() => {
    setRepsText(set.reps === null ? "" : String(set.reps));
  }, [set.reps]);

  useEffect(() => {
    setWeightText(set.weightKg === null ? "" : String(set.weightKg));
  }, [set.weightKg]);

  const parseReps = (): number | null => {
    const raw = repsText.trim();
    if (!/^\d{1,3}$/.test(raw)) return null;
    const value = Number(raw);
    return value >= 1 && value <= 600 ? value : null;
  };

  const parseWeight = (): number | null => {
    const raw = weightText.trim().replace(",", ".");
    if (!raw) return null;
    if (!/^\d{1,3}(\.\d{0,2})?$/.test(raw)) return null;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 300) return null;
    return Math.round(value * 100) / 100;
  };

  const commitValue = () => {
    const reps = parseReps();
    const weightKg = parseWeight();
    if (reps !== set.reps || weightKg !== set.weightKg) {
      onCommitValue(set.id, { reps, weightKg });
    }
  };

  const completed = set.completed;
  const unitSuffix = exercise.metric === "seconds" ? "秒" : "次";
  const indexLabel = `第 ${index + 1} 组`;

  return (
    <div
      data-testid={`set-row-${exercise.id}-${index}`}
      data-completed={completed}
      className={cn(
        "flex items-center gap-1.5 rounded-[16px] px-2 py-2 transition-colors",
        completed ? "bg-study-wash/85" : "bg-[#faf8f3]",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={completed}
        aria-label={
          completed
            ? `取消完成${indexLabel}：${exercise.name}`
            : `完成${indexLabel}：${exercise.name}`
        }
        data-testid={`set-complete-${exercise.id}-${index}`}
        onClick={() =>
          onToggle(set.id, !completed, {
            reps: parseReps(),
            weightKg: parseWeight(),
          })
        }
        className="flex size-9 shrink-0 items-center justify-center rounded-full outline-none transition-transform active:scale-90 focus-visible:ring-[3px] focus-visible:ring-ring/35"
      >
        <span
          className={cn(
            "flex size-[22px] items-center justify-center rounded-[8px] border transition-all",
            completed
              ? "border-primary bg-primary text-primary-foreground"
              : "border-[1.5px] border-ink-faint/45 bg-card",
          )}
        >
          {completed ? (
            <Check
              className="size-3 animate-check-pop stroke-[2.8]"
              aria-hidden="true"
            />
          ) : null}
        </span>
      </button>

      <span className="w-[38px] shrink-0 text-[10.5px] leading-none font-medium text-ink-soft tabular">
        {indexLabel}
      </span>

      <div className="relative min-w-0 flex-1">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`${indexLabel}${exercise.metricLabel}：${exercise.name}`}
          data-testid={`set-reps-${exercise.id}-${index}`}
          value={repsText}
          onChange={(event) => {
            const raw = event.target.value.replace(/\D/g, "").slice(0, 3);
            setRepsText(raw);
          }}
          onBlur={commitValue}
          placeholder="—"
          className="h-9 w-full rounded-xl border border-input bg-card pr-6 pl-2 text-center text-[13px] font-medium text-foreground outline-none transition-[border-color,box-shadow] tabular placeholder:font-normal placeholder:text-ink-faint/75 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20"
        />
        <span className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-[9.5px] leading-none text-ink-faint">
          {unitSuffix}
        </span>
      </div>

      <div className="relative min-w-0 flex-1">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={`${indexLabel}重量（kg）：${exercise.name}`}
          data-testid={`set-weight-${exercise.id}-${index}`}
          value={weightText}
          onChange={(event) => {
            const normalized = event.target.value.replace(",", ".");
            if (/^\d{0,3}(\.\d{0,2})?$/.test(normalized)) {
              setWeightText(normalized);
            }
          }}
          onBlur={commitValue}
          placeholder="kg"
          className="h-9 w-full rounded-xl border border-input bg-card pr-6 pl-2 text-center text-[13px] font-medium text-foreground outline-none transition-[border-color,box-shadow] tabular placeholder:font-normal placeholder:text-ink-faint/75 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20"
        />
        <span className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 text-[9.5px] leading-none text-ink-faint">
          kg
        </span>
      </div>

      {canRemove ? (
        <button
          type="button"
          aria-label={`删除${indexLabel}：${exercise.name}`}
          data-testid={`set-remove-${exercise.id}-${index}`}
          onClick={() => onRemove(set.id)}
          className="flex size-7 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : (
        <span aria-hidden="true" className="size-7 shrink-0" />
      )}
    </div>
  );
}

interface ExerciseSessionCardProps {
  planExercise: PlanExercise;
  index: number;
  exercise: ExerciseDefinition;
  sets: WorkoutSetLog[];
  onCommitSetValue: (
    setId: string,
    patch: { reps: number | null; weightKg: number | null },
  ) => void;
  onToggleSet: (
    setId: string,
    completed: boolean,
    values: { reps: number | null; weightKg: number | null },
  ) => void;
  onAddSet: () => void;
  onRemoveSet: (setId: string) => void;
}

export function ExerciseSessionCard({
  planExercise,
  index,
  exercise,
  sets,
  onCommitSetValue,
  onToggleSet,
  onAddSet,
  onRemoveSet,
}: ExerciseSessionCardProps) {
  const completedSets = sets.filter((set) => set.completed).length;
  const allDone = sets.length > 0 && completedSets === sets.length;
  const started = sets.some((set) => set.completed || set.reps !== null);
  const status = allDone ? "done" : started ? "in-progress" : "todo";

  return (
    <article
      data-testid={`exercise-session-${exercise.id}`}
      data-status={status}
      style={allDone ? { backgroundColor: "var(--study-wash)" } : undefined}
      className="paper-card rounded-card p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-[13px] bg-accent text-[11px] leading-none font-semibold text-primary tabular"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <h3 className="text-[16px] leading-snug font-semibold tracking-[-0.015em] text-foreground sm:text-[17px]">
              {exercise.name}
            </h3>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
              {exercise.muscleGroups.join(" · ")}
            </p>
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10.5px] leading-none font-medium",
            allDone
              ? "bg-study-soft text-study"
              : started
                ? "bg-[#f1eadf] text-[#776651]"
                : "bg-secondary text-ink-soft",
          )}
        >
          {allDone ? "已完成" : started ? "进行中" : "待开始"}
        </span>
      </div>

      <figure className="mt-4 rounded-[20px] border border-border/70 bg-[#fbf8f3] px-2.5 py-2.5 sm:px-4 sm:py-3">
        <ExerciseIllustration exerciseId={exercise.id} />
      </figure>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-[12.5px] leading-snug font-medium text-ink-soft">
          目标：{planExercise.targetSets} 组 × {planExercise.targetReps}
        </p>
        <p className="text-[11px] leading-none text-ink-faint tabular">
          已完成 {completedSets} / {sets.length} 组
        </p>
      </div>

      <ExerciseTeachingToggle exercise={exercise} testIdPrefix="session-teaching" />

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] leading-none font-medium tracking-[0.04em] text-ink-faint">
            实际完成记录
          </p>
          <p className="text-[10.5px] leading-none text-ink-faint">
            {exercise.equipmentType === "bodyweight"
              ? "徒手动作重量可记 0"
              : "以动作不变形为准"}
          </p>
        </div>

        {sets.map((set, setIndex) => (
          <SetRow
            key={set.id}
            set={set}
            index={setIndex}
            exercise={exercise}
            canRemove={sets.length > 1}
            onCommitValue={onCommitSetValue}
            onToggle={onToggleSet}
            onRemove={onRemoveSet}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={onAddSet}
        data-testid={`add-set-${exercise.id}`}
        className="mt-3 inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-border px-3.5 text-[12px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/40 focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-[0.98]"
      >
        <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
        加一组
      </button>
    </article>
  );
}
