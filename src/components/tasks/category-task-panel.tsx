"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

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
import { Button } from "@/components/ui/button";
import { TaskFormSheet } from "@/components/home/task-form-sheet";
import { CATEGORY_VISUAL } from "@/components/home/presentation";
import { SectionHeading } from "@/components/home/section-heading";
import { TaskItem } from "@/components/home/task-item";
import { CATEGORY_META } from "@/lib/domain/defaults";
import { countTasks, sortTasks } from "@/lib/domain/planner";
import type {
  Category,
  Task,
  TaskDraft,
  UserProfile,
} from "@/lib/domain/types";

interface CategoryTaskPanelProps {
  category: Category;
  allTasks: Task[];
  dateKey: string;
  isToday: boolean;
  profile: UserProfile;
  title: string;
  emptyTitle: string;
  emptyBody: string;
  addLabel?: string;
  moveLabel?: string;
  className?: string;
  hideHeading?: boolean;
  onAdd: (draft: TaskDraft) => Promise<boolean>;
  onUpdate: (taskId: string, draft: TaskDraft) => Promise<boolean>;
  onDelete: (taskId: string) => Promise<boolean>;
  onToggle: (taskId: string) => void;
  onSkip: (taskId: string) => void;
  onRestore: (taskId: string) => void;
  onMove: (taskId: string) => void;
}

/**
 * Reusable category-filtered task panel shared by the study and career
 * modules. It edits the same DayRecord that powers the dashboard.
 */
export function CategoryTaskPanel({
  category,
  allTasks,
  dateKey,
  isToday,
  profile,
  title,
  emptyTitle,
  emptyBody,
  addLabel = "添加任务",
  moveLabel = "移到明天",
  className,
  hideHeading = false,
  onAdd,
  onUpdate,
  onDelete,
  onToggle,
  onSkip,
  onRestore,
  onMove,
}: CategoryTaskPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const meta = CATEGORY_META[category];
  const visual = CATEGORY_VISUAL[category];
  const Icon = visual.icon;
  const categoryTasks = sortTasks(
    allTasks.filter((task) => task.category === category),
  );
  const counts = countTasks(categoryTasks);

  const metaText =
    counts.active > 0
      ? `已完成 ${counts.completed} / ${counts.active}${counts.skipped > 0 ? ` · 已跳过 ${counts.skipped}` : ""}`
      : counts.skipped > 0
        ? `已跳过 ${counts.skipped} 项`
        : "还没有任务";

  const openAdd = () => {
    setEditingTask(null);
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const handleSave = async (draft: TaskDraft): Promise<boolean> => {
    if (editingTask) {
      return onUpdate(editingTask.id, draft);
    }
    return onAdd(draft);
  };

  const confirmDelete = () => {
    const task = taskToDelete;
    setTaskToDelete(null);
    if (task) {
      void onDelete(task.id);
    }
  };

  return (
    <section
      aria-label={title}
      className={className}
      data-testid={`category-task-panel-${category}`}
    >
      {!hideHeading ? (
        <SectionHeading
          title={title}
          meta={metaText}
          metaTestId={`category-task-progress-${category}`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openAdd}
              data-testid={`add-${category}-task-button`}
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              添加
            </Button>
          }
        />
      ) : null}

      <div className="paper-card rounded-card p-2 sm:p-2.5">
        {categoryTasks.length > 0 ? (
          <ul aria-label={`${meta.label}任务清单`} className="flex flex-col gap-0.5">
            {categoryTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={onToggle}
                onEdit={openEdit}
                onSkip={onSkip}
                onRestore={onRestore}
                onMove={onMove}
                onDeleteRequest={setTaskToDelete}
                moveLabel={moveLabel}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center px-5 py-9 text-center">
            <span
              aria-hidden="true"
              className={`flex size-12 items-center justify-center rounded-full ${visual.bgSoft} ${visual.text}`}
            >
              <Icon className="size-5" strokeWidth={1.8} />
            </span>
            <p className="mt-3.5 text-[15px] font-medium text-foreground">
              {emptyTitle}
            </p>
            <p className="mt-1.5 max-w-[280px] text-[12.5px] leading-relaxed text-muted-foreground">
              {emptyBody}
            </p>
            <Button
              type="button"
              size="sm"
              variant="soft"
              onClick={openAdd}
              data-testid={`empty-add-${category}-task-button`}
              className="mt-4 h-9 px-4 text-[12.5px]"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              {addLabel}
            </Button>
          </div>
        )}
      </div>

      <TaskFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        task={editingTask}
        dateKey={dateKey}
        profile={profile}
        existingTasks={allTasks}
        initialCategory={category}
        isToday={isToday}
        onSave={handleSave}
      />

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
                  「{taskToDelete.title}」会从这一天移除，删除后无法恢复。
                  {taskToDelete.status === "completed"
                    ? " 它已计入完成进度，删除后完成率也会随之更新。"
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
              onClick={confirmDelete}
              data-testid="confirm-delete-panel-task-button"
              className="bg-destructive text-destructive-foreground shadow-none hover:bg-[#9d594d]"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
