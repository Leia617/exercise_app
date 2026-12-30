"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { getProgressRepository } from "@/lib/data";
import { nowIso } from "@/lib/date";
import type { WeightLog } from "@/lib/domain/types";

import { useDayRecord } from "./use-day-record";
import { useTodayKey } from "./use-today-key";

interface WeightsState {
  dateKey: string | null;
  ready: boolean;
  error: string | null;
  weights: WeightLog[];
}

const INITIAL_WEIGHTS: WeightsState = {
  dateKey: null,
  ready: false,
  error: null,
  weights: [],
};

/**
 * Dashboard controller: composes the shared day-record editor with weight
 * logs. Task mutations are identical to those used by the study and career
 * module pages, so every page reads and writes the same records.
 */
export function useTodayDashboard() {
  const todayKey = useTodayKey();
  const core = useDayRecord(todayKey);

  const [weightsState, setWeightsState] = useState<WeightsState>(INITIAL_WEIGHTS);
  const [weightsReloadToken, setWeightsReloadToken] = useState(0);
  const weightsRef = useRef<WeightLog[]>([]);

  useEffect(() => {
    if (!todayKey || !core.profile) return;

    let cancelled = false;
    setWeightsState((previous) => ({
      dateKey: todayKey,
      weights: previous.dateKey === todayKey ? previous.weights : [],
      ready: false,
      error: null,
    }));

    const load = async () => {
      try {
        const logs = await getProgressRepository().getWeightLogs();
        if (cancelled) return;
        weightsRef.current = logs;
        setWeightsState({
          dateKey: todayKey,
          weights: logs,
          ready: true,
          error: null,
        });
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load weights", error);
        setWeightsState((previous) => ({
          ...previous,
          ready: true,
          error: "体重记录暂时没有读取成功，请稍后再试。",
        }));
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [todayKey, core.profile, weightsReloadToken]);

  const retry = useCallback(() => {
    setWeightsReloadToken((token) => token + 1);
    core.reload();
  }, [core]);

  const saveWeight = useCallback(
    async (weightKg: number): Promise<boolean> => {
      if (!todayKey) return false;

      const log: WeightLog = {
        date: todayKey,
        weightKg,
        updatedAt: nowIso(),
      };

      try {
        await getProgressRepository().saveWeightLog(log);
        const nextWeights = [
          ...weightsRef.current.filter((entry) => entry.date !== todayKey),
          log,
        ].sort((a, b) => a.date.localeCompare(b.date));
        weightsRef.current = nextWeights;
        setWeightsState((previous) => ({
          ...previous,
          dateKey: todayKey,
          weights: nextWeights,
        }));
        toast.success("今天的体重已记录。", {
          description: "只是今天的真实数字，看长期趋势就好。",
          duration: 2200,
        });
        return true;
      } catch (error) {
        console.error("Failed to save weight", error);
        toast.error("体重没有保存成功，请再试一次。");
        return false;
      }
    },
    [todayKey],
  );

  const weightsReady =
    weightsState.ready && weightsState.dateKey === todayKey;

  return {
    todayKey,
    ready: core.ready && weightsReady,
    error: core.error ?? weightsState.error,
    profile: core.profile,
    day: core.day,
    weights: weightsState.weights,
    retry,
    toggleTask: core.toggleTask,
    skipTask: core.skipTask,
    restoreTask: core.restoreTask,
    addTask: core.addTask,
    updateTask: core.updateTask,
    deleteTask: core.deleteTask,
    moveTaskToTomorrow: core.moveTaskToNextDay,
    changeMode: core.changeDayMode,
    saveWeight,
    saveReflection: core.saveReflection,
  };
}

export type TodayDashboardController = ReturnType<typeof useTodayDashboard>;
