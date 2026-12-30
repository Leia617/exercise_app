import { addDaysToKey, getWeekdayIndex, parseDateKey } from "@/lib/date";

import {
  MEAL_SLOTS,
  type FoodDraft,
  type FoodItem,
  type MacroTotals,
  type MealEntry,
  type MealSlot,
  type NutritionTargets,
  type WeightLog,
} from "./types";

export interface MealMeta {
  label: string;
  hint: string;
}

export const MEAL_META: Record<MealSlot, MealMeta> = {
  breakfast: { label: "早餐", hint: "慢慢吃，别空着肚子开始一天" },
  lunch: { label: "午餐", hint: "主食、蛋白质和蔬菜都来一点" },
  snack: { label: "下午加餐", hint: "食量小的时候，加餐更容易吃够" },
  dinner: { label: "晚餐", hint: "睡前三小时尽量吃完" },
  bedtime: { label: "睡前加餐", hint: "可选，饿了再吃" },
};

export const DEFAULT_NUTRITION_TARGETS: NutritionTargets = {
  calories: 2100,
  proteinMin: 90,
  proteinMax: 100,
  fatMin: 60,
  fatMax: 75,
  updatedAt: "",
};

export function createDefaultNutritionTargets(
  timestamp: string = new Date().toISOString(),
): NutritionTargets {
  return { ...DEFAULT_NUTRITION_TARGETS, updatedAt: timestamp };
}

interface FoodSeed {
  id: string;
  name: string;
  servingLabel: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  isFavorite: boolean;
}

const FOOD_SEEDS: FoodSeed[] = [
  { id: "food_milk", name: "全脂牛奶", servingLabel: "250 ml", calories: 150, protein: 7.5, fat: 8, carbs: 12, isFavorite: true },
  { id: "food_oats", name: "即食燕麦", servingLabel: "40 g 干燕麦", calories: 150, protein: 5, fat: 3, carbs: 27, isFavorite: true },
  { id: "food_banana", name: "香蕉", servingLabel: "1 根中等", calories: 105, protein: 1.3, fat: 0.4, carbs: 27, isFavorite: true },
  { id: "food_peanut_butter", name: "花生酱", servingLabel: "15 g（约 1 汤匙）", calories: 95, protein: 3.8, fat: 8, carbs: 3, isFavorite: true },
  { id: "food_rice", name: "米饭", servingLabel: "150 g 熟米饭", calories: 174, protein: 3.9, fat: 0.5, carbs: 38.8, isFavorite: true },
  { id: "food_chicken_breast", name: "鸡胸肉", servingLabel: "100 g 熟", calories: 165, protein: 31, fat: 3.6, carbs: 0, isFavorite: true },
  { id: "food_lean_beef", name: "瘦牛肉", servingLabel: "100 g 熟", calories: 180, protein: 26, fat: 8, carbs: 0, isFavorite: false },
  { id: "food_egg", name: "鸡蛋", servingLabel: "1 个中等", calories: 72, protein: 6.3, fat: 4.8, carbs: 0.4, isFavorite: true },
  { id: "food_vegetables", name: "炒青菜", servingLabel: "150 g（少油）", calories: 90, protein: 3, fat: 5, carbs: 7, isFavorite: true },
  { id: "food_fish", name: "清蒸鱼肉", servingLabel: "100 g 熟", calories: 130, protein: 20, fat: 5, carbs: 0, isFavorite: true },
  { id: "food_tofu", name: "北豆腐", servingLabel: "100 g", calories: 98, protein: 12, fat: 5, carbs: 3, isFavorite: true },
  { id: "food_yogurt", name: "原味酸奶", servingLabel: "150 g", calories: 110, protein: 5, fat: 3.5, carbs: 14, isFavorite: true },
  { id: "food_nuts", name: "混合坚果", servingLabel: "15 g（一小把）", calories: 90, protein: 2.5, fat: 7.5, carbs: 3, isFavorite: true },
  { id: "food_toast", name: "全麦吐司", servingLabel: "1 片（约 35 g）", calories: 90, protein: 3.5, fat: 1.5, carbs: 15, isFavorite: true },
  { id: "food_soy_milk", name: "无糖豆浆", servingLabel: "250 ml", calories: 80, protein: 7, fat: 4, carbs: 4, isFavorite: false },
  { id: "food_sweet_potato", name: "蒸红薯", servingLabel: "150 g", calories: 130, protein: 2, fat: 0.3, carbs: 30, isFavorite: false },
];

export function createDefaultFoods(timestamp: string): FoodItem[] {
  return FOOD_SEEDS.map((seed) => ({
    ...seed,
    createdAt: timestamp,
    updatedAt: timestamp,
  }));
}

export function foodDraftFromItem(food: FoodItem): FoodDraft {
  return {
    name: food.name,
    servingLabel: food.servingLabel,
    calories: food.calories,
    protein: food.protein,
    fat: food.fat,
    carbs: food.carbs,
    isFavorite: food.isFavorite,
  };
}

