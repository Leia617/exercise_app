"use client";

import { Leaf } from "lucide-react";

import { CATEGORY_META, DAY_MODE_META } from "@/lib/domain/defaults";
import {
  countTasks,
  getCategoryProgress,
  getDayEncouragement,
  getFitnessDayKind,
  type CategoryProgress,
} from "@/lib/domain/planner";
import {
  CATEGORIES,
  type Category,
  type DayMode,
  type Task,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { CATEGORY_VISUAL } from "./presentation";
import { SectionHeading } from "./section-heading";

interface GoalCardsProps {
  tasks: Task[];
  mode: DayMode;
  activeCategory: Category | null;
  onSelectCategory: (category: Category) => void;
}

function getStatusLabel(
  progress: CategoryProgress,
  category: Category,
  tasks: Task[],
): string {
  if (
    category === "fitness" &&
    (progress.state === "not-started" || progress.state === "in-progress")
  ) {
    const fitnessKind = getFitnessDayKind(tasks);
    if (fitnessKind === "training") return "训练日";
    if (fitnessKind === "recovery") return "恢复日";
  }

  switch (progress.state) {
    case "rest":
      return "休息日";
    case "empty":
      return category === "fitness" ? "恢复日" : "留白";
    case "done":
      return "已完成";
    case "in-progress":
      return "进行中";
    case "let-go":
      return "已放下";
    default:
      return "待开始";
  }
}

function getCountLabel(progress: CategoryProgress): string {
  if (progress.active > 0) {
    return `${progress.completed}/${progress.active}`;
  }
  if (progress.total > 0) {
    return "已跳过";
  }
  return "—";
}

function getAriaLabel(
  progress: CategoryProgress,
  category: Category,
  active: boolean,
  tasks: Task[],
): string {
  const base = CATEGORY_META[category].ariaLabel;
  const status = getStatusLabel(progress, category, tasks);
  const filterHint = active ? "，已筛选，点击取消" : "，点击筛选今日任务";

  if (progress.active > 0) {
    return `${base}：${status}，已完成 ${progress.completed} 项，共 ${progress.active} 项${filterHint}`;
  }
  return `${base}：${status}${filterHint}`;
}

export function GoalCards({
  tasks,
  mode,
  activeCategory,
  onSelectCategory,
}: GoalCardsProps) {
  const counts = countTasks(tasks);
  const encouragement = getDayEncouragement(counts, mode);

  const overallMeta =
    counts.active > 0
      ? `已完成 ${counts.completed} / ${counts.active}`
      : counts.total > 0
        ? "今天没有待办"
        : mode === "rest"
          ? "今天休息"
          : "还没有任务";

  return (
    <section aria-labelledby="goals-heading">
      <SectionHeading
        id="goals-heading"
        title="今日三大目标"
        meta={overallMeta}
        metaTestId="overall-progress"
      />

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        {CATEGORIES.map((category) => {
          const meta = CATEGORY_META[category];
          const visual = CATEGORY_VISUAL[category];
          const Icon = visual.icon;
          const progress = getCategoryProgress(tasks, category, mode);
          const active = activeCategory === category;
          const statusLabel = getStatusLabel(progress, category, tasks);
          const countLabel = getCountLabel(progress);

          return (
            <button
              key={category}
              type="button"
              data-testid={`goal-card-${category}`}
              aria-pressed={active}
              aria-label={getAriaLabel(progress, category, active, tasks)}
              onClick={() => onSelectCategory(category)}
              className={cn(
                "group relative flex min-h-[136px] flex-col justify-between rounded-[22px] border p-3 text-left outline-none transition-all duration-200 active:scale-[0.985] focus-visible:ring-[3px] focus-visible:ring-ring/35 sm:min-h-[148px] sm:rounded-[24px] sm:p-4",
                visual.bgWash,
                active
                  ? "-translate-y-0.5 border-transparent shadow-card ring-2 ring-primary/40"
                  : "border-white/70 hover:-translate-y-0.5 hover:shadow-card sm:border-border/55",
              )}
            >
              <div className="flex items-start justify-between gap-1">
                <span
                  className={cn(
                    "flex size-8 items-center justify-center rounded-[12px] sm:size-9 sm:rounded-[13px]",
                    visual.bgSoft,
                    visual.text,
                  )}
                >
                  <Icon
                    className="size-[17px] sm:size-[18px]"
                    strokeWidth={1.9}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className={cn(
                    "mt-0.5 text-[10.5px] leading-none font-medium whitespace-nowrap sm:text-[11px]",
                    visual.textSoft,
                  )}
                >
                  {statusLabel}
                </span>
              </div>

              <div className="mt-3.5">
                <h3 className="text-[14px] leading-tight font-semibold tracking-[-0.015em] text-foreground sm:text-[15px]">
                  {meta.label}
                </h3>
                <p className="mt-1 truncate text-[10px] leading-none tracking-[-0.01em] text-ink-soft/80 max-[359px]:hidden sm:text-[10.5px]">
                  {meta.caption}
                </p>

                <div className="mt-3 flex items-center gap-2">
                  <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/70 dark:bg-black/20">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-500 ease-out",
                        visual.bgBar,
                      )}
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                  <span className="min-w-[28px] text-right text-[10.5px] leading-none font-medium text-ink-soft tabular sm:text-[11px]">
                    {countLabel}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p
        data-testid="encouragement"
        className="mt-3.5 flex items-start gap-1.5 px-1 text-[12px] leading-relaxed text-ink-soft"
      >
        <Leaf
          className="mt-[3px] size-3.5 shrink-0 text-primary/75"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <span>
          {encouragement}
          {mode !== "standard" ? (
            <span className="text-ink-faint">
              {" "}
              · {DAY_MODE_META[mode].title}
            </span>
          ) : null}
        </span>
      </p>
    </section>
  );
}
