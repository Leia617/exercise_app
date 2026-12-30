import {
  BookOpen,
  Briefcase,
  CloudSun,
  Dumbbell,
  MoonStar,
  Sun,
  type LucideIcon,
} from "lucide-react";

import type { Category, DayMode } from "@/lib/domain/types";

export interface CategoryVisual {
  icon: LucideIcon;
  text: string;
  textSoft: string;
  bgSoft: string;
  bgWash: string;
  bgBar: string;
  bgDot: string;
  border: string;
}

export const CATEGORY_VISUAL: Record<Category, CategoryVisual> = {
  study: {
    icon: BookOpen,
    text: "text-study",
    textSoft: "text-study/80",
    bgSoft: "bg-study-soft",
    bgWash: "bg-study-wash",
    bgBar: "bg-study",
    bgDot: "bg-study",
    border: "border-study/25",
  },
  career: {
    icon: Briefcase,
    text: "text-career",
    textSoft: "text-career/80",
    bgSoft: "bg-career-soft",
    bgWash: "bg-career-wash",
    bgBar: "bg-career",
    bgDot: "bg-career",
    border: "border-career/25",
  },
  fitness: {
    icon: Dumbbell,
    text: "text-fitness",
    textSoft: "text-fitness/80",
    bgSoft: "bg-fitness-soft",
    bgWash: "bg-fitness-wash",
    bgBar: "bg-fitness",
    bgDot: "bg-fitness",
    border: "border-fitness/25",
  },
};

export interface ModeVisual {
  icon: LucideIcon;
  chip: string;
}

export const MODE_VISUAL: Record<DayMode, ModeVisual> = {
  standard: {
    icon: Sun,
    chip: "bg-accent text-accent-foreground hover:bg-study-soft",
  },
  light: {
    icon: CloudSun,
    chip: "bg-[#f1eadf] text-[#776651] hover:bg-[#ebe1d3]",
  },
  rest: {
    icon: MoonStar,
    chip: "bg-secondary text-ink-soft hover:bg-[#e5e0d5]",
  },
};
