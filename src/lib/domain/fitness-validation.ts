import { getExerciseById } from "./exercise-library";
import {
  EXERCISE_CATEGORIES,
  WORKOUT_DAY_TYPES,
  WORKOUT_FOCUSES,
  type ExerciseCategory,
  type FoodDraft,
  type NutritionTargets,
  type WorkoutDayType,
  type WorkoutFocus,
  type WorkoutPlanDraft,
} from "./types";

export interface WorkoutPlanValidationResult {
  ok: boolean;
  errors: Partial<
    Record<"dayType" | "focus" | "title" | "exercises" | "recoveryItems", string>
  >;
  value: WorkoutPlanDraft;
}

export function validateWorkoutPlanDraft(
  draft: WorkoutPlanDraft,
): WorkoutPlanValidationResult {
  const errors: WorkoutPlanValidationResult["errors"] = {};
  const dayType = WORKOUT_DAY_TYPES.includes(draft.dayType as WorkoutDayType)
    ? draft.dayType
    : "training";
  const title = draft.title.trim();

  const cleaned: WorkoutPlanDraft = {
    dayType,
    focus: null,
    title,
    exercises: [],
    recoveryItems: [],
  };

  if (!WORKOUT_DAY_TYPES.includes(draft.dayType as WorkoutDayType)) {
    errors.dayType = "请选择这一天的类型。";
  }

  if (dayType === "rest") {
    cleaned.title = "休息日";
    return { ok: Object.keys(errors).length === 0, errors, value: cleaned };
  }

  if (!title) {
    errors.title = "给这一天的安排起个名字吧。";
  } else if (title.length > 40) {
    errors.title = "名称请控制在 40 个字以内。";
  }

  if (dayType === "recovery") {
    const seen = new Set<string>();
    const items: string[] = [];
    for (const raw of draft.recoveryItems) {
      const item = raw.trim();
      if (!item) continue;
      if (item.length > 40) {
        errors.recoveryItems = "每一项恢复活动请控制在 40 个字以内。";
        break;
      }
      if (!seen.has(item)) {
        seen.add(item);
        items.push(item);
      }
    }
    if (items.length === 0) {
      errors.recoveryItems = "至少保留一项恢复活动，散步或拉伸都可以。";
    } else if (items.length > 8) {
      errors.recoveryItems = "恢复活动最多保留 8 项，轻松一点就好。";
    }
    cleaned.recoveryItems = items;
    return { ok: Object.keys(errors).length === 0, errors, value: cleaned };
  }

  // Training day
  if (
    !draft.focus ||
    !WORKOUT_FOCUSES.includes(draft.focus as WorkoutFocus)
  ) {
    errors.focus = "请选择训练重点。";
  } else {
    cleaned.focus = draft.focus;
  }

  if (draft.exercises.length === 0) {
    errors.exercises = "至少保留一个训练动作。";
  } else if (draft.exercises.length > 12) {
    errors.exercises = "一天最多安排 12 个动作，少而稳定更容易坚持。";
  } else {
    const seen = new Set<string>();
    const cleanedExercises: WorkoutPlanDraft["exercises"] = [];
    for (const item of draft.exercises) {
      const definition = getExerciseById(item.exerciseId);
      if (!definition) {
        errors.exercises = "计划里有无法识别的动作，请移除后重新添加。";
        break;
      }
      if (seen.has(item.exerciseId)) {
        errors.exercises = `「${definition.name}」重复了，请只保留一个。`;
        break;
      }
      seen.add(item.exerciseId);

      const sets = Math.round(Number(item.targetSets));
      if (!Number.isFinite(sets) || sets < 1 || sets > 8) {
        errors.exercises = `「${definition.name}」的目标组数需要在 1–8 组之间。`;
        break;
      }
      const reps = item.targetReps.trim();
      if (!reps) {
        errors.exercises = `请填写「${definition.name}」的目标次数。`;
        break;
      }
      if (reps.length > 16) {
        errors.exercises = `「${definition.name}」的目标次数请控制在 16 个字以内。`;
        break;
      }
      cleanedExercises.push({
        exerciseId: item.exerciseId,
        targetSets: sets,
        targetReps: reps,
      });
    }
    cleaned.exercises = cleanedExercises;
  }

  return { ok: Object.keys(errors).length === 0, errors, value: cleaned };
}

/* ----------------------------- Food & nutrition ----------------------------- */

export interface FoodFormValues {
  name: string;
  servingLabel: string;
  calories: string;
  protein: string;
  fat: string;
  carbs: string;
  isFavorite: boolean;
}

export interface FoodValidationResult {
  ok: boolean;
  errors: Partial<
    Record<"name" | "servingLabel" | "calories" | "protein" | "fat" | "carbs", string>
  >;
  value: FoodDraft;
}

