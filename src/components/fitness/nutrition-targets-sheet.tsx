"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Info, LoaderCircle } from "lucide-react";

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
import { nowIso } from "@/lib/date";
import {
  validateNutritionTargetsForm,
  type NutritionTargetsFormValues,
} from "@/lib/domain/fitness-validation";
import { getDerivedCarbTarget } from "@/lib/domain/nutrition";
import type { NutritionTargets } from "@/lib/domain/types";

interface NutritionTargetsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targets: NutritionTargets;
  onSave: (targets: NutritionTargets) => Promise<boolean>;
}

export function NutritionTargetsSheet({
  open,
  onOpenChange,
  targets,
  onSave,
}: NutritionTargetsSheetProps) {
  const [values, setValues] = useState<NutritionTargetsFormValues>({
    calories: String(targets.calories),
    proteinMin: String(targets.proteinMin),
    proteinMax: String(targets.proteinMax),
    fatMin: String(targets.fatMin),
    fatMax: String(targets.fatMax),
  });
  const [errors, setErrors] = useState<
    ReturnType<typeof validateNutritionTargetsForm>["errors"]
  >({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues({
      calories: String(targets.calories),
      proteinMin: String(targets.proteinMin),
      proteinMax: String(targets.proteinMax),
      fatMin: String(targets.fatMin),
      fatMax: String(targets.fatMax),
    });
    setErrors({});
    setSubmitting(false);
  }, [open, targets]);

  const updateField = (key: keyof NutritionTargetsFormValues, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateNutritionTargetsForm(values, nowIso());
    setErrors(result.errors);
    if (!result.ok) return;

    setSubmitting(true);
    const saved = await onSave(result.value);
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  const carbPreview =
    /^\d{3,4}$/.test(values.calories) &&
    /^\d{2,3}$/.test(values.proteinMin) &&
    /^\d{2,3}$/.test(values.proteinMax) &&
    /^\d{2,3}$/.test(values.fatMin) &&
    /^\d{2,3}$/.test(values.fatMax)
      ? getDerivedCarbTarget({
          calories: Number(values.calories),
          proteinMin: Number(values.proteinMin),
          proteinMax: Number(values.proteinMax),
          fatMin: Number(values.fatMin),
          fatMax: Number(values.fatMax),
          updatedAt: "",
        })
      : null;

  const fieldError = (key: keyof NutritionTargetsFormValues) =>
    errors[key] ? (
      <p
        role="alert"
        className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
      >
        <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        {errors[key]}
      </p>
    ) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[500px]">
        <SheetHeader className="pr-14">
          <SheetTitle>调整营养目标</SheetTitle>
          <SheetDescription>
            这些只是试行参考值，不是医疗处方。按自己的食量、饥饿感和体重变化慢慢调整。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <Label htmlFor="target-calories" className="mb-2">
                每日热量目标（kcal）
              </Label>
              <Input
                id="target-calories"
                data-testid="target-calories-input"
                inputMode="numeric"
                value={values.calories}
                onChange={(event) =>
                  updateField("calories", event.target.value.replace(/\D/g, "").slice(0, 4))
                }
                aria-invalid={Boolean(errors.calories)}
                className="tabular"
              />
              {fieldError("calories")}
            </div>

            <div>
              <Label className="mb-2">蛋白质目标范围（g）</Label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Input
                    aria-label="蛋白质下限"
                    data-testid="target-protein-min-input"
                    inputMode="numeric"
                    value={values.proteinMin}
                    onChange={(event) =>
                      updateField(
                        "proteinMin",
                        event.target.value.replace(/\D/g, "").slice(0, 3),
                      )
                    }
                    placeholder="下限"
                    aria-invalid={Boolean(errors.proteinMin)}
                    className="tabular"
                  />
                  <span className="mt-1.5 block px-1 text-[11px] leading-none text-ink-faint">
                    下限（至少）
                  </span>
                  {fieldError("proteinMin")}
                </div>
                <div>
                  <Input
                    aria-label="蛋白质上限"
                    data-testid="target-protein-max-input"
                    inputMode="numeric"
                    value={values.proteinMax}
                    onChange={(event) =>
                      updateField(
                        "proteinMax",
                        event.target.value.replace(/\D/g, "").slice(0, 3),
                      )
                    }
                    placeholder="上限"
                    aria-invalid={Boolean(errors.proteinMax)}
                    className="tabular"
                  />
                  <span className="mt-1.5 block px-1 text-[11px] leading-none text-ink-faint">
                    上限（争取）
                  </span>
                  {fieldError("proteinMax")}
                </div>
              </div>
            </div>

            <div>
              <Label className="mb-2">脂肪目标范围（g）</Label>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Input
                    aria-label="脂肪下限"
                    data-testid="target-fat-min-input"
                    inputMode="numeric"
                    value={values.fatMin}
                    onChange={(event) =>
                      updateField(
                        "fatMin",
                        event.target.value.replace(/\D/g, "").slice(0, 3),
                      )
                    }
                    placeholder="下限"
                    aria-invalid={Boolean(errors.fatMin)}
                    className="tabular"
                  />
                  <span className="mt-1.5 block px-1 text-[11px] leading-none text-ink-faint">
                    下限
                  </span>
                  {fieldError("fatMin")}
                </div>
                <div>
                  <Input
                    aria-label="脂肪上限"
                    data-testid="target-fat-max-input"
                    inputMode="numeric"
                    value={values.fatMax}
                    onChange={(event) =>
                      updateField(
                        "fatMax",
                        event.target.value.replace(/\D/g, "").slice(0, 3),
                      )
                    }
                    placeholder="上限"
                    aria-invalid={Boolean(errors.fatMax)}
                    className="tabular"
                  />
                  <span className="mt-1.5 block px-1 text-[11px] leading-none text-ink-faint">
                    上限
                  </span>
                  {fieldError("fatMax")}
                </div>
              </div>
            </div>

            <div className="rounded-[20px] bg-accent/70 px-4 py-3.5">
              <p className="text-[11.5px] leading-none font-medium text-ink-soft">
                碳水化合物参考
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
                按当前目标，碳水大约需要{" "}
                <span className="text-[17px] font-semibold text-foreground tabular">
                  {carbPreview === null ? "—" : `${carbPreview} g`}
                </span>
                ，根据总热量自动调整，不需要单独设定。
              </p>
            </div>

            <div className="flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft">
              <Info className="mt-0.5 size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
              如果最近体重持续下降、训练总是没力气，或者吃得很撑不舒服，可以小幅调整目标，必要时咨询专业人士。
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
              data-testid="target-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              保存目标
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
