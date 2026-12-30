"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { getProgressRepository } from "@/lib/data";
import { addDaysToKey, nowIso } from "@/lib/date";
import { DAY_MODE_META } from "@/lib/domain/defaults";
import {
  applyDayMode,
  countTasks,
  createCustomTask,
  createDayRecord,
  replaceTask,
  rescheduleTaskToDate,
  withTaskStatus,
} from "@/lib/domain/planner";
import type {
  DayMode,
  DayRecord,
  Task,
  TaskDraft,
  TaskStatus,
  UserProfile,
} from "@/lib/domain/types";

const COMPLETION_MESSAGES = [
  "完成一件，今天又稳了一点。",
  "记下了。按自己的节奏继续。",
  "很好，剩下的时间留一点给自己。",
] as const;

export interface UseDayRecordOptions {
  /** Wording for the quick-reschedule action. Defaults to "明天". */
  nextDayLabel?: string;
  /** Keeps a parent cache (for example the 12-week calendar) in sync. */
  onDayChange?: (day: DayRecord) => void;
}

interface DayState {
  ready: boolean;
  error: string | null;
  profile: UserProfile | null;
  day: DayRecord | null;
}

const INITIAL_STATE: DayState = {
  ready: false,
  error: null,
  profile: null,
  day: null,
};

function getStorageErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "本地数据暂时没有打开，请稍后再试。";
}

/**
 * Loads one calendar day's record (auto-generating it on first visit) and
 * exposes the shared task operations used by the dashboard and module pages.
 * Every mutation goes through the same DayRecord in IndexedDB, so all pages
 * stay on one source of truth.
 */
