"use client";

import { Leaf, MoonStar, Plus, X, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CATEGORY_META } from "@/lib/domain/defaults";
import { countTasks, sortTasks } from "@/lib/domain/planner";
import type { Category, DayMode, Task } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { CATEGORY_VISUAL } from "./presentation";
import { SectionHeading } from "./section-heading";
import { TaskItem } from "./task-item";

interface TaskListProps {
  tasks: Task[];
  mode: DayMode;
  categoryFilter: Category | null;
  onClearFilter: () => void;
  onAdd: () => void;
  onToggle: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onSkip: (taskId: string) => void;
  onRestore: (taskId: string) => void;
  onMove: (taskId: string) => void;
  onDeleteRequest: (task: Task) => void;
}

interface EmptyStateProps {
  icon: LucideIcon;
  iconClassName: string;
  title: string;
  body: string;
  primaryAction?: { label: string; onClick: () => void; testId?: string };
  secondaryAction?: { label: string; onClick: () => void; testId?: string };
}

function TaskEmptyState({
  icon: Icon,
  iconClassName,
  title,
  body,
  primaryAction,
  secondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-5 py-9 text-center">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-12 items-center justify-center rounded-full",
          iconClassName,
        )}
      >
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <p className="mt-3.5 text-[15px] font-medium text-foreground">{title}</p>
      <p className="mt-1.5 max-w-[260px] text-[12.5px] leading-relaxed text-muted-foreground">
        {body}
      </p>
      {primaryAction || secondaryAction ? (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {primaryAction ? (
            <Button
              type="button"
              size="sm"
              variant="soft"
              onClick={primaryAction.onClick}
              data-testid={primaryAction.testId}
              className="h-9 px-4 text-[12.5px]"
            >
              {primaryAction.label}
            </Button>
          ) : null}
          {secondaryAction ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={secondaryAction.onClick}
              data-testid={secondaryAction.testId}
              className="h-9 px-3 text-[12.5px] text-ink-soft"
            >
              {secondaryAction.label}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function TaskList({
  tasks,
  mode,
  categoryFilter,
  onClearFilter,
  onAdd,
  onToggle,
  onEdit,
  onSkip,
  onRestore,
  onMove,
  onDeleteRequest,
}: TaskListProps) {
  const sortedAll = sortTasks(tasks);
  const visibleTasks = categoryFilter
    ? sortedAll.filter((task) => task.category === categoryFilter)
    : sortedAll;
  const counts = countTasks(visibleTasks);

  const metaText =
    counts.active > 0
      ? `已完成 ${counts.completed} / ${counts.active}${counts.skipped > 0 ? ` · 已跳过 ${counts.skipped}` : ""}`
      : counts.skipped > 0
        ? `已跳过 ${counts.skipped} 项`
        : "还没有任务";

  return (
    <section
      id="today-tasks"
      aria-labelledby="tasks-heading"
      className="scroll-mt-5"
    >
      <SectionHeading
        id="tasks-heading"
        title="今日任务"
        meta={metaText}
        metaTestId="task-progress"
        action={
          <div className="flex items-center gap-1.5">
            {categoryFilter ? (
              <button
                type="button"
                onClick={onClearFilter}
                data-testid="clear-category-filter"
                aria-label={`取消${CATEGORY_META[categoryFilter].label}筛选`}
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium outline-none transition-colors active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/35",
                  CATEGORY_VISUAL[categoryFilter].bgSoft,
                  CATEGORY_VISUAL[categoryFilter].text,
                )}
              >
                {CATEGORY_META[categoryFilter].chipLabel}
                <X className="size-3" strokeWidth={2.2} aria-hidden="true" />
              </button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAdd}
              data-testid="add-task-button"
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              添加
            </Button>
          </div>
        }
      />

      <div className="paper-card rounded-card p-2 sm:p-2.5">
        {visibleTasks.length > 0 ? (
          <ul aria-label="今日任务清单" className="flex flex-col gap-0.5">
            {visibleTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggle}
                onEdit={onEdit}
                onSkip={onSkip}
                onRestore={onRestore}
                onMove={onMove}
                onDeleteRequest={onDeleteRequest}
              />
            ))}
          </ul>
        ) : categoryFilter ? (
          <TaskEmptyState
            icon={CATEGORY_VISUAL[categoryFilter].icon}
            iconClassName={cn(
              CATEGORY_VISUAL[categoryFilter].bgSoft,
              CATEGORY_VISUAL[categoryFilter].text,
            )}
            title={`今天没有${CATEGORY_META[categoryFilter].chipLabel}任务`}
            body="可以给这个方向加一件小事，或者取消筛选，看看今天的其他安排。"
            primaryAction={{
              label: `添加${CATEGORY_META[categoryFilter].chipLabel}任务`,
              onClick: onAdd,
              testId: "empty-add-task",
            }}
            secondaryAction={{
              label: "取消筛选",
              onClick: onClearFilter,
              testId: "empty-clear-filter",
            }}
          />
        ) : mode === "rest" ? (
          <TaskEmptyState
            icon={MoonStar}
            iconClassName="bg-secondary text-ink-soft"
            title="今天是休息日"
            body="没有要完成的任务。把时间留给吃饭、睡觉和喜欢的事，明天再说。"
            secondaryAction={{
              label: "还是想记一件小事",
              onClick: onAdd,
              testId: "rest-add-task",
            }}
          />
        ) : (
          <TaskEmptyState
            icon={Leaf}
            iconClassName="bg-accent text-primary"
            title="今天没有安排任务"
            body="空着也很好。想加一件小事的时候，再把它写下来。"
            primaryAction={{
              label: "添加一件小事",
              onClick: onAdd,
              testId: "empty-add-task",
            }}
          />
        )}
      </div>
    </section>
  );
}
