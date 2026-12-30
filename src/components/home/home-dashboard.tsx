"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTodayDashboard } from "@/hooks/use-today-dashboard";
import { DAY_MODE_META } from "@/lib/domain/defaults";
import type {
  Category,
  DayMode,
  Task,
  TaskDraft,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { DailyReflection } from "./daily-reflection";
import { DayModeSheet } from "./day-mode-sheet";
import { GoalCards } from "./goal-cards";
import { HomeErrorState, HomeSkeleton } from "./home-states";
import { HomeHeader } from "./home-header";
import { MODE_VISUAL } from "./presentation";
import { ScheduleTimeline } from "./schedule-timeline";
import { SectionHeading } from "./section-heading";
import { TaskFormSheet } from "./task-form-sheet";
import { TaskList } from "./task-list";
import { WeightCard } from "./weight-card";
import { WeightSheet } from "./weight-sheet";

export function HomeDashboard() {
  const dashboard = useTodayDashboard();

  const [now, setNow] = useState<Date | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<Category | null>(null);

  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const [modeSheetOpen, setModeSheetOpen] = useState(false);
  const [pendingMode, setPendingMode] = useState<DayMode | null>(null);

  const [weightSheetOpen, setWeightSheetOpen] = useState(false);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const interval = window.setInterval(tick, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  if (!now || !dashboard.ready) {
    return <HomeSkeleton />;
  }

  if (
    dashboard.error ||
    !dashboard.profile ||
    !dashboard.day ||
    !dashboard.todayKey
  ) {
    return (
      <HomeErrorState
        message={dashboard.error ?? "还没有读取到今天的本地数据。"}
        onRetry={dashboard.retry}
      />
    );
  }

  const profile = dashboard.profile;
  const day = dashboard.day;
  const dateKey = dashboard.todayKey;
  const weights = dashboard.weights;

  const todayLog = weights.find((entry) => entry.date === dateKey) ?? null;

  const openAddTask = () => {
    setEditingTask(null);
    setTaskSheetOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskSheetOpen(true);
  };

  const handleSaveTask = async (draft: TaskDraft): Promise<boolean> => {
    if (editingTask) {
      return dashboard.updateTask(editingTask.id, draft);
    }
    const created = await dashboard.addTask(draft);
    return created !== null;
  };

  const handleSelectCategory = (category: Category) => {
    const next = categoryFilter === category ? null : category;
    setCategoryFilter(next);
    if (next) {
      window.requestAnimationFrame(() => {
        document
          .getElementById("today-tasks")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  };

  const handleRequestSwitchMode = (mode: DayMode) => {
    if (mode === day.mode) return;

    const hasTemplateTasks = day.tasks.some(
      (task) => task.source === "template",
    );

    if (hasTemplateTasks) {
      setPendingMode(mode);
      return;
    }

    setModeSheetOpen(false);
    void dashboard.changeMode(mode);
  };

  const handleConfirmModeSwitch = () => {
    const mode = pendingMode;
    setPendingMode(null);
    setModeSheetOpen(false);
    if (mode) {
      void dashboard.changeMode(mode);
    }
  };

  const handleConfirmDelete = () => {
    const task = taskToDelete;
    setTaskToDelete(null);
    if (task) {
      void dashboard.deleteTask(task.id);
    }
  };

  const pendingModeVisual = pendingMode ? MODE_VISUAL[pendingMode] : null;
  const PendingModeIcon = pendingModeVisual?.icon;

  return (
    <>
      <main className="mx-auto w-full max-w-[1120px] px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10 lg:px-10">
        <div className="animate-soft-in">
          <HomeHeader
            dateKey={dateKey}
            mode={day.mode}
            now={now}
            onOpenMode={() => setModeSheetOpen(true)}
          />

          <div className="mt-7 grid gap-8 lg:mt-9 lg:grid-cols-12 lg:gap-x-8 xl:gap-x-10">
            <div className="space-y-8 lg:col-span-7">
              <GoalCards
                tasks={day.tasks}
                mode={day.mode}
                activeCategory={categoryFilter}
                onSelectCategory={handleSelectCategory}
              />

              <TaskList
                tasks={day.tasks}
                mode={day.mode}
                categoryFilter={categoryFilter}
                onClearFilter={() => setCategoryFilter(null)}
                onAdd={openAddTask}
                onToggle={(taskId) => {
                  void dashboard.toggleTask(taskId);
                }}
                onEdit={openEditTask}
                onSkip={(taskId) => {
                  void dashboard.skipTask(taskId);
                }}
                onRestore={(taskId) => {
                  void dashboard.restoreTask(taskId);
                }}
                onMove={(taskId) => {
                  void dashboard.moveTaskToTomorrow(taskId);
                }}
                onDeleteRequest={(task) => setTaskToDelete(task)}
              />
            </div>

            <div className="space-y-5 lg:col-span-5">
              <section aria-labelledby="schedule-heading">
                <SectionHeading
                  id="schedule-heading"
                  title="今日时间安排"
                  meta={
                    day.mode === "rest" ? "今天不排任务" : "有留白，也有重点"
                  }
                />
                <ScheduleTimeline day={day} profile={profile} now={now} />
              </section>

              <WeightCard
                dateKey={dateKey}
                profile={profile}
                weights={weights}
                onOpen={() => setWeightSheetOpen(true)}
              />

              <DailyReflection
                dateKey={dateKey}
                value={day.reflection}
                onSave={dashboard.saveReflection}
              />
            </div>
          </div>
        </div>
      </main>

      <TaskFormSheet
        open={taskSheetOpen}
        onOpenChange={setTaskSheetOpen}
        task={editingTask}
        dateKey={dateKey}
        profile={profile}
        existingTasks={day.tasks}
        initialCategory={categoryFilter}
        onSave={handleSaveTask}
      />

      <DayModeSheet
        open={modeSheetOpen}
        onOpenChange={setModeSheetOpen}
        currentMode={day.mode}
        onRequestSwitch={handleRequestSwitchMode}
      />

      <WeightSheet
        open={weightSheetOpen}
        onOpenChange={setWeightSheetOpen}
        dateKey={dateKey}
        profile={profile}
        todayLog={todayLog}
        onSave={dashboard.saveWeight}
      />

      <AlertDialog
        open={pendingMode !== null}
        onOpenChange={(open) => {
          if (!open) setPendingMode(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            {PendingModeIcon && pendingModeVisual ? (
              <span
                aria-hidden="true"
                className={cn(
                  "mb-1 flex size-11 items-center justify-center rounded-full",
                  pendingModeVisual.chip,
                )}
              >
                <PendingModeIcon className="size-[19px]" strokeWidth={1.85} />
              </span>
            ) : null}
            <AlertDialogTitle>
              {pendingMode
                ? `切换到${DAY_MODE_META[pendingMode].label}？`
                : "切换今天的节奏？"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingMode
                ? `今天的自动任务会按「${DAY_MODE_META[pendingMode].title}」重新生成。自动任务里已完成或跳过的记录不会保留；你手动添加或改期的任务会保留。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>再想想</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmModeSwitch}>
              切换节奏
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={taskToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setTaskToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <span
              aria-hidden="true"
              className="mb-1 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive"
            >
              <Trash2 className="size-[18px]" strokeWidth={1.85} />
            </span>
            <AlertDialogTitle>删除这项任务？</AlertDialogTitle>
            <AlertDialogDescription>
              {taskToDelete ? (
                <>
                  「{taskToDelete.title}」会从今天移除，删除后无法恢复。
                  {taskToDelete.status === "completed"
                    ? " 它已计入今天的完成进度，删除后完成率也会随之更新。"
                    : ""}
                </>
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留任务</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              data-testid="confirm-delete-button"
              className="bg-destructive text-destructive-foreground shadow-none hover:bg-[#9d594d]"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