export function sortFoods(foods: FoodItem[]): FoodItem[] {
  return [...foods].sort((a, b) => {
    if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
    return a.name.localeCompare(b.name, "zh-CN");
  });
}

export function roundNutrition(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatMacro(value: number): string {
  const rounded = roundNutrition(value);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function getMealEntryTotals(entry: MealEntry): MacroTotals {
  return {
    calories: roundNutrition(entry.caloriesPerServing * entry.servings),
    protein: roundNutrition(entry.proteinPerServing * entry.servings),
    fat: roundNutrition(entry.fatPerServing * entry.servings),
    carbs: roundNutrition(entry.carbsPerServing * entry.servings),
  };
}

export function sumNutrition(items: MacroTotals[]): MacroTotals {
  return items.reduce<MacroTotals>(
    (total, item) => ({
      calories: roundNutrition(total.calories + item.calories),
      protein: roundNutrition(total.protein + item.protein),
      fat: roundNutrition(total.fat + item.fat),
      carbs: roundNutrition(total.carbs + item.carbs),
    }),
    { calories: 0, protein: 0, fat: 0, carbs: 0 },
  );
}

export function getEntriesForDate(
  entries: MealEntry[],
  dateKey: string,
): MealEntry[] {
  return entries
    .filter((entry) => entry.date === dateKey)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getDailyNutrition(
  entries: MealEntry[],
  dateKey: string,
): MacroTotals {
  return sumNutrition(
    getEntriesForDate(entries, dateKey).map(getMealEntryTotals),
  );
}

export function getMealSlotNutrition(
  entries: MealEntry[],
  dateKey: string,
  meal: MealSlot,
): MacroTotals {
  return sumNutrition(
    entries
      .filter((entry) => entry.date === dateKey && entry.meal === meal)
      .map(getMealEntryTotals),
  );
}

export function getEntriesByMeal(
  entries: MealEntry[],
  dateKey: string,
): Record<MealSlot, MealEntry[]> {
  const grouped = Object.fromEntries(
    MEAL_SLOTS.map((meal) => [meal, [] as MealEntry[]]),
  ) as Record<MealSlot, MealEntry[]>;

  for (const entry of getEntriesForDate(entries, dateKey)) {
    grouped[entry.meal].push(entry);
  }
  return grouped;
}

/** Carbohydrate reference derived from the trial calorie and macro targets. */
export function getDerivedCarbTarget(targets: NutritionTargets): number {
  const proteinMid = (targets.proteinMin + targets.proteinMax) / 2;
  const fatMid = (targets.fatMin + targets.fatMax) / 2;
  const remaining = targets.calories - proteinMid * 4 - fatMid * 9;
  return Math.max(0, Math.round(remaining / 4));
}

export function getNutritionProgressCopy(
  totals: MacroTotals,
  targets: NutritionTargets,
): string {
  if (totals.calories === 0) {
    return "今天还没有记录。食量小也没关系，少量多次地吃就好。";
  }
  const ratio = totals.calories / targets.calories;
  if (ratio < 0.6) {
    return "今天吃得偏少，可以在下一餐或加餐慢慢补一点。";
  }
  if (ratio < 0.9) {
    return "还在接近目标的路上，按自己的饥饿感继续就好。";
  }
  if (ratio <= 1.1) {
    return "今天的能量差不多够了，不需要刻意再吃。";
  }
  return "今天吃得比较充足，明天按自己的感觉调整就好。";
}

/* ----------------------------- Weekly weight trend ----------------------------- */

export interface WeeklyWeightPoint {
  weekStart: string;
  weekEnd: string;
  label: string;
  rangeLabel: string;
  averageKg: number;
  entriesCount: number;
}

export function getWeekStartKey(dateKey: string): string {
  const weekdayIndex = getWeekdayIndex(dateKey); // 0 = Sunday
  const daysSinceMonday = weekdayIndex === 0 ? 6 : weekdayIndex - 1;
  return addDaysToKey(dateKey, -daysSinceMonday);
}

function formatMonthDay(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

/**
 * Averages real weight logs by Monday–Sunday week. Weeks without any log are
 * omitted — the chart never invents data points.
 */
export function getWeeklyWeightSeries(weights: WeightLog[]): WeeklyWeightPoint[] {
  const buckets = new Map<string, { total: number; count: number }>();

  for (const log of weights) {
    if (!Number.isFinite(log.weightKg)) continue;
    const weekStart = getWeekStartKey(log.date);
    const bucket = buckets.get(weekStart) ?? { total: 0, count: 0 };
    bucket.total += log.weightKg;
    bucket.count += 1;
    buckets.set(weekStart, bucket);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, bucket]) => {
      const weekEnd = addDaysToKey(weekStart, 6);
      const start = parseDateKey(weekStart);
      return {
        weekStart,
        weekEnd,
        label: `${start.getMonth() + 1}/${start.getDate()}`,
        rangeLabel: `${formatMonthDay(weekStart)}–${formatMonthDay(weekEnd)}`,
        averageKg: Math.round((bucket.total / bucket.count) * 10) / 10,
        entriesCount: bucket.count,
      };
    });
}
