import { timeToMinutes } from "@/lib/date";

import {
  CATEGORIES,
  type Category,
  type Task,
  type TaskDraft,
  type UserProfile,
} from "./types";

export interface TaskValidationResult {
  ok: boolean;
  errors: Partial<Record<"title" | "category" | "time" | "notes", string>>;
  hints: string[];
  value: TaskDraft;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function rangesOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && endA > startB;
}

export function validateTaskDraft(
  draft: TaskDraft,
  profile: UserProfile,
  existingTasks: Task[] = [],
  editingTaskId?: string,
): TaskValidationResult {
  const value: TaskDraft = {
    title: draft.title.trim(),
    category: draft.category,
    startTime: draft.startTime,
    endTime: draft.endTime,
    notes: draft.notes.trim(),
  };

  const errors: TaskValidationResult["errors"] = {};
  const hints: string[] = [];

  if (!value.title) {
    errors.title = "给这件小事起个名字吧。";
  } else if (value.title.length > 40) {
    errors.title = "任务名称请控制在 40 个字以内。";
  }

  if (!CATEGORIES.includes(value.category as Category)) {
    errors.category = "请选择一个任务类别。";
  }

  if (value.notes.length > 160) {
    errors.notes = "备注请控制在 160 个字以内。";
  }

  const validTimeFormat =
    TIME_PATTERN.test(value.startTime) && TIME_PATTERN.test(value.endTime);

  if (!validTimeFormat) {
    errors.time = "请填写完整的开始和结束时间。";
  } else {
    const start = timeToMinutes(value.startTime);
    const end = timeToMinutes(value.endTime);
    const lunchStart = timeToMinutes(profile.dailyRhythm.protectedLunch.startTime);
    const lunchEnd = timeToMinutes(profile.dailyRhythm.protectedLunch.endTime);
    const freeStart = timeToMinutes(profile.dailyRhythm.freeTimeStart);

    if (end <= start) {
      errors.time = "结束时间需要晚于开始时间。";
    } else if (rangesOverlap(start, end, lunchStart, lunchEnd)) {
      errors.time = `${profile.dailyRhythm.protectedLunch.startTime}–${profile.dailyRhythm.protectedLunch.endTime} 是午餐与休息时间，请换一个时间。`;
    } else {
      if (value.category !== "fitness" && end > freeStart) {
        hints.push(
          `${profile.dailyRhythm.freeTimeStart} 后是自由时间，这个任务会被视为你主动安排的计划。`,
        );
      }

      const overlap = existingTasks.find(
        (task) =>
          task.id !== editingTaskId &&
          task.status !== "skipped" &&
          rangesOverlap(
            start,
            end,
            timeToMinutes(task.startTime),
            timeToMinutes(task.endTime),
          ),
      );
      if (overlap) {
        hints.push(`这个时间和「${overlap.title}」重叠，仍然可以保存。`);
      }
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    hints,
    value,
  };
}

export interface WeightValidationResult {
  weightKg?: number;
  error?: string;
}

export function parseWeightInput(raw: string): WeightValidationResult {
  const normalized = raw.trim().replace(",", ".");

  if (!normalized) {
    return { error: "请输入今天的体重。" };
  }
  if (!/^\d{2,3}(\.\d)?$/.test(normalized)) {
    return { error: "请输入 30–200 kg 之间的数字，最多一位小数。" };
  }

  const weightKg = Number(normalized);
  if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 200) {
    return { error: "请输入 30–200 kg 之间的数字，最多一位小数。" };
  }

  return { weightKg: Math.round(weightKg * 10) / 10 };
}
