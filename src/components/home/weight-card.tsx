"use client";

import { Info, Pencil, Plus, Scale } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatShortDate } from "@/lib/date";
import type { UserProfile, WeightLog } from "@/lib/domain/types";

interface WeightCardProps {
  dateKey: string;
  profile: UserProfile;
  weights: WeightLog[];
  onOpen: () => void;
}

function formatDelta(delta: number): string {
  if (Math.abs(delta) < 0.05) return "与起始持平";
  const sign = delta > 0 ? "+" : "";
  return `较起始 ${sign}${delta.toFixed(1)} kg`;
}

export function WeightCard({
  dateKey,
  profile,
  weights,
  onOpen,
}: WeightCardProps) {
  const todayLog = weights.find((entry) => entry.date === dateKey) ?? null;
  const latestLog =
    weights.length > 0 ? weights[weights.length - 1] : null;

  const displayWeight =
    todayLog?.weightKg ??
    latestLog?.weightKg ??
    profile.startingWeightKg;

  const label = todayLog
    ? "今日体重"
    : latestLog
      ? `最近记录 · ${formatShortDate(latestLog.date)}`
      : "起始体重";

  const delta = Math.round(
    (displayWeight - profile.startingWeightKg) * 10,
  ) / 10;

  return (
    <section
      aria-labelledby="weight-heading"
      className="paper-card rounded-card p-5"
    >
      <div className="flex items-start gap-3.5">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-[16px] bg-accent text-primary"
        >
          <Scale className="size-[19px]" strokeWidth={1.75} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2
              id="weight-heading"
              className="pt-1 text-[13px] leading-tight font-medium text-ink-soft"
            >
              {label}
            </h2>
            <Button
              type="button"
              size="sm"
              variant={todayLog ? "secondary" : "soft"}
              onClick={onOpen}
              data-testid="weight-trigger"
              className="h-9 shrink-0 gap-1 px-3.5 text-[12px]"
            >
              {todayLog ? (
                <Pencil className="size-3.5" aria-hidden="true" />
              ) : (
                <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              )}
              {todayLog ? "修改" : "记录今日"}
            </Button>
          </div>

          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
            <span
              data-testid="weight-display"
              className="text-[32px] leading-none font-semibold tracking-[-0.035em] text-foreground tabular"
            >
              {displayWeight.toFixed(1)}
            </span>
            <span className="text-[13px] font-medium text-ink-soft">kg</span>
            <span
              data-testid="weight-delta"
              className="ml-0.5 inline-flex translate-y-[-2px] items-center rounded-full bg-study-wash px-2 py-1 text-[10.5px] leading-none font-medium text-study tabular"
            >
              {formatDelta(delta)}
            </span>
          </div>

          <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
            身高 {profile.heightCm} cm · 目标 {profile.targetWeightMinKg}–
            {profile.targetWeightMaxKg} kg
          </p>
        </div>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
        <Info
          className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
          aria-hidden="true"
        />
        体重每天都会有一点波动，看一周的平均趋势更有意义。
      </p>
    </section>
  );
}
