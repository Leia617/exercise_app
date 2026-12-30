"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { getProgressRepository } from "@/lib/data";
import { newId, nowIso } from "@/lib/date";
import {
  DEFAULT_NUTRITION_TARGETS,
  sortFoods,
} from "@/lib/domain/nutrition";
import { createDayRecord } from "@/lib/domain/planner";
import {
  applyWorkoutPlanToDay,
  getDefaultWorkoutPlan,
  mergeLogWithPlan,
  syncFitnessTaskCompletion,
} from "@/lib/domain/workout-plan";
import type {
  FoodDraft,
  FoodItem,
  MealEntry,
  MealEntryDraft,
  NutritionTargets,
  UserProfile,
  WeightLog,
  WorkoutLog,
  WorkoutPlan,
  WorkoutPlanDraft,
} from "@/lib/domain/types";

type WorkoutLogsMap = Record<string, WorkoutLog>;
type WorkoutPlansMap = Record<string, WorkoutPlan>;

interface FitnessState {
  ready: boolean;
  error: string | null;
  profile: UserProfile | null;
  plans: WorkoutPlansMap;
  logs: WorkoutLogsMap;
  weights: WeightLog[];
  foods: FoodItem[];
  mealEntries: MealEntry[];
  targets: NutritionTargets;
}

const INITIAL_STATE: FitnessState = {
  ready: false,
  error: null,
  profile: null,
  plans: {},
  logs: {},
  weights: [],
  foods: [],
  mealEntries: [],
  targets: DEFAULT_NUTRITION_TARGETS,
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "健身数据暂时没有读取成功，请稍后再试。";
}

function sortMealEntries(entries: MealEntry[]): MealEntry[] {
  return [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );
}

function sortWeights(weights: WeightLog[]): WeightLog[] {
  return [...weights].sort((a, b) => a.date.localeCompare(b.date));
}

