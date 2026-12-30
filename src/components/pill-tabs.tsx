"use client";

import type { KeyboardEvent } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface PillTabItem<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  count?: number | string;
}

interface PillTabsProps<T extends string> {
  items: PillTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  idPrefix: string;
  className?: string;
  /** Renders counts as quiet inline numbers instead of pills (useful for 4+ tabs on small screens). */
  plainCounts?: boolean;
}

export function PillTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  idPrefix,
  className,
  plainCounts = false,
}: PillTabsProps<T>) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const currentIndex = items.findIndex((item) => item.value === value);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex =
      (currentIndex + direction + items.length) % items.length;
    onChange(items[nextIndex].value);
    const buttons = event.currentTarget.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    );
    buttons[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        "no-scrollbar flex gap-1 overflow-x-auto rounded-[22px] border border-border bg-card/75 p-1.5",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        const Icon = item.icon;

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${item.value}`}
            aria-selected={active}
            aria-controls={`${idPrefix}-panel-${item.value}`}
            data-testid={`tab-${item.value}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex h-10 min-w-fit flex-1 items-center justify-center gap-1 rounded-2xl px-2 text-[12px] font-medium whitespace-nowrap outline-none transition-all active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/35 sm:gap-1.5 sm:px-3.5 sm:text-[13px]",
              plainCounts &&
                "max-[359px]:gap-0.5 max-[359px]:px-1 max-[359px]:text-[11.5px]",
              active
                ? "bg-primary text-primary-foreground shadow-[0_8px_18px_-12px_rgba(63,92,69,0.75)]"
                : "text-ink-soft hover:bg-secondary/65 hover:text-foreground",
            )}
          >
            {Icon ? (
              <Icon
                className="size-[15px] shrink-0"
                strokeWidth={1.95}
                aria-hidden="true"
              />
            ) : null}
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span
                className={cn(
                  "leading-none font-medium tabular",
                  plainCounts
                    ? cn(
                        "text-[10.5px] max-[359px]:text-[10px]",
                        active ? "text-primary-foreground/80" : "text-ink-faint",
                      )
                    : cn(
                        "inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px]",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-secondary text-ink-soft",
                      ),
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
