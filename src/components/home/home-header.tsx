"use client";

import { ChevronDown, Leaf } from "lucide-react";

import { formatHeaderDate, getGreeting } from "@/lib/date";
import { DAY_MODE_META } from "@/lib/domain/defaults";
import type { DayMode } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { MODE_VISUAL } from "./presentation";

interface HomeHeaderProps {
  dateKey: string;
  mode: DayMode;
  now: Date;
  onOpenMode: () => void;
}

export function HomeHeader({
  dateKey,
  mode,
  now,
  onOpenMode,
}: HomeHeaderProps) {
  const greeting = getGreeting(now);
  const modeMeta = DAY_MODE_META[mode];
  const modeVisual = MODE_VISUAL[mode];
  const ModeIcon = modeVisual.icon;

  return (
    <header className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-[13px] border border-primary/10 bg-accent text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
          >
            <Leaf className="size-[17px]" strokeWidth={1.9} />
          </span>
          <div className="flex flex-col">
            <span className="font-brand text-[18px] leading-none font-semibold tracking-[-0.01em] text-foreground">
              My Progress
            </span>
            <span className="mt-1 text-[10px] leading-none font-medium tracking-[0.16em] text-ink-faint">
              按自己的节奏
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenMode}
          data-testid="day-mode-trigger"
          aria-label={`切换今日节奏，当前为${modeMeta.label}`}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium outline-none transition-all active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
            modeVisual.chip,
          )}
        >
          <ModeIcon className="size-[15px]" strokeWidth={1.9} aria-hidden="true" />
          <span>{modeMeta.label}</span>
          <ChevronDown
            className="size-3.5 opacity-55"
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="max-w-[660px]">
        <p className="mb-2.5 flex items-center gap-2 text-[12.5px] font-medium tracking-[0.01em] text-ink-soft">
          <span
            aria-hidden="true"
            className="inline-block size-1.5 rounded-full bg-primary/75"
          />
          {formatHeaderDate(dateKey)}
        </p>
        <h1 className="text-[29px] leading-[1.2] font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
          {greeting.title}，<span className="font-medium text-ink-soft">慢慢来。</span>
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground sm:text-[14px]">
          {greeting.subtitle}
        </p>
      </div>
    </header>
  );
}
