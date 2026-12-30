"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";

import {
  EXERCISES,
  EXERCISE_CATEGORY_LABEL,
  EXERCISE_CATEGORY_ORDER,
} from "@/lib/domain/exercise-library";
import type { ExerciseCategory } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { ExerciseIllustration } from "./exercise-illustrations";
import { ExerciseTeachingContent } from "./exercise-teaching";

type Filter = "all" | ExerciseCategory;

const FILTERS: Filter[] = ["all", ...EXERCISE_CATEGORY_ORDER];

export function ExerciseLibraryView() {
  const [filter, setFilter] = useState<Filter>("all");

  const exercises =
    filter === "all"
      ? EXERCISES
      : EXERCISES.filter((exercise) => exercise.category === filter);

  return (
    <div className="space-y-6">
      <section aria-labelledby="exercise-library-heading">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="px-1">
            <h2
              id="exercise-library-heading"
              className="text-[17px] leading-tight font-semibold tracking-[-0.015em] text-foreground"
            >
              哑铃与徒手动作库
            </h2>
            <p className="mt-1.5 max-w-[560px] text-[12px] leading-relaxed text-muted-foreground">
              共 13 个适合零基础的动作。每个动作都有起始 / 发力图示、步骤和常见错误；训练时点开「动作步骤与常见错误」就能复习。
            </p>
          </div>

          <div
            role="group"
            aria-label="按部位筛选动作"
            className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto rounded-full bg-secondary/65 p-1"
          >
            {FILTERS.map((item) => {
              const active = filter === item;
              const count =
                item === "all"
                  ? EXERCISES.length
                  : EXERCISES.filter((exercise) => exercise.category === item)
                      .length;
              return (
                <button
                  key={item}
                  type="button"
                  data-testid={`library-filter-${item}`}
                  aria-pressed={active}
                  onClick={() => setFilter(item)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
                    active
                      ? "bg-card text-foreground shadow-[0_2px_6px_rgba(38,48,41,0.08)]"
                      : "text-ink-soft hover:text-foreground",
                  )}
                >
                  {item === "all" ? "全部" : EXERCISE_CATEGORY_LABEL[item]}
                  <span className="text-[10px] text-ink-faint tabular">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2 lg:gap-5">
          {exercises.map((exercise) => (
            <article
              key={exercise.id}
              data-testid="library-exercise-card"
              data-exercise-id={exercise.id}
              data-category={exercise.category}
              className="paper-card rounded-card p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex rounded-full bg-accent px-2.5 py-1 text-[10px] leading-none font-medium text-accent-foreground">
                    {exercise.categoryLabel}
                  </span>
                  <span className="text-[10.5px] leading-none text-ink-faint">
                    {exercise.equipment}
                  </span>
                </div>
                <span className="text-[10.5px] leading-none text-ink-faint">
                  新手起步：{exercise.defaultSetsByPhase[1]} 组 ×{" "}
                  {exercise.defaultRepsByPhase[1]}
                </span>
              </div>

              <h3 className="mt-3 text-[18px] leading-snug font-semibold tracking-[-0.015em] text-foreground">
                {exercise.name}
              </h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                主要肌群：{exercise.muscleGroups.join(" · ")}
              </p>

              <figure className="mt-3.5 rounded-[20px] border border-border/70 bg-[#fbf8f3] px-2.5 py-2.5 sm:px-4 sm:py-3">
                <ExerciseIllustration exerciseId={exercise.id} />
                <figcaption className="mt-1 flex items-center justify-center gap-1.5 text-[10.5px] leading-none text-ink-faint">
                  <BookOpen className="size-3" aria-hidden="true" />
                  左：起始姿势 · 右：发力姿势
                </figcaption>
              </figure>

              <div className="mt-4">
                <ExerciseTeachingContent exercise={exercise} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