export function useDayRecord(
  dateKey: string | null,
  options: UseDayRecordOptions = {},
) {
  const { nextDayLabel = "明天", onDayChange } = options;

  const [state, setState] = useState<DayState>(INITIAL_STATE);
  const [reloadToken, setReloadToken] = useState(0);

  const dateKeyRef = useRef<string | null>(dateKey);
  const profileRef = useRef<UserProfile | null>(null);
  const dayRef = useRef<DayRecord | null>(null);
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const onDayChangeRef = useRef(onDayChange);

  useEffect(() => {
    onDayChangeRef.current = onDayChange;
  }, [onDayChange]);

  useEffect(() => {
    dateKeyRef.current = dateKey;
  }, [dateKey]);

  useEffect(() => {
    if (!dateKey) {
      setState((previous) => ({ ...previous, ready: false, error: null }));
      return;
    }

    let cancelled = false;
    setState((previous) => ({
      ready: false,
      error: null,
      profile: previous.profile,
      day: previous.day?.date === dateKey ? previous.day : null,
    }));

    const load = async () => {
      try {
        const repository = getProgressRepository();
        const profile = await repository.getProfile();
        const [existingDay, workoutPlan] = await Promise.all([
          repository.getDay(dateKey),
          repository.getWorkoutPlan(dateKey),
        ]);
        let day = existingDay;

        if (!day) {
          day = createDayRecord(dateKey, profile, "standard", workoutPlan);
          await repository.saveDay(day);
        }

        if (cancelled) return;

        profileRef.current = profile;
        dayRef.current = day;
        onDayChangeRef.current?.(day);
        setState({ ready: true, error: null, profile, day });
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load day record", error);
        setState((previous) => ({
          ...previous,
          ready: true,
          error: getStorageErrorMessage(error),
        }));
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [dateKey, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const updateDayState = useCallback((nextDay: DayRecord) => {
    dayRef.current = nextDay;
    onDayChangeRef.current?.(nextDay);
    setState((previous) =>
      previous.day?.date === nextDay.date || previous.day === null
        ? { ...previous, day: nextDay }
        : previous,
    );
  }, []);

  const commitDay = useCallback(
    async (
      updater: (current: DayRecord) => DayRecord,
    ): Promise<DayRecord | null> => {
      const current = dayRef.current;
      if (!current) return null;

      const next: DayRecord = {
        ...updater(current),
        updatedAt: nowIso(),
      };
      updateDayState(next);

      const operation = async (): Promise<DayRecord | null> => {
        try {
          await getProgressRepository().saveDay(next);
          return next;
        } catch (error) {
          console.error("Failed to save day record", error);
          toast.error("这一下没有保存成功，请检查浏览器的存储权限后再试。");
          return null;
        }
      };

      const result = writeQueueRef.current.then(operation, operation);
      writeQueueRef.current = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    },
    [updateDayState],
  );

  const applyTaskStatus = useCallback(
    async (
      taskId: string,
      status: TaskStatus,
      toastOptions: { silent?: boolean } = {},
    ): Promise<boolean> => {
      const current = dayRef.current;
      const target = current?.tasks.find((task) => task.id === taskId);
      if (!current || !target) return false;
      if (target.status === status) return true;

      const saved = await commitDay((day) => ({
        ...day,
        tasks: replaceTask(day.tasks, taskId, (task) =>
          withTaskStatus(task, status),
        ),
      }));

      if (!saved) return false;

      if (status === "completed" && !toastOptions.silent) {
        const completed = countTasks(saved.tasks).completed;
        const message =
          COMPLETION_MESSAGES[
            Math.max(0, completed - 1) % COMPLETION_MESSAGES.length
          ];
        toast.success(message, { duration: 2100 });
      }

      return true;
    },
    [commitDay],
  );

  const toggleTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      const target = dayRef.current?.tasks.find((task) => task.id === taskId);
      if (!target) return false;

      const nextStatus: TaskStatus =
        target.status === "completed" ? "pending" : "completed";
      return applyTaskStatus(taskId, nextStatus);
    },
    [applyTaskStatus],
  );

  const skipTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      const target = dayRef.current?.tasks.find((task) => task.id === taskId);
      if (!target || target.status === "skipped") return false;

      const previousStatus = target.status;
      const saved = await commitDay((day) => ({
        ...day,
        tasks: replaceTask(day.tasks, taskId, (task) =>
          withTaskStatus(task, "skipped"),
        ),
      }));

      if (!saved) return false;

      toast("已跳过，今天可以轻一点。", {
        description: "跳过的任务不会拉低完成率。",
        duration: 5000,
        action: {
          label: "撤销",
          onClick: () => {
            void applyTaskStatus(taskId, previousStatus, { silent: true });
          },
        },
      });

      return true;
    },
    [applyTaskStatus, commitDay],
  );

  const restoreTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      return applyTaskStatus(taskId, "pending", { silent: true });
    },
    [applyTaskStatus],
  );

  const addTask = useCallback(
    async (draft: TaskDraft): Promise<Task | null> => {
      const current = dayRef.current;
      if (!current) return null;

      const task = createCustomTask(current.date, draft);
      const saved = await commitDay((day) => ({
        ...day,
        tasks: [...day.tasks, task],
      }));

      return saved ? task : null;
    },
    [commitDay],
  );

  const updateTask = useCallback(
    async (taskId: string, draft: TaskDraft): Promise<boolean> => {
      const saved = await commitDay((day) => ({
        ...day,
        tasks: replaceTask(day.tasks, taskId, (task) => ({
          ...task,
          title: draft.title.trim(),
          category: draft.category,
          startTime: draft.startTime,
          endTime: draft.endTime,
          notes: draft.notes.trim(),
          updatedAt: nowIso(),
        })),
      }));

      return saved !== null;
    },
    [commitDay],
  );

  const deleteTask = useCallback(
    async (taskId: string): Promise<boolean> => {
      const saved = await commitDay((day) => ({
        ...day,
        tasks: day.tasks.filter((task) => task.id !== taskId),
      }));

      if (saved) {
        toast("已删除这项任务。", { duration: 1800 });
      }
      return saved !== null;
    },
    [commitDay],
  );

  const changeDayMode = useCallback(
    async (mode: DayMode): Promise<boolean> => {
      const current = dayRef.current;
      const profile = profileRef.current;
      if (!current || !profile || current.mode === mode) return false;

      let workoutPlan = null;
      try {
        workoutPlan = await getProgressRepository().getWorkoutPlan(current.date);
      } catch {
        workoutPlan = null;
      }

      const saved = await commitDay((day) =>
        applyDayMode(day, mode, profile, workoutPlan),
      );
      if (!saved) return false;

      toast(`今天已切换为${DAY_MODE_META[mode].label}`, {
        description: DAY_MODE_META[mode].description,
        duration: 2400,
      });
      return true;
    },
    [commitDay],
  );

  const undoMovedTask = useCallback(
    async (
      originalTask: Task,
      movedTask: Task,
      targetDateKey: string,
    ): Promise<void> => {
      const current = dayRef.current;
      if (!current) return;
      if (current.tasks.some((task) => task.id === originalTask.id)) return;

      const timestamp = nowIso();
      const nextCurrent: DayRecord = {
        ...current,
        tasks: [...current.tasks, originalTask],
        updatedAt: timestamp,
      };
      updateDayState(nextCurrent);

      const operation = async () => {
        try {
          const repository = getProgressRepository();
          const targetDay = await repository.getDay(targetDateKey);
          const nextTarget = targetDay
            ? {
                ...targetDay,
                tasks: targetDay.tasks.filter(
                  (task) => task.id !== movedTask.id,
                ),
                updatedAt: timestamp,
              }
            : null;

          await repository.saveDays(
            nextTarget ? [nextTarget, nextCurrent] : [nextCurrent],
          );
          toast.message("已撤销，任务回到了原来的一天。", { duration: 1800 });
        } catch (error) {
          console.error("Failed to undo reschedule", error);
          toast.error("撤销没有保存成功，请再试一次。");
        }
      };

      const result = writeQueueRef.current.then(operation, operation);
      writeQueueRef.current = result.then(
        () => undefined,
        () => undefined,
      );
      await result;
    },
    [updateDayState],
  );

  const moveTaskToNextDay = useCallback(
    async (taskId: string): Promise<boolean> => {
      const current = dayRef.current;
      const profile = profileRef.current;
      if (!current || !profile) return false;

      const originalTask = current.tasks.find((task) => task.id === taskId);
      if (!originalTask) return false;

      const targetDateKey = addDaysToKey(current.date, 1);
      const timestamp = nowIso();
      const movedTask = rescheduleTaskToDate(originalTask, targetDateKey);

      const nextCurrent: DayRecord = {
        ...current,
        tasks: current.tasks.filter((task) => task.id !== taskId),
        updatedAt: timestamp,
      };
      updateDayState(nextCurrent);

      const operation = async (): Promise<{ movedTask: Task } | null> => {
        try {
          const repository = getProgressRepository();
          const existingTarget = await repository.getDay(targetDateKey);
          const baseTarget =
            existingTarget ?? createDayRecord(targetDateKey, profile);
          const nextTarget: DayRecord = {
            ...baseTarget,
            tasks: [...baseTarget.tasks, movedTask],
            updatedAt: timestamp,
          };

          await repository.saveDays([nextTarget, nextCurrent]);
          return { movedTask };
        } catch (error) {
          console.error("Failed to move task to next day", error);
          toast.error(`移到${nextDayLabel}没有保存成功，任务先留在原来的一天。`);
          try {
            const stored = await getProgressRepository().getDay(current.date);
            if (stored) updateDayState(stored);
          } catch {
            updateDayState(current);
          }
          return null;
        }
      };

      const result = writeQueueRef.current.then(operation, operation);
      writeQueueRef.current = result.then(
        () => undefined,
        () => undefined,
      );

      const saved = await result;
      if (!saved) return false;

      toast(`已移到${nextDayLabel}同一时间`, {
        description: "只会挪动这一项，其他没完成的任务不会被自动顺延。",
        duration: 4200,
        action: {
          label: "撤销",
          onClick: () => {
            void undoMovedTask(originalTask, saved.movedTask, targetDateKey);
          },
        },
      });

      return true;
    },
    [nextDayLabel, undoMovedTask, updateDayState],
  );

  const saveReflection = useCallback(
    async (text: string): Promise<boolean> => {
      const saved = await commitDay((day) => ({
        ...day,
        reflection: text,
        reflectionUpdatedAt: nowIso(),
      }));
      return saved !== null;
    },
    [commitDay],
  );

  const saveProfile = useCallback(
    async (nextProfile: UserProfile): Promise<UserProfile | null> => {
      const previous = profileRef.current;
      profileRef.current = nextProfile;
      setState((previousState) => ({
        ...previousState,
        profile: nextProfile,
      }));

      const operation = async (): Promise<UserProfile | null> => {
        try {
          await getProgressRepository().saveProfile(nextProfile);
          return nextProfile;
        } catch (error) {
          console.error("Failed to save profile", error);
          if (previous) {
            profileRef.current = previous;
            setState((previousState) => ({
              ...previousState,
              profile: previous,
            }));
          }
          toast.error("资料没有保存成功，请再试一次。");
          return null;
        }
      };

      const result = writeQueueRef.current.then(operation, operation);
      writeQueueRef.current = result.then(
        () => undefined,
        () => undefined,
      );
      return result;
    },
    [],
  );

  return {
    dateKey,
    ready: state.ready,
    error: state.error,
    profile: state.profile,
    day: state.day,
    reload,
    toggleTask,
    skipTask,
    restoreTask,
    addTask,
    updateTask,
    deleteTask,
    moveTaskToNextDay,
    changeDayMode,
    saveReflection,
    saveProfile,
  };
}

export type DayRecordController = ReturnType<typeof useDayRecord>;