export function useFitnessData() {
  const [state, setState] = useState<FitnessState>(INITIAL_STATE);
  const [reloadToken, setReloadToken] = useState(0);
  const stateRef = useRef<FitnessState>(INITIAL_STATE);

  const applyState = useCallback(
    (updater: (previous: FitnessState) => FitnessState) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    applyState((previous) => ({ ...previous, ready: false, error: null }));

    const load = async () => {
      try {
        const repository = getProgressRepository();
        const [
          profile,
          plans,
          logs,
          weights,
          foods,
          mealEntries,
          targets,
        ] = await Promise.all([
          repository.getProfile(),
          repository.getWorkoutPlans(),
          repository.getWorkoutLogs(),
          repository.getWeightLogs(),
          repository.getFoods(),
          repository.getAllMealEntries(),
          repository.getNutritionTargets(),
        ]);

        if (cancelled) return;

        applyState(() => ({
          ready: true,
          error: null,
          profile,
          plans: Object.fromEntries(plans.map((plan) => [plan.date, plan])),
          logs: Object.fromEntries(logs.map((log) => [log.date, log])),
          weights: sortWeights(weights),
          foods: sortFoods(foods),
          mealEntries: sortMealEntries(mealEntries),
          targets,
        }));
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load fitness data", error);
        applyState((previous) => ({
          ...previous,
          ready: true,
          error: getErrorMessage(error),
        }));
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [applyState, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  /* ----------------------------- Plans & logs ----------------------------- */

  const savePlan = useCallback(
    async (
      dateKey: string,
      draft: WorkoutPlanDraft,
    ): Promise<boolean> => {
      const profile = stateRef.current.profile;
      if (!profile) return false;

      const timestamp = nowIso();
      const plan: WorkoutPlan = {
        date: dateKey,
        dayType: draft.dayType,
        focus: draft.focus,
        title: draft.title,
        exercises: draft.exercises,
        recoveryItems: draft.recoveryItems,
        updatedAt: timestamp,
      };

      try {
        const repository = getProgressRepository();
        await repository.saveWorkoutPlan(plan);

        // Keep the dashboard's auto fitness task in sync for standard days.
        const existingDay = await repository.getDay(dateKey);
        let nonStandardDay = false;
        if (!existingDay) {
          const newDay = createDayRecord(dateKey, profile, "standard", plan);
          await repository.saveDay(newDay);
        } else if (existingDay.mode === "standard") {
          const synced = applyWorkoutPlanToDay(existingDay, plan);
          if (synced !== existingDay) {
            await repository.saveDay(synced);
          }
        } else {
          nonStandardDay = true;
        }

        const previousLogs = stateRef.current.logs;
        const existingLog = previousLogs[dateKey] ?? null;
        let nextLog = existingLog;
        if (plan.dayType !== "rest") {
          const merged = mergeLogWithPlan(plan, existingLog, timestamp);
          if (merged.changed) {
            await repository.saveWorkoutLog(merged.log);
          }
          nextLog = merged.log;
        }

        applyState((current) => ({
          ...current,
          plans: { ...current.plans, [dateKey]: plan },
          logs: nextLog
            ? { ...current.logs, [dateKey]: nextLog }
            : current.logs,
        }));

        toast.success("训练计划已更新。", {
          description: nonStandardDay
            ? "首页这一天不是标准日；切换回标准日后会按新计划生成健身任务。"
            : "首页的健身任务已同步更新。",
          duration: 2400,
        });
        return true;
      } catch (error) {
        console.error("Failed to save workout plan", error);
        toast.error("训练计划没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const resetPlan = useCallback(
    async (dateKey: string): Promise<boolean> => {
      const profile = stateRef.current.profile;
      if (!profile) return false;

      try {
        const repository = getProgressRepository();
        const defaultPlan = getDefaultWorkoutPlan(dateKey, profile);
        const timestamp = nowIso();

        await repository.deleteWorkoutPlan(dateKey);

        const existingDay = await repository.getDay(dateKey);
        if (existingDay && existingDay.mode === "standard") {
          const synced = applyWorkoutPlanToDay(existingDay, defaultPlan);
          if (synced !== existingDay) {
            await repository.saveDay(synced);
          }
        }

        const existingLog = stateRef.current.logs[dateKey] ?? null;
        let nextLog = existingLog;
        if (defaultPlan.dayType !== "rest") {
          const merged = mergeLogWithPlan(defaultPlan, existingLog, timestamp);
          if (merged.changed) {
            await repository.saveWorkoutLog(merged.log);
          }
          nextLog = merged.log;
        }

        applyState((current) => {
          const nextPlans = { ...current.plans };
          delete nextPlans[dateKey];
          return {
            ...current,
            plans: nextPlans,
            logs: nextLog
              ? { ...current.logs, [dateKey]: nextLog }
              : current.logs,
          };
        });

        toast.success("已恢复默认训练计划。", { duration: 2000 });
        return true;
      } catch (error) {
        console.error("Failed to reset workout plan", error);
        toast.error("恢复默认计划没有成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /**
   * Creates or reconciles the day's log with its plan. Called when a training
   * or recovery day is opened so set/check rows have stable IDs.
   */
  const ensureWorkoutLog = useCallback(
    async (plan: WorkoutPlan): Promise<void> => {
      if (plan.dayType === "rest") return;

      const current = stateRef.current.logs[plan.date] ?? null;
      const merged = mergeLogWithPlan(plan, current);
      if (!merged.changed) return;

      try {
        await getProgressRepository().saveWorkoutLog(merged.log);
      } catch (error) {
        console.error("Failed to ensure workout log", error);
        toast.error("训练记录没有准备好，请刷新后再试一次。");
        return;
      }

      applyState((previous) => ({
        ...previous,
        logs: { ...previous.logs, [plan.date]: merged.log },
      }));
    },
    [applyState],
  );

  const saveWorkoutLog = useCallback(
    async (nextLog: WorkoutLog): Promise<boolean> => {
      const previous = stateRef.current.logs[nextLog.date] ?? null;
      const timestamp = nowIso();
      const log: WorkoutLog = { ...nextLog, updatedAt: timestamp };

      try {
        const repository = getProgressRepository();
        await repository.saveWorkoutLog(log);

        if (previous?.completed !== log.completed) {
          const day = await repository.getDay(log.date);
          if (day) {
            const synced = syncFitnessTaskCompletion(day, log.completed);
            if (synced !== day) {
              await repository.saveDay(synced);
            }
          }
        }

        applyState((current) => ({
          ...current,
          logs: { ...current.logs, [log.date]: log },
        }));
        return true;
      } catch (error) {
        console.error("Failed to save workout log", error);
        toast.error("训练记录没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /* ----------------------------- Weight ----------------------------- */

  const saveWeight = useCallback(
    async (dateKey: string, weightKg: number): Promise<boolean> => {
      const log: WeightLog = { date: dateKey, weightKg, updatedAt: nowIso() };
      try {
        await getProgressRepository().saveWeightLog(log);
        applyState((current) => ({
          ...current,
          weights: sortWeights([
            ...current.weights.filter((entry) => entry.date !== dateKey),
            log,
          ]),
        }));
        toast.success("体重已记录。", {
          description: "只是真实数字，看看每周的平均趋势就好。",
          duration: 2200,
        });
        return true;
      } catch (error) {
        console.error("Failed to save weight", error);
        toast.error("体重没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const deleteWeight = useCallback(
    async (dateKey: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteWeightLog(dateKey);
        applyState((current) => ({
          ...current,
          weights: current.weights.filter((entry) => entry.date !== dateKey),
        }));
        toast("已删除这条体重记录。", { duration: 1800 });
        return true;
      } catch (error) {
        console.error("Failed to delete weight", error);
        toast.error("体重记录没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /* ----------------------------- Foods & meals ----------------------------- */

  const saveFood = useCallback(
    async (
      draft: FoodDraft,
      foodId: string | null,
    ): Promise<FoodItem | null> => {
      const existing = foodId
        ? stateRef.current.foods.find((food) => food.id === foodId) ?? null
        : null;
      const timestamp = nowIso();
      const food: FoodItem = {
        id: existing?.id ?? newId("food"),
        name: draft.name.trim(),
        servingLabel: draft.servingLabel.trim(),
        calories: draft.calories,
        protein: draft.protein,
        fat: draft.fat,
        carbs: draft.carbs,
        isFavorite: draft.isFavorite,
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveFood(food);
        applyState((current) => ({
          ...current,
          foods: sortFoods([
            ...current.foods.filter((entry) => entry.id !== food.id),
            food,
          ]),
        }));
        toast.success(existing ? "食物信息已更新。" : "已添加到食物库。", {
          duration: 1800,
        });
        return food;
      } catch (error) {
        console.error("Failed to save food", error);
        toast.error("食物没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const toggleFoodFavorite = useCallback(
    async (foodId: string): Promise<boolean> => {
      const existing = stateRef.current.foods.find((food) => food.id === foodId);
      if (!existing) return false;
      const next: FoodItem = {
        ...existing,
        isFavorite: !existing.isFavorite,
        updatedAt: nowIso(),
      };

      try {
        await getProgressRepository().saveFood(next);
        applyState((current) => ({
          ...current,
          foods: sortFoods(
            current.foods.map((food) => (food.id === foodId ? next : food)),
          ),
        }));
        return true;
      } catch (error) {
        console.error("Failed to toggle favorite food", error);
        toast.error("收藏状态没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const deleteFood = useCallback(
    async (foodId: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteFood(foodId);
        applyState((current) => ({
          ...current,
          foods: current.foods.filter((food) => food.id !== foodId),
        }));
        toast("已从食物库删除，历史饮食记录会保留。", { duration: 2200 });
        return true;
      } catch (error) {
        console.error("Failed to delete food", error);
        toast.error("食物没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const saveMealEntry = useCallback(
    async (
      draft: MealEntryDraft,
      entryId: string | null,
    ): Promise<MealEntry | null> => {
      const existing = entryId
        ? stateRef.current.mealEntries.find((entry) => entry.id === entryId) ??
          null
        : null;
      const timestamp = nowIso();
      const entry: MealEntry = {
        ...draft,
        id: existing?.id ?? newId("meal"),
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveMealEntry(entry);
        applyState((current) => ({
          ...current,
          mealEntries: sortMealEntries([
            ...current.mealEntries.filter((item) => item.id !== entry.id),
            entry,
          ]),
        }));
        return entry;
      } catch (error) {
        console.error("Failed to save meal entry", error);
        toast.error("饮食记录没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const deleteMealEntry = useCallback(
    async (entryId: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteMealEntry(entryId);
        applyState((current) => ({
          ...current,
          mealEntries: current.mealEntries.filter(
            (entry) => entry.id !== entryId,
          ),
        }));
        toast("已删除这条饮食记录。", { duration: 1800 });
        return true;
      } catch (error) {
        console.error("Failed to delete meal entry", error);
        toast.error("饮食记录没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const saveNutritionTargets = useCallback(
    async (targets: NutritionTargets): Promise<boolean> => {
      try {
        await getProgressRepository().saveNutritionTargets(targets);
        applyState((current) => ({ ...current, targets }));
        toast.success("营养目标已更新。", {
          description: "这是试行目标，可以按自己的感受和体重变化继续调整。",
          duration: 2400,
        });
        return true;
      } catch (error) {
        console.error("Failed to save nutrition targets", error);
        toast.error("目标没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  return {
    ready: state.ready,
    error: state.error,
    profile: state.profile,
    plans: state.plans,
    logs: state.logs,
    weights: state.weights,
    foods: state.foods,
    mealEntries: state.mealEntries,
    targets: state.targets,
    reload,
    savePlan,
    resetPlan,
    ensureWorkoutLog,
    saveWorkoutLog,
    saveWeight,
    deleteWeight,
    saveFood,
    toggleFoodFavorite,
    deleteFood,
    saveMealEntry,
    deleteMealEntry,
    saveNutritionTargets,
  };
}

export type FitnessDataController = ReturnType<typeof useFitnessData>;
