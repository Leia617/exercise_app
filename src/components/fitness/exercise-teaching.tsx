"use client";

import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ListOrdered,
} from "lucide-react";

import type { ExerciseDefinition } from "@/lib/domain/exercise-library";
import { cn } from "@/lib/utils";

export function ExerciseTeachingContent({
  exercise,
  compact = false,
}: {
  exercise: ExerciseDefinition;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid gap-3.5",
        !compact && "sm:grid-cols-2 sm:gap-4",
      )}
    >
      <div className="rounded-2xl bg-[#faf8f3] p-3.5 sm:p-4">
        <h4 className="flex items-center gap-1.5 text-[11.5px] leading-none font-semibold text-ink-soft">
          <ListOrdered
            className="size-3.5 text-primary"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          动作步骤
        </h4>
        <ol className="mt-3 space-y-2.5">
          {exercise.steps.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-2.5 text-[12px] leading-[1.65] text-ink-soft"
            >
              <span className="mt-[1px] flex size-[18px] shrink-0 items-center justify-center rounded-full bg-card text-[10px] leading-none font-semibold text-primary tabular">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl bg-[#fbf7f0] p-3.5 sm:p-4">
        <h4 className="flex items-center gap-1.5 text-[11.5px] leading-none font-semibold text-[#786650]">
          <AlertCircle
            className="size-3.5"
            strokeWidth={1.9}
            aria-hidden="true"
          />
          常见错误
        </h4>
        <ul className="mt-3 space-y-2.5">
          {exercise.mistakes.map((mistake) => (
            <li
              key={mistake}
              className="flex items-start gap-2 text-[12px] leading-[1.65] text-ink-soft"
            >
              <span
                aria-hidden="true"
                className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[#a58a6c]"
              />
              <span>{mistake}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ExerciseTeachingToggle({
  exercise,
  testIdPrefix = "teaching",
}: {
  exercise: ExerciseDefinition;
  testIdPrefix?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3.5">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${testIdPrefix}-content-${exercise.id}`}
        data-testid={`${testIdPrefix}-toggle-${exercise.id}`}
        onClick={() => setOpen((previous) => !previous)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/55 focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-[0.98]"
      >
        <BookOpen className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
        {open ? "收起动作步骤与常见错误" : "查看动作步骤与常见错误"}
        <ChevronDown
          className={cn(
            "size-3.5 opacity-60 transition-transform",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          id={`${testIdPrefix}-content-${exercise.id}`}
          data-testid={`${testIdPrefix}-content-${exercise.id}`}
          className="mt-3.5"
        >
          <ExerciseTeachingContent exercise={exercise} />
        </div>
      ) : null}
    </div>
  );
}
