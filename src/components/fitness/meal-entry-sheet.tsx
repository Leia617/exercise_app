"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ChevronDown,
  LoaderCircle,
  Star,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import { validateServingsInput } from "@/lib/domain/fitness-validation";
import {
  MEAL_META,
  formatMacro,
  roundNutrition,
  sortFoods,
} from "@/lib/domain/nutrition";
import {
  MEAL_SLOTS,
  type FoodItem,
  type MealEntry,
  type MealEntryDraft,
  type MealSlot,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

interface FoodSnapshot {
  foodId: string | null;
  name: string;
  servingLabel: string;
  caloriesPerServing: number;
  proteinPerServing: number;
  fatPerServing: number;
  carbsPerServing: number;
}

const QUICK_SERVINGS = [0.5, 1, 1.5, 2];

interface MealEntrySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dateKey: string;
  initialMeal: MealSlot;
  entry: MealEntry | null;
  foods: FoodItem[];
  onSave: (
    draft: MealEntryDraft,
    entryId: string | null,
  ) => Promise<MealEntry | null>;
}

export function MealEntrySheet({
  open,
  onOpenChange,
  dateKey,
  initialMeal,
  entry,
  foods,
  onSave,
}: MealEntrySheetProps) {
  const [mealSlot, setMealSlot] = useState<MealSlot>(initialMeal);
  const [selectedFoodId, setSelectedFoodId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<FoodSnapshot | null>(null);
  const [servingsText, setServingsText] = useState("1");
  const [errors, setErrors] = useState<{ food?: string; servings?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const sortedFoods = sortFoods(foods);

  useEffect(() => {
    if (!open) return;
    if (entry) {
      setMealSlot(entry.meal);
      setSelectedFoodId(entry.foodId);
      setSnapshot({
        foodId: entry.foodId,
        name: entry.name,
        servingLabel: entry.servingLabel,
        caloriesPerServing: entry.caloriesPerServing,
        proteinPerServing: entry.proteinPerServing,
        fatPerServing: entry.fatPerServing,
        carbsPerServing: entry.carbsPerServing,
      });
      setServingsText(String(entry.servings));
    } else {
      setMealSlot(initialMeal);
      setSelectedFoodId(null);
      setSnapshot(null);
      setServingsText("1");
    }
    setErrors({});
    setSubmitting(false);
  }, [open, entry, initialMeal]);

  const selectFood = (food: FoodItem) => {
    setSelectedFoodId(food.id);
    setSnapshot({
      foodId: food.id,
      name: food.name,
      servingLabel: food.servingLabel,
      caloriesPerServing: food.calories,
      proteinPerServing: food.protein,
      fatPerServing: food.fat,
      carbsPerServing: food.carbs,
    });
    setErrors((previous) => ({ ...previous, food: undefined }));
  };

  const parsedServings = validateServingsInput(servingsText);
  const preview =
    snapshot && parsedServings.servings !== undefined
      ? {
          calories: roundNutrition(
            snapshot.caloriesPerServing * parsedServings.servings,
          ),
          protein: roundNutrition(
            snapshot.proteinPerServing * parsedServings.servings,
          ),
          fat: roundNutrition(snapshot.fatPerServing * parsedServings.servings),
          carbs: roundNutrition(
            snapshot.carbsPerServing * parsedServings.servings,
          ),
        }
      : null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: { food?: string; servings?: string } = {};
    if (!snapshot) {
      nextErrors.food = "先选一种食物，再填写吃了多少。";
    }
    if (parsedServings.error || parsedServings.servings === undefined) {
      nextErrors.servings =
        parsedServings.error ?? "请填写有效的份量。";
    }
    setErrors(nextErrors);

    if (nextErrors.food || nextErrors.servings || !snapshot) return;

    setSubmitting(true);
    const saved = await onSave(
      {
        date: dateKey,
        meal: mealSlot,
        foodId: snapshot.foodId,
        name: snapshot.name,
        servingLabel: snapshot.servingLabel,
        servings: parsedServings.servings!,
        caloriesPerServing: snapshot.caloriesPerServing,
        proteinPerServing: snapshot.proteinPerServing,
        fatPerServing: snapshot.fatPerServing,
        carbsPerServing: snapshot.carbsPerServing,
      },
      entry?.id ?? null,
    );

    if (saved) {
      toast.success(
        entry
          ? "饮食记录已更新。"
          : `已记录到${MEAL_META[mealSlot].label}。`,
        { duration: 1800 },
      );
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[560px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{entry ? "编辑饮食记录" : "记录一餐"}</SheetTitle>
          <SheetDescription>
            {formatHeaderDate(dateKey)} · 按实际吃的份量记录，食量小可以选 0.5 份。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <Label htmlFor="meal-slot" className="mb-2">
                哪一餐
              </Label>
              <div className="relative">
                <select
                  id="meal-slot"
                  data-testid="meal-slot-select"
                  value={mealSlot}
                  onChange={(event) =>
                    setMealSlot(event.target.value as MealSlot)
                  }
                  className="h-12 w-full appearance-none rounded-2xl border border-input bg-card px-4 pr-10 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20"
                >
                  {MEAL_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {MEAL_META[slot].label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-faint"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                {MEAL_META[mealSlot].hint}
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label>选择食物</Label>
                <span className="text-[11px] text-ink-faint">
                  常用食物排在前面
                </span>
              </div>

              {errors.food ? (
                <p
                  role="alert"
                  className="mb-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {errors.food}
                </p>
              ) : null}

              {sortedFoods.length === 0 ? (
                <div className="rounded-[20px] border border-dashed border-border px-4 py-6 text-center text-[12.5px] leading-relaxed text-muted-foreground">
                  食物库还是空的。可以先到「食物库」里添加常吃的食物。
                </div>
              ) : (
                <div
                  role="radiogroup"
                  aria-label="选择食物"
                  className="max-h-[270px] space-y-1.5 overflow-y-auto rounded-[20px] border border-border bg-[#fbfaf7] p-2"
                >
                  {sortedFoods.map((food) => {
                    const selected = selectedFoodId === food.id;
                    return (
                      <button
                        key={food.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`meal-food-option-${food.id}`}
                        onClick={() => selectFood(food)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-[16px] border px-3 py-2.5 text-left outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-[0.99]",
                          selected
                            ? "border-primary/35 bg-accent text-accent-foreground ring-[1.5px] ring-primary/15"
                            : "border-transparent bg-card text-foreground hover:border-border",
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] leading-tight font-medium">
                              {food.name}
                            </span>
                            {food.isFavorite ? (
                              <Star
                                className="size-3 shrink-0 fill-current text-fitness"
                                aria-label="常用"
                              />
                            ) : null}
                          </span>
                          <span className="mt-1 block truncate text-[10.5px] leading-none text-ink-faint">
                            {food.servingLabel}
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-[12px] leading-none font-semibold text-foreground tabular">
                            {food.calories}
                            <span className="ml-0.5 text-[9.5px] font-normal text-ink-faint">
                              kcal
                            </span>
                          </span>
                          <span className="mt-1 block text-[10px] leading-none text-ink-faint tabular">
                            蛋白 {formatMacro(food.protein)} g
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="meal-servings" className="mb-2">
                吃了几份
              </Label>
              <div className="flex flex-wrap items-center gap-2">
                {QUICK_SERVINGS.map((value) => {
                  const active = parsedServings.servings === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      data-testid={`servings-quick-${String(value).replace(".", "_")}`}
                      onClick={() => {
                        setServingsText(String(value));
                        setErrors((previous) => ({
                          ...previous,
                          servings: undefined,
                        }));
                      }}
                      className={cn(
                        "inline-flex h-9 items-center rounded-full border px-3.5 text-[12px] font-medium outline-none transition-all active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/35",
                        active
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "border-border bg-card text-ink-soft hover:bg-secondary/55",
                      )}
                    >
                      {value} 份
                    </button>
                  );
                })}
                <div className="relative w-[96px]">
                  <input
                    id="meal-servings"
                    data-testid="meal-servings-input"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={servingsText}
                    onChange={(event) => {
                      const normalized = event.target.value.replace(",", ".");
                      if (/^\d{0,2}(\.\d?)?$/.test(normalized)) {
                        setServingsText(normalized);
                        setErrors((previous) => ({
                          ...previous,
                          servings: undefined,
                        }));
                      }
                    }}
                    aria-invalid={Boolean(errors.servings)}
                    aria-label="份量"
                    className="h-9 w-full rounded-xl border border-input bg-card px-3 pr-7 text-center text-[12.5px] font-medium text-foreground outline-none transition-[border-color,box-shadow] tabular focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 aria-invalid:border-destructive"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[10px] leading-none text-ink-faint">
                    份
                  </span>
                </div>
              </div>
              {errors.servings ? (
                <p
                  role="alert"
                  className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {errors.servings}
                </p>
              ) : (
                <p className="mt-2 text-[11.5px] leading-relaxed text-ink-faint">
                  半份写 0.5，一份半写 1.5。范围为 0.5–10 份。
                </p>
              )}
            </div>

            <div className="rounded-[22px] bg-accent/70 px-4 py-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[11px] leading-none font-medium text-ink-soft">
                  本次预计摄入
                </p>
                {snapshot ? (
                  <p className="truncate text-[10.5px] leading-none text-ink-faint">
                    {snapshot.name} × {parsedServings.servings ?? "—"} 份
                  </p>
                ) : null}
              </div>

              {preview ? (
                <>
                  <p
                    data-testid="meal-entry-preview-calories"
                    className="mt-2.5 text-[25px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular"
                  >
                    {preview.calories}
                    <span className="ml-1 text-[12px] font-medium text-ink-soft">
                      kcal
                    </span>
                  </p>
                  <p
                    data-testid="meal-entry-preview-macros"
                    className="mt-2 text-[12px] leading-relaxed text-ink-soft"
                  >
                    蛋白质 {formatMacro(preview.protein)} g · 脂肪{" "}
                    {formatMacro(preview.fat)} g · 碳水{" "}
                    {formatMacro(preview.carbs)} g
                  </p>
                </>
              ) : (
                <p className="mt-2.5 text-[12px] leading-relaxed text-ink-soft">
                  选好食物和份量后，这里会显示本次的热量与蛋白质。
                </p>
              )}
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
              disabled={submitting || sortedFoods.length === 0}
              data-testid="meal-entry-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {entry ? "保存修改" : "保存记录"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