const DECIMAL_ONE_PATTERN = /^\d{1,4}(\.\d)?$/;

export function validateFoodForm(values: FoodFormValues): FoodValidationResult {
  const errors: FoodValidationResult["errors"] = {};
  const name = values.name.trim();
  const servingLabel = values.servingLabel.trim();

  if (!name) {
    errors.name = "请输入食物名称。";
  } else if (name.length > 30) {
    errors.name = "食物名称请控制在 30 个字以内。";
  }

  if (!servingLabel) {
    errors.servingLabel = "请填写食用分量，例如「250 ml」或「1 个中等」。";
  } else if (servingLabel.length > 30) {
    errors.servingLabel = "分量描述请控制在 30 个字以内。";
  }

  const parse = (
    raw: string,
    max: number,
    field: "calories" | "protein" | "fat" | "carbs",
    label: string,
  ): number => {
    const trimmed = raw.trim().replace(",", ".");
    if (!trimmed) {
      errors[field] = `请填写${label}，没有可以写 0。`;
      return 0;
    }
    if (!DECIMAL_ONE_PATTERN.test(trimmed)) {
      errors[field] = `${label}请填写数字，最多一位小数。`;
      return 0;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > max) {
      errors[field] = `${label}请填写 0–${max} 之间的数字。`;
      return 0;
    }
    return Math.round(parsed * 10) / 10;
  };

  const calories = parse(values.calories, 3000, "calories", "热量");
  const protein = parse(values.protein, 300, "protein", "蛋白质");
  const fat = parse(values.fat, 300, "fat", "脂肪");
  const carbs = parse(values.carbs, 500, "carbs", "碳水");

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: {
      name,
      servingLabel,
      calories,
      protein,
      fat,
      carbs,
      isFavorite: values.isFavorite,
    },
  };
}

export function validateServingsInput(raw: string): {
  servings?: number;
  error?: string;
} {
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d{1,2}(\.\d)?$/.test(normalized)) {
    return { error: "份量请填写 0.5–10 之间的数字，最多一位小数。" };
  }
  const servings = Number(normalized);
  if (!Number.isFinite(servings) || servings < 0.5 || servings > 10) {
    return { error: "份量请填写 0.5–10 之间的数字，最多一位小数。" };
  }
  return { servings: Math.round(servings * 10) / 10 };
}

export interface NutritionTargetsFormValues {
  calories: string;
  proteinMin: string;
  proteinMax: string;
  fatMin: string;
  fatMax: string;
}

export interface NutritionTargetsValidationResult {
  ok: boolean;
  errors: Partial<Record<keyof NutritionTargetsFormValues, string>>;
  value: NutritionTargets;
}

export function validateNutritionTargetsForm(
  values: NutritionTargetsFormValues,
  timestamp: string,
): NutritionTargetsValidationResult {
  const errors: NutritionTargetsValidationResult["errors"] = {};

  const parseInteger = (
    raw: string,
    field: keyof NutritionTargetsFormValues,
    label: string,
    min: number,
    max: number,
  ): number => {
    const trimmed = raw.trim();
    if (!/^\d{2,4}$/.test(trimmed)) {
      errors[field] = `${label}请填写整数。`;
      return min;
    }
    const parsed = Number(trimmed);
    if (parsed < min || parsed > max) {
      errors[field] = `${label}请填写 ${min}–${max} 之间的数字。`;
      return min;
    }
    return parsed;
  };

  const calories = parseInteger(values.calories, "calories", "每日热量目标", 1200, 5000);
  const proteinMin = parseInteger(values.proteinMin, "proteinMin", "蛋白质下限", 30, 250);
  const proteinMax = parseInteger(values.proteinMax, "proteinMax", "蛋白质上限", 30, 300);
  const fatMin = parseInteger(values.fatMin, "fatMin", "脂肪下限", 20, 150);
  const fatMax = parseInteger(values.fatMax, "fatMax", "脂肪上限", 20, 200);

  if (!errors.proteinMin && !errors.proteinMax && proteinMax < proteinMin) {
    errors.proteinMax = "蛋白质上限不能小于下限。";
  }
  if (!errors.fatMin && !errors.fatMax && fatMax < fatMin) {
    errors.fatMax = "脂肪上限不能小于下限。";
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: {
      calories,
      proteinMin,
      proteinMax,
      fatMin,
      fatMax,
      updatedAt: timestamp,
    },
  };
}

export function validateWeightDate(
  dateKey: string,
  todayKey: string,
): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return "请选择记录日期。";
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "请选择有效的记录日期。";
  }
  if (dateKey > todayKey) {
    return "体重只能记录今天或过去的日期。";
  }
  return null;
}

// Re-exported for any module wanting category validation consistency.
export function isExerciseCategory(value: string): value is ExerciseCategory {
  return EXERCISE_CATEGORIES.includes(value as ExerciseCategory);
}
