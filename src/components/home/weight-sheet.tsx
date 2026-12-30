"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Info,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatLongDate } from "@/lib/date";
import type { UserProfile, WeightLog } from "@/lib/domain/types";
import { parseWeightInput } from "@/lib/domain/validation";

interface WeightSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateKey: string;
  profile: UserProfile;
  todayLog: WeightLog | null;
  onSave: (weightKg: number) => Promise<boolean>;
}

export function WeightSheet({
  open,
  onOpenChange,
  dateKey,
  profile,
  todayLog,
  onSave,
}: WeightSheetProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setValue(todayLog ? todayLog.weightKg.toFixed(1) : "");
    setError(null);
    setSubmitting(false);
  }, [open, todayLog]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = parseWeightInput(value);
    if (result.error || result.weightKg === undefined) {
      setError(result.error ?? "请输入有效的体重。");
      inputRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const saved = await onSave(result.weightKg);
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[460px]">
        <SheetHeader className="pr-14">
          <SheetTitle>记录今日体重</SheetTitle>
          <SheetDescription>
            {formatLongDate(dateKey)} · 只记录真实数字，不生成估算。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-4 pb-6">
            <div className="rounded-[24px] bg-[#f8f6f1] px-5 py-5">
              <label
                htmlFor="weight-input"
                className="block text-center text-[12.5px] font-medium text-ink-soft"
              >
                今天的体重
              </label>

              <div className="mt-2 flex items-end justify-center gap-2">
                <input
                  ref={inputRef}
                  id="weight-input"
                  name="weight"
                  data-testid="weight-input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  enterKeyHint="done"
                  maxLength={5}
                  autoFocus
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="52.0"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "weight-error" : "weight-help"}
                  className="w-[148px] rounded-xl border-0 bg-transparent px-2 py-1 text-center text-[48px] leading-none font-semibold tracking-[-0.035em] text-foreground outline-none transition-colors tabular placeholder:text-ink-faint/35 focus-visible:bg-card focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-invalid:text-destructive"
                />
                <span className="pb-1.5 text-[17px] font-medium text-ink-soft">
                  kg
                </span>
              </div>

              {error ? (
                <p
                  id="weight-error"
                  role="alert"
                  className="mt-2 flex items-start justify-center gap-1.5 text-center text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {error}
                </p>
              ) : null}

              <p
                id="weight-help"
                className="mt-3 text-center text-[11.5px] leading-relaxed text-muted-foreground"
              >
                可记录 30–200 kg，最多一位小数 · 起始体重{" "}
                {profile.startingWeightKg.toFixed(1)} kg
              </p>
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
                数据只保存在这台设备上，不会发送到第三方服务。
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
              data-testid="weight-save-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {todayLog ? "更新记录" : "保存记录"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
