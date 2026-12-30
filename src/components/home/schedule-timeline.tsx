"use client";

import { useMemo } from "react";
import {
  BedDouble,
  Check,
  Coffee,
  MoonStar,
  Sunrise,
  Utensils,
  type LucideIcon,
} from "lucide-react";

import type {
  DayRecord,
  FixedBlockKind,
  UserProfile,
} from "@/lib/domain/types";
import { buildSchedule, type ScheduleItem } from "@/lib/domain/planner";
import { cn } from "@/lib/utils";

import { CATEGORY_VISUAL } from "./presentation";

const FIXED_ICONS: Record<FixedBlockKind, LucideIcon> = {
  routine: Sunrise,
  protected: Utensils,
  flex: Coffee,
  free: MoonStar,
  sleep: BedDouble,
};

const SOFT_FIXED_KINDS: FixedBlockKind[] = ["flex", "free", "sleep"];

interface ScheduleTimelineProps {
  day: DayRecord;
  profile: UserProfile;
  now: Date;
}

function ScheduleRow({
  item,
  isFirst,
  isLast,
  isOnly,
}: {
  item: ScheduleItem;
  isFirst: boolean;
  isLast: boolean;
  isOnly: boolean;
}) {
  const isTask = item.kind === "task";
  const completed = item.status === "completed";
  const visual = item.category ? CATEGORY_VISUAL[item.category] : null;
  const fixedKind = !isTask ? (item.kind as FixedBlockKind) : null;
  const FixedIcon = fixedKind ? FIXED_ICONS[fixedKind] : null;
  const isSoftFixed = fixedKind ? SOFT_FIXED_KINDS.includes(fixedKind) : false;

  return (
    <li className="grid grid-cols-[62px_18px_minmax(0,1fr)] gap-x-2.5 px-2.5 py-2.5 sm:grid-cols-[80px_18px_minmax(0,1fr)] sm:gap-x-3 sm:px-3">
      <p className="pt-px text-[10.5px] leading-4 font-medium whitespace-nowrap text-ink-soft tabular sm:text-[11.5px]">
        {item.startTime}–{item.endTime}
      </p>

      <div className="relative flex justify-center">
        {!isOnly ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute left-1/2 w-px -translate-x-1/2 bg-line-soft",
              isFirst ? "top-3" : "top-0",
              isLast ? "bottom-[calc(100%-0.75rem)]" : "bottom-0",
            )}
          />
        ) : null}

        {isTask && visual ? (
          <span
            aria-hidden="true"
            className={cn(
              "relative z-10 mt-1 flex size-4 items-center justify-center rounded-full ring-2 ring-card",
              visual.bgSoft,
              visual.text,
              item.isNow && "shadow-[0_0_0_3px_rgba(95,123,100,0.14)]",
            )}
          >
            {completed ? (
              <Check className="size-2.5 stroke-[2.7]" />
            ) : (
              <span className={cn("size-1.5 rounded-full", visual.bgDot)} />
            )}
          </span>
        ) : FixedIcon ? (
          <span
            aria-hidden="true"
            className="relative z-10 mt-1 flex size-4 items-center justify-center rounded-full bg-secondary text-ink-soft ring-2 ring-card"
          >
            <FixedIcon className="size-2.5" strokeWidth={1.9} />
          </span>
        ) : null}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p
            className={cn(
              "text-[13.5px] leading-snug font-medium tracking-[-0.005em]",
              completed && "text-ink-soft line-through decoration-ink-faint/40",
              !completed && isSoftFixed && "text-ink-soft",
              !completed && !isSoftFixed && "text-foreground",
            )}
          >
            {item.title}
          </p>

          {item.isNow ? (
            <span className="inline-flex items-center rounded-full bg-primary px-2 py-[3px] text-[9.5px] leading-none font-medium text-primary-foreground">
              现在
            </span>
          ) : null}

          {fixedKind === "protected" ? (
            <span className="rounded-full bg-secondary px-2 py-[3px] text-[9.5px] leading-none font-medium text-ink-soft">
              不排任务
            </span>
          ) : null}

          {fixedKind === "free" ? (
            <span className="rounded-full bg-secondary px-2 py-[3px] text-[9.5px] leading-none font-medium text-ink-soft">
              自由
            </span>
          ) : null}

          {completed ? (
            <span className="text-[10px] leading-none font-medium text-primary">
              已完成
            </span>
          ) : null}
        </div>

        {item.detail ? (
          <p className="mt-0.5 line-clamp-1 text-[11.5px] leading-[1.6] text-muted-foreground">
            {item.detail}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function ScheduleTimeline({
  day,
  profile,
  now,
}: ScheduleTimelineProps) {
  const items = useMemo(
    () => buildSchedule(day, profile, now),
    [day, profile, now],
  );

  return (
    <div className="paper-card rounded-card p-1.5 sm:p-2.5">
      <ol aria-label="今日时间安排" className="flex flex-col">
        {items.map((item, index) => (
          <ScheduleRow
            key={item.id}
            item={item}
            isFirst={index === 0}
            isLast={index === items.length - 1}
            isOnly={items.length === 1}
          />
        ))}
      </ol>
      <p className="px-4 pt-1 pb-3 text-[11px] leading-relaxed text-ink-faint">
        空白的时间不用填满，留一点给自己。
      </p>
    </div>
  );
}
