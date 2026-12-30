"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Info, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { formatHeaderDate } from "@/lib/date";
import { CATEGORY_META } from "@/lib/domain/defaults";
import {
  CATEGORIES,
  type Category,
  type Task,
  type TaskDraft,
  type UserProfile,
} from "@/lib/domain/types";
import { validateTaskDraft } from "@/lib/domain/validation";
import { cn } from "@/lib/utils";

import type { TaskValidationResult } from "@/lib/domain/validation";

import { CATEGORY_VISUAL } from "./presentation";

const CATEGORY_DEFAULT_TIMES: Record<
  Category,
  { startTime: string; endTime: string }
> = {
  study: { startTime: "10:00", endTime: "10:30" },
  career: { startTime: "13:00", endTime: "13:30" },
  fitness: { startTime: "15:30", endTime: "16:00" },
};

function createEmptyDraft(category: Category): TaskDraft {
  return {
    title: "",
    category,
    ...CATEGORY_DEFAULT_TIMES[category],
    notes: "",
  };
}

interface TaskFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  dateKey: string;
  profile: UserProfile;
  existingTasks: Task[];
  initialCategory: Category | null;
  /** Whether dateKey is today. Controls copy such as "添加到今天". */
  isToday?: boolean;
  onSave: (draft: TaskDraft) => Promise<boolean>;
}

