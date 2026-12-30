"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Info, LoaderCircle, ShieldCheck } from "lucide-react";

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
import { formatHeaderDate } from "@/lib/date";
import { validateWeightDate } from "@/lib/domain/fitness-validation";
import { parseWeightInput } from "@/lib/domain/validation";
import type { WeightLog } from "@/lib/domain/types";

interface FitnessWeightSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialDate: string;
  todayKey: string;
  startingWeightKg: number;
  weights: WeightLog[];
  onSave: (dateKey: string, weightKg: number) => Promise<boolean>;
}

export function FitnessWeightSheet({
  open,
  onOpenChange,
  initialDate,
  todayKey,
  startingWeightKg,
  weights,
  onSave,
}: FitnessWeightSheetProps) {
  const [dateValue, setDateValue] = useState(initialDate);
  const [weightText, setWeightText] = useState("");
  const [dateError, setDateError] = useState<string | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const weightRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const initialExisting = weights.find((log) => log.date === initialDate);
    setDateValue(initialDate);
    setWeightText(
      initialExisting ? initialExisting.weightKg.toFixed(1) : "",
    );
    setDateError(null);
    setWeightError(null);
    setSubmitting(false);
  }, [open, initialDate, weights]);

  const existingForDate = weights.find((log) => log.date === dateValue) ?? null;

  const handleDateChange = (nextDate: string) => {
    setDateValue(nextDate);
    setDateError(null);
    const existing = weights.find((log) => log.date === nextDate);
    setWeightText(existing ? existing.weightKg.toFixed(1) : "");
    setWeightError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextDateError = validateWeightDate(dateValue, todayKey);
    const parsed = parseWeightInput(weightText);
    setDateError(nextDateError);
    setWeightError(nextDateError ? null : parsed.error ?? null);

    if (nextDateError || parsed.error || parsed.weightKg === undefined) return;

    setSubmitting(true);
    const saved = await onSave(dateValue, parsed.weightKg);
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[480px]">
        <SheetHeader className="pr-14">
          <SheetTitle>记录体重</SheetTitle>
          <SheetDescription>
            只记录真实数字，不生成估算。可以记录今天，也可以补记过去某一天。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <Label htmlFor="fitness-weight-date" className="mb-2">
                记录日期
              </Label>
              <Input
                id="fitness-weight-date"
                data-testid="fitness-weight-date-input"
                type="date"
                max={todayKey}
                value={dateValue}
                onChange={(event) => handleDateChange(event.target.value)}
                aria-invalid={Boolean(dateError)}
                aria-describedby={
                  dateError ? "fitness-weight-date-error" : undefined
                }
                className="tabular"
              />
              {dateError ? (
                <p
                  id="fitness-weight-date-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {dateError}
                </p>
              ) : (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  {formatHeaderDate(dateValue)} · 只能记录今天或过去的日子
                </p>
              )}
            </div>

            <div className="mt-4 rounded-[24px] bg-[#f8f6f1] px-5 py-5">
              <label
                htmlFor="fitness-weight-value"
                className="block text-center text-[12.5px] font-medium text-ink-soft"
              >
                这一天的体重
              </label>

              <div className="mt-2 flex items-end justify-center gap-2">
                <input
                  ref={weightRef}
                  id="fitness-weight-value"
                  data-testid="fitness-weight-input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  maxLength={5}
                  value={weightText}
                  onChange={(event) => {
                    setWeightText(event.target.value);
                    if (weightError) setWeightError(null);
                  }}
                  placeholder="52.0"
                  aria-invalid={Boolean(weightError)}
                  aria-describedby={
                    weightError ? "fitness-weight-error" : "fitness-weight-help"
                  }
                  className="w-[148px] rounded-xl border-0 bg-transparent px-2 py-1 text-center text-[46px] leading-none font-semibold tracking-[-0.035em] text-foreground outline-none transition-colors tabular placeholder:text-ink-faint/35 focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-invalid:text-destructive"
                />
                <span className="pb-1.5 text-[17px] font-medium text-ink-soft">
                  kg
                </span>
              </div>

              {weightError ? (
                <p
                  id="fitness-weight-error"
                  role="alert"
                  className="mt-2 flex items-start justify-center gap-1.5 text-center text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {weightError}
                </p>
              ) : null}

              <p
                id="fitness-weight-help"
                className="mt-3 text-center text-[11.5px] leading-relaxed text-muted-foreground"
              >
                可记录 30–200 kg，最多一位小数 · 起始体重{" "}
                {startingWeightKg.toFixed(1)} kg
              </p>

              {existingForDate ? (
                <p
                  data-testid="fitness-weight-existing-note"
                  className="mt-2 text-center text-[11.5px] leading-relaxed text-fitness"
                >
                  这一天已有记录 {existingForDate.weightKg.toFixed(1)} kg，保存会更新它。
                </p>
              ) : null}
            </div>

            <div className="mt-4 space-y-2.5 rounded-2xl border border-line-soft px-4 py-3.5 text-[12px] leading-relaxed text-muted-foreground">
              <p className="flex items-start gap-2">
                <Info
                  className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
                  aria-hidden="true"
                />
                建议固定在起床后、早餐前称重；一天内的波动很正常，不需要和昨天比较。
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
                  aria-hidden="true"
                />
                数据只保存在这台设备上，首页记录的体重也会出现在这里。
              </p>
            </div>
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
              data-testid="fitness-weight-save-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {existingForDate ? "更新记录" : "保存记录"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
