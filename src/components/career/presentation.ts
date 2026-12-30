import type { JobStatus } from "@/lib/domain/types";
import type { DeadlineTone } from "@/lib/domain/career";

export interface JobStatusVisual {
  soft: string;
  text: string;
  dot: string;
  column: string;
}

export const JOB_STATUS_VISUAL: Record<JobStatus, JobStatusVisual> = {
  screening: {
    soft: "bg-secondary",
    text: "text-ink-soft",
    dot: "bg-ink-faint/60",
    column: "bg-card/65",
  },
  preparing: {
    soft: "bg-[#f1eadf]",
    text: "text-[#776651]",
    dot: "bg-[#a58a6c]",
    column: "bg-[#fbf8f3]",
  },
  applied: {
    soft: "bg-career-soft",
    text: "text-career",
    dot: "bg-career",
    column: "bg-[#f7fafb]",
  },
  written: {
    soft: "bg-[#e6edf2]",
    text: "text-[#496477]",
    dot: "bg-[#5f7b8e]",
    column: "bg-[#f7f9fb]",
  },
  interview: {
    soft: "bg-fitness-soft",
    text: "text-fitness",
    dot: "bg-fitness",
    column: "bg-[#fdfaf6]",
  },
  offer_pending: {
    soft: "bg-study-soft",
    text: "text-study",
    dot: "bg-study",
    column: "bg-[#f8fbf6]",
  },
  offered: {
    soft: "bg-[#dce9d6]",
    text: "text-[#3f6047]",
    dot: "bg-[#4f7056]",
    column: "bg-[#f5faf2]",
  },
  closed: {
    soft: "bg-muted",
    text: "text-ink-faint",
    dot: "bg-ink-faint/50",
    column: "bg-[#f9f8f5]",
  },
};

export const DEADLINE_VISUAL: Record<
  DeadlineTone,
  { chip: string }
> = {
  none: { chip: "" },
  normal: { chip: "bg-[#f8f6f1] text-ink-soft" },
  soon: { chip: "bg-[#f8efdc] text-[#7a5a21]" },
  expired: { chip: "bg-secondary text-ink-faint" },
};
