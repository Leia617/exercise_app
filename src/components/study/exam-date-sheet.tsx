"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CalendarDays, LoaderCircle } from "lucide-react";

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
import { addDaysToKey, formatLongDate } from "@/lib/date";
import { validateExamDate } from "@/lib/domain/module-validation";

interface ExamDateSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentDate: string | null;
  todayKey: string;
  onSave: (examDate: string | null) => Promise<boolean>;
}

const QUICK_OFFSETS = [
  { days: 30, label: "约 1 个月后" },
  { days: 60, label: "约 2 个月后" },
  { days: 90, label: "约 3 个月后" },
] as const;

export function ExamDateSheet({
  open,
  onOpenChange,
  currentDate,
  todayKey,
  onSave,
}: ExamDateSheetProps) {
  const [value, setValue] = useState(currentDate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValue(currentDate ?? "");
    setError(null);
    setSubmitting(false);
  }, [open, currentDate]);

  const submitDate = async (dateValue: string | null) => {
    if (submitting) return;
    if (dateValue !== null) {
      const validationError = validateExamDate(dateValue, todayKey);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setSubmitting(true);
    const saved = await onSave(dateValue);
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitDate(value.trim() ? value : null);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[480px]">
        <SheetHeader className="pr-14">
          <SheetTitle>设置考试日期</SheetTitle>
          <SheetDescription>
            预计 3 个月内参加考试。设置后会显示在备考首页，随时可以修改或清除。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6">
            <div className="rounded-[24px] bg-[#f8f6f1] p-5">
              <Label htmlFor="exam-date" className="mb-2.5">
                <CalendarDays
                  className="size-3.5 text-ink-faint"
                  aria-hidden="true"
                />
                考试日期
              </Label>
              <Input
                id="exam-date"
                data-testid="exam-date-input"
                type="date"
                min={todayKey}
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "exam-date-error" : "exam-date-help"}
                className="h-12 bg-card text-[16px] tabular"
                autoFocus
              />

              {error ? (
                <p
                  id="exam-date-error"
                  role="alert"
                  className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {error}
                </p>
              ) : null}

              <p
                id="exam-date-help"
                className="mt-2.5 text-[11.5px] leading-relaxed text-muted-foreground"
              >
                {value && !error
                  ? `已选择：${formatLongDate(value)}`
                  : "还没有确定具体日期也没关系，可以先留空，之后再来设置。"}
              </p>

              <div className="mt-4">
                <p className="mb-2 text-[11.5px] text-ink-faint">
                  不确定具体哪天？先用一个大概日期：
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_OFFSETS.map((item) => {
                    const quickDate = addDaysToKey(todayKey, item.days);
                    return (
                      <button
                        key={item.days}
                        type="button"
                        data-testid={`exam-date-quick-${item.days}`}
                        onClick={() => {
                          setValue(quickDate);
                          setError(null);
                        }}
                        className="inline-flex h-9 items-center rounded-full border border-border bg-card px-3 text-[12px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-95"
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {currentDate ? (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  data-testid="exam-date-clear"
                  disabled={submitting}
                  onClick={() => void submitDate(null)}
                  className="rounded-full px-3 py-2 text-[12px] text-ink-faint underline-offset-4 outline-none transition-colors hover:text-ink-soft hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/35 disabled:opacity-50"
                >
                  清除考试日期
                </button>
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
              disabled={submitting || !value}
              data-testid="exam-date-save"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              保存日期
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
