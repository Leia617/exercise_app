import { Dumbbell, Leaf, MoonStar, type LucideIcon } from "lucide-react";

import type { FitnessPhase } from "@/lib/domain/program";
import type { WorkoutDayType } from "@/lib/domain/types";

export interface PhaseVisual {
  soft: string;
  text: string;
  dot: string;
  bar: string;
  border: string;
}

export const FITNESS_PHASE_VISUAL: Record<FitnessPhase, PhaseVisual> = {
  1: {
    soft: "bg-study-soft",
    text: "text-study",
    dot: "bg-study",
    bar: "bg-study",
    border: "border-study/25",
  },
  2: {
    soft: "bg-career-soft",
    text: "text-career",
    dot: "bg-career",
    bar: "bg-career",
    border: "border-career/25",
  },
  3: {
    soft: "bg-fitness-soft",
    text: "text-fitness",
    dot: "bg-fitness",
    bar: "bg-fitness",
    border: "border-fitness/25",
  },
};

export interface DayTypeVisual {
  icon: LucideIcon;
  shortLabel: string;
  badge: string;
  tile: string;
  tileSelected: string;
  iconTile: string;
  text: string;
  soft: string;
  dot: string;
  bar: string;
  border: string;
}

export const DAY_TYPE_VISUAL: Record<WorkoutDayType, DayTypeVisual> = {
  training: {
    icon: Dumbbell,
    shortLabel: "力量",
    badge: "bg-fitness-soft text-fitness",
    tile: "border-fitness/20 bg-fitness-wash",
    tileSelected: "ring-2 ring-fitness/45",
    iconTile: "bg-fitness-soft text-fitness",
    text: "text-fitness",
    soft: "bg-fitness-soft",
    dot: "bg-fitness",
    bar: "bg-fitness",
    border: "border-fitness/25",
  },
  recovery: {
    icon: Leaf,
    shortLabel: "恢复",
    badge: "bg-study-soft text-study",
    tile: "border-study/20 bg-study-wash",
    tileSelected: "ring-2 ring-study/45",
    iconTile: "bg-study-soft text-study",
    text: "text-study",
    soft: "bg-study-soft",
    dot: "bg-study",
    bar: "bg-study",
    border: "border-study/25",
  },
  rest: {
    icon: MoonStar,
    shortLabel: "休息",
    badge: "bg-secondary text-ink-soft",
    tile: "border-border bg-[#f8f6f1]",
    tileSelected: "ring-2 ring-ink-faint/35",
    iconTile: "bg-secondary text-ink-soft",
    text: "text-ink-soft",
    soft: "bg-secondary",
    dot: "bg-ink-faint/50",
    bar: "bg-ink-faint/50",
    border: "border-border",
  },
};
