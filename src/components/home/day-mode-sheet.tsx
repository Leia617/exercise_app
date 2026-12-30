"use client";

import { useEffect, useState } from "react";
import {
  CloudSun,
  Info,
  MoonStar,
  Sun,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { DAY_MODE_META, DAY_MODE_ORDER } from "@/lib/domain/defaults";
import type { DayMode } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

const MODE_ICONS: Record<DayMode, LucideIcon> = {
  standard: Sun,
  light: CloudSun,
  rest: MoonStar,
};

interface DayModeSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentMode: DayMode;
  onRequestSwitch: (mode: DayMode) => void;
}

export function DayModeSheet({
  open,
  onOpenChange,
  currentMode,
  onRequestSwitch,
}: DayModeSheetProps) {
  const [selectedMode, setSelectedMode] = useState<DayMode>(currentMode);

  useEffect(() => {
    if (open) {
      setSelectedMode(currentMode);
    }
  }, [open, currentMode]);

  const canApply = selectedMode !== currentMode;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[520px]">
        <SheetHeader className="pr-14">
          <SheetTitle>选择今天的节奏</SheetTitle>
          <SheetDescription>
            节奏可以随时调整，不必每天都一样。状态一般的时候，轻一点也算前进。
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-5">
          <div
            role="radiogroup"
            aria-label="今日节奏"
            className="space-y-2.5"
          >
            {DAY_MODE_ORDER.map((mode) => {
              const meta = DAY_MODE_META[mode];
              const Icon = MODE_ICONS[mode];
              const selected = selectedMode === mode;
              const isCurrent = mode === currentMode;

              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-testid={`mode-option-${mode}`}
                  onClick={() => setSelectedMode(mode)}
                  className={cn(
                    "flex w-full items-start gap-3.5 rounded-[22px] border p-4 text-left outline-none transition-all duration-200 active:scale-[0.99] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                    selected
                      ? "border-primary/40 bg-accent/55 ring-[3px] ring-primary/10"
                      : "border-border bg-card hover:bg-secondary/35",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-full transition-colors",
                      selected
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-ink-soft",
                    )}
                  >
                    <Icon
                      className="size-[18px]"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
                        {meta.title}
                      </span>
                      {isCurrent ? (
                        <span className="rounded-full bg-card/80 px-2 py-0.5 text-[10px] leading-none font-medium text-ink-soft">
                          当前
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1.5 block text-[12.5px] leading-relaxed text-muted-foreground">
                      {meta.description}
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
                      selected
                        ? "border-primary bg-primary"
                        : "border-ink-faint/40 bg-card",
                    )}
                  >
                    {selected ? (
                      <span className="size-1.5 rounded-full bg-primary-foreground" />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft">
            <Info
              className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
              aria-hidden="true"
            />
            <p>
              切换节奏时，会自动重排今天的自动任务；你手动添加或改期的任务会保留。
            </p>
          </div>
        </div>

        <SheetFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            className="h-12 w-full sm:h-11 sm:w-auto"
          >
            先不切换
          </Button>
          <Button
            type="button"
            disabled={!canApply}
            onClick={() => onRequestSwitch(selectedMode)}
            data-testid="mode-apply-button"
            className="h-12 w-full sm:h-11 sm:min-w-[142px] sm:w-auto"
          >
            {canApply
              ? `切换到${DAY_MODE_META[selectedMode].label}`
              : "保持当前节奏"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
