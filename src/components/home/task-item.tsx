"use client";

import {
  CalendarClock,
  Check,
  Minus,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  SkipForward,
  Trash2,
} from "lucide-react";

import { CATEGORY_META } from "@/lib/domain/defaults";
import type { Task } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { CATEGORY_VISUAL } from "./presentation";

interface TaskItemProps {
  task: Task;
  onToggle: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onSkip: (taskId: string) => void;
  onRestore: (taskId: string) => void;
  onMove: (taskId: string) => void;
  onDeleteRequest: (task: Task) => void;
  /** Label for the quick-reschedule action. Defaults to "移到明天". */
  moveLabel?: string;
}

export function TaskItem({
  task,
  onToggle,
  onEdit,
  onSkip,
  onRestore,
  onMove,
  onDeleteRequest,
  moveLabel = "移到明天",
}: TaskItemProps) {
  const meta = CATEGORY_META[task.category];
  const visual = CATEGORY_VISUAL[task.category];
  const completed = task.status === "completed";
  const skipped = task.status === "skipped";
  const timeRange = `${task.startTime}–${task.endTime}`;

  return (
    <li
      data-status={task.status}
      data-category={task.category}
      className={cn(
        "relative flex items-start gap-1 rounded-[18px] px-2.5 py-3 transition-colors duration-200 sm:px-3",
        completed && "bg-study-wash/80",
        skipped && "bg-muted/35",
        !completed && !skipped && "hover:bg-[#faf8f3]",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={skipped ? "mixed" : completed}
        aria-label={
          completed
            ? `取消完成：${task.title}`
            : skipped
              ? `恢复为待办：${task.title}`
              : `完成任务：${task.title}`
        }
        onClick={() =>
          skipped ? onRestore(task.id) : onToggle(task.id)
        }
        className="group/check -mt-2.5 -ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full outline-none transition-transform active:scale-90 focus-visible:ring-[3px] focus-visible:ring-ring/35"
      >
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-[9px] border transition-all duration-200",
            completed &&
              "border-primary bg-primary text-primary-foreground shadow-[0_6px_12px_-8px_rgba(63,92,69,0.8)]",
            skipped &&
              "border-dashed border-ink-faint/55 bg-transparent text-ink-faint",
            !completed &&
              !skipped &&
              "border-[1.5px] border-ink-faint/45 bg-card group-hover/check:border-primary/65 group-hover/check:bg-study-wash",
          )}
        >
          {completed ? (
            <Check
              className="size-3.5 animate-check-pop stroke-[2.8]"
              aria-hidden="true"
            />
          ) : null}
          {skipped ? (
            <Minus className="size-3 stroke-[2.2]" aria-hidden="true" />
          ) : null}
        </span>
      </button>

      <button
        type="button"
        onClick={() => onEdit(task)}
        aria-label={`编辑任务：${task.title}`}
        className="min-w-0 flex-1 rounded-xl px-1 py-0.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
      >
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[11.5px] leading-none font-medium text-ink-soft tabular">
            {timeRange}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-1.5 py-[3px] text-[10px] leading-none font-medium",
              skipped ? "bg-muted text-ink-faint" : cn(visual.bgSoft, visual.text),
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1 rounded-full",
                skipped ? "bg-ink-faint/60" : visual.bgDot,
              )}
            />
            {meta.chipLabel}
          </span>
          {skipped ? (
            <span className="text-[10.5px] leading-none text-ink-faint">
              已跳过
            </span>
          ) : null}
          {task.source === "rescheduled" ? (
            <span className="text-[10.5px] leading-none text-ink-faint">
              改期移入
            </span>
          ) : null}
        </span>

        <span
          className={cn(
            "mt-1.5 block text-[15px] leading-snug font-medium tracking-[-0.005em]",
            completed && "text-ink-soft line-through decoration-ink-faint/45 decoration-[1.2px]",
            skipped && "text-ink-faint",
            !completed && !skipped && "text-foreground",
          )}
        >
          {task.title}
        </span>

        {task.notes ? (
          <span
            className={cn(
              "mt-1 line-clamp-2 block text-[12px] leading-[1.6]",
              skipped ? "text-ink-faint/75" : "text-muted-foreground",
            )}
          >
            {task.notes}
          </span>
        ) : null}
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`更多操作：${task.title}`}
            className="-mt-1.5 -mr-1 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary data-[state=open]:text-ink-soft"
          >
            <MoreHorizontal className="size-[18px]" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={2} className="w-[172px]">
          <DropdownMenuItem onSelect={() => onEdit(task)}>
            <Pencil aria-hidden="true" />
            编辑任务
          </DropdownMenuItem>

          {skipped ? (
            <DropdownMenuItem onSelect={() => onRestore(task.id)}>
              <RotateCcw aria-hidden="true" />
              恢复为待办
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => onSkip(task.id)}>
              <SkipForward aria-hidden="true" />
              {completed ? "标记为跳过" : "跳过这项"}
            </DropdownMenuItem>
          )}

          {!completed ? (
            <DropdownMenuItem onSelect={() => onMove(task.id)}>
              <CalendarClock aria-hidden="true" />
              {moveLabel}
            </DropdownMenuItem>
          ) : null}

          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => onDeleteRequest(task)}
          >
            <Trash2 aria-hidden="true" />
            删除任务
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