export function TaskFormSheet({
  open,
  onOpenChange,
  task,
  dateKey,
  profile,
  existingTasks,
  initialCategory,
  isToday = true,
  onSave,
}: TaskFormSheetProps) {
  const [draft, setDraft] = useState<TaskDraft>(() =>
    createEmptyDraft(initialCategory ?? "study"),
  );
  const [errors, setErrors] = useState<TaskValidationResult["errors"]>({});
  const [hints, setHints] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const startInputRef = useRef<HTMLInputElement>(null);
  const endInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;

    if (task) {
      setDraft({
        title: task.title,
        category: task.category,
        startTime: task.startTime,
        endTime: task.endTime,
        notes: task.notes,
      });
    } else {
      setDraft(createEmptyDraft(initialCategory ?? "study"));
    }
    setErrors({});
    setHints([]);
    setSubmitting(false);
  }, [open, task, initialCategory]);

  const updateDraft = (patch: Partial<TaskDraft>) => {
    setDraft((previous) => ({ ...previous, ...patch }));

    if (patch.title !== undefined) {
      setErrors((previous) => ({ ...previous, title: undefined }));
    }
    if (patch.startTime !== undefined || patch.endTime !== undefined) {
      setErrors((previous) => ({ ...previous, time: undefined }));
    }
    if (patch.notes !== undefined) {
      setErrors((previous) => ({ ...previous, notes: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateTaskDraft(draft, profile, existingTasks, task?.id);
    setErrors(result.errors);
    setHints(result.hints);

    if (!result.ok) {
      if (result.errors.title) {
        titleInputRef.current?.focus();
      } else if (result.errors.time) {
        startInputRef.current?.focus();
      }
      return;
    }

    setSubmitting(true);
    const saved = await onSave(result.value);

    if (saved) {
      toast.success(
        task ? "任务已更新。" : isToday ? "已添加到今天。" : "已添加到这一天。",
        { duration: 2000 },
      );
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  const isEditing = task !== null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[520px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{isEditing ? "编辑任务" : "添加一件小事"}</SheetTitle>
          <SheetDescription>
            {formatHeaderDate(dateKey)} ·{" "}
            {isEditing
              ? "调整名称、时间或备注，保存后立即生效。"
              : isToday
                ? "不用写得很满，一件小事就够。"
                : "把安排放进这一天，首页也会同步看到。"}
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-3 pb-6">
            {/* Title */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="task-title">任务名称</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {draft.title.length}/40
                </span>
              </div>
              <Input
                ref={titleInputRef}
                id="task-title"
                name="title"
                data-testid="task-title-input"
                value={draft.title}
                onChange={(event) => updateDraft({ title: event.target.value })}
                placeholder="例如：整理 3 个国企岗位"
                maxLength={40}
                autoComplete="off"
                enterKeyHint="done"
                autoFocus={!isEditing}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? "task-title-error" : undefined}
              />
              {errors.title ? (
                <p
                  id="task-title-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {errors.title}
                </p>
              ) : null}
            </div>

            {/* Category */}
            <div>
              <Label id="task-category-label" className="mb-2">
                所属类别
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="task-category-label"
                className="grid grid-cols-3 gap-2"
              >
                {CATEGORIES.map((category) => {
                  const meta = CATEGORY_META[category];
                  const visual = CATEGORY_VISUAL[category];
                  const Icon = visual.icon;
                  const selected = draft.category === category;

                  return (
                    <button
                      key={category}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`task-category-${category}`}
                      onClick={() => updateDraft({ category })}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-2xl border text-[12.5px] font-medium outline-none transition-all active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                        selected
                          ? cn(
                              "border-transparent ring-[1.5px] ring-current/20",
                              visual.bgSoft,
                              visual.text,
                            )
                          : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                      )}
                    >
                      <Icon
                        className="size-4"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
              {errors.category ? (
                <p
                  role="alert"
                  className="mt-1.5 text-[12px] text-destructive"
                >
                  {errors.category}
                </p>
              ) : null}
            </div>

            {/* Time */}
            <div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="task-start" className="mb-2">
                    开始时间
                  </Label>
                  <Input
                    ref={startInputRef}
                    id="task-start"
                    name="startTime"
                    data-testid="task-start-input"
                    type="time"
                    step={300}
                    value={draft.startTime}
                    onChange={(event) =>
                      updateDraft({ startTime: event.target.value })
                    }
                    aria-invalid={Boolean(errors.time)}
                    aria-describedby={errors.time ? "task-time-error" : undefined}
                    className="tabular"
                  />
                </div>
                <div>
                  <Label htmlFor="task-end" className="mb-2">
                    结束时间
                  </Label>
                  <Input
                    ref={endInputRef}
                    id="task-end"
                    name="endTime"
                    data-testid="task-end-input"
                    type="time"
                    step={300}
                    value={draft.endTime}
                    onChange={(event) =>
                      updateDraft({ endTime: event.target.value })
                    }
                    aria-invalid={Boolean(errors.time)}
                    aria-describedby={errors.time ? "task-time-error" : undefined}
                    className="tabular"
                  />
                </div>
              </div>
              {errors.time ? (
                <p
                  id="task-time-error"
                  role="alert"
                  className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {errors.time}
                </p>
              ) : null}
            </div>

            {/* Notes */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="task-notes">备注</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {draft.notes.length}/160
                </span>
              </div>
              <Textarea
                id="task-notes"
                name="notes"
                data-testid="task-notes-input"
                value={draft.notes}
                onChange={(event) => updateDraft({ notes: event.target.value })}
                placeholder="补充一点上下文，之后回看会更轻松。（可选）"
                maxLength={160}
                rows={3}
                className="min-h-[88px]"
                aria-invalid={Boolean(errors.notes)}
              />
              {errors.notes ? (
                <p
                  role="alert"
                  className="mt-1.5 text-[12px] text-destructive"
                >
                  {errors.notes}
                </p>
              ) : null}
            </div>

            {hints.length > 0 ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-2xl border border-[#eee4d5] bg-[#fbf7f0] px-3.5 py-3 text-[12px] leading-relaxed text-[#7b6a56]"
              >
                <Info
                  className="mt-0.5 size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  {hints.map((hint) => (
                    <p key={hint}>{hint}</p>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <SheetFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              className="h-12 w-full sm:h-11 sm:w-auto"
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              data-testid="task-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {isEditing ? "保存修改" : isToday ? "添加到今天" : "添加到这一天"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
