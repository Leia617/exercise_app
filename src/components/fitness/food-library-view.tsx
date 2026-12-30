"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";

import { SectionHeading } from "@/components/home/section-heading";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import {
  validateFoodForm,
  type FoodFormValues,
} from "@/lib/domain/fitness-validation";
import { formatMacro, sortFoods } from "@/lib/domain/nutrition";
import type { FoodDraft, FoodItem } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

interface FoodLibraryViewProps {
  foods: FoodItem[];
  onSaveFood: (draft: FoodDraft, foodId: string | null) => Promise<FoodItem | null>;
  onToggleFavorite: (foodId: string) => Promise<boolean>;
  onDeleteFood: (foodId: string) => Promise<boolean>;
}

const EMPTY_FORM: FoodFormValues = {
  name: "",
  servingLabel: "",
  calories: "",
  protein: "",
  fat: "",
  carbs: "",
  isFavorite: false,
};

interface FoodFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  food: FoodItem | null;
  onSave: (draft: FoodDraft) => Promise<boolean>;
}

function FoodFormSheet({ open, onOpenChange, food, onSave }: FoodFormSheetProps) {
  const [values, setValues] = useState<FoodFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<
    ReturnType<typeof validateFoodForm>["errors"]
  >({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      food
        ? {
            name: food.name,
            servingLabel: food.servingLabel,
            calories: String(food.calories),
            protein: String(food.protein),
            fat: String(food.fat),
            carbs: String(food.carbs),
            isFavorite: food.isFavorite,
          }
        : EMPTY_FORM,
    );
    setErrors({});
    setSubmitting(false);
  }, [open, food]);

  const updateField = (key: keyof FoodFormValues, value: string | boolean) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateFoodForm(values);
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

  const errorText = (key: keyof ReturnType<typeof validateFoodForm>["errors"]) =>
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
      <SheetContent className="gap-0 sm:max-w-[520px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{food ? "编辑食物" : "新增食物"}</SheetTitle>
          <SheetDescription>
            按常见的一人份填写估算值，营养数据仅供参考，不作为医疗建议。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="food-name">食物名称</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {values.name.length}/30
                </span>
              </div>
              <Input
                id="food-name"
                data-testid="food-name-input"
                value={values.name}
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="例如：全脂牛奶"
                maxLength={30}
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(errors.name)}
              />
              {errorText("name")}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="food-serving">一人份是多少</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {values.servingLabel.length}/30
                </span>
              </div>
              <Input
                id="food-serving"
                data-testid="food-serving-input"
                value={values.servingLabel}
                onChange={(event) =>
                  updateField("servingLabel", event.target.value)
                }
                placeholder="例如：250 ml、1 个中等、100 g 熟"
                maxLength={30}
                autoComplete="off"
                aria-invalid={Boolean(errors.servingLabel)}
              />
              {errorText("servingLabel")}
            </div>

            <div>
              <Label htmlFor="food-calories" className="mb-2">
                每份热量（kcal）
              </Label>
              <Input
                id="food-calories"
                data-testid="food-calories-input"
                inputMode="decimal"
                value={values.calories}
                onChange={(event) =>
                  updateField("calories", event.target.value)
                }
                placeholder="例如：150"
                autoComplete="off"
                aria-invalid={Boolean(errors.calories)}
                className="tabular"
              />
              {errorText("calories")}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor="food-protein" className="mb-2">
                  蛋白质（g）
                </Label>
                <Input
                  id="food-protein"
                  data-testid="food-protein-input"
                  inputMode="decimal"
                  value={values.protein}
                  onChange={(event) => updateField("protein", event.target.value)}
                  placeholder="0"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.protein)}
                  className="tabular"
                />
                {errorText("protein")}
              </div>
              <div>
                <Label htmlFor="food-fat" className="mb-2">
                  脂肪（g）
                </Label>
                <Input
                  id="food-fat"
                  data-testid="food-fat-input"
                  inputMode="decimal"
                  value={values.fat}
                  onChange={(event) => updateField("fat", event.target.value)}
                  placeholder="0"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.fat)}
                  className="tabular"
                />
                {errorText("fat")}
              </div>
              <div>
                <Label htmlFor="food-carbs" className="mb-2">
                  碳水（g）
                </Label>
                <Input
                  id="food-carbs"
                  data-testid="food-carbs-input"
                  inputMode="decimal"
                  value={values.carbs}
                  onChange={(event) => updateField("carbs", event.target.value)}
                  placeholder="0"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.carbs)}
                  className="tabular"
                />
                {errorText("carbs")}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={values.isFavorite}
              data-testid="food-favorite-toggle"
              onClick={() => updateField("isFavorite", !values.isFavorite)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-[20px] border px-4 py-3.5 text-left outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/35",
                values.isFavorite
                  ? "border-fitness/25 bg-fitness-wash"
                  : "border-border bg-card hover:bg-secondary/35",
              )}
            >
              <span className="flex items-center gap-2.5">
                <Star
                  className={cn(
                    "size-4",
                    values.isFavorite
                      ? "fill-current text-fitness"
                      : "text-ink-faint",
                  )}
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-[13px] leading-tight font-medium text-foreground">
                    设为常用食物
                  </span>
                  <span className="mt-1 block text-[11px] leading-none text-ink-faint">
                    记录饮食时会排在食物列表前面
                  </span>
                </span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "relative h-6 w-10 shrink-0 rounded-full transition-colors",
                  values.isFavorite ? "bg-fitness" : "bg-secondary",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-5 rounded-full bg-card shadow-sm transition-transform",
                    values.isFavorite ? "translate-x-[18px]" : "translate-x-0.5",
                  )}
                />
              </span>
            </button>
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
              data-testid="food-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {food ? "保存修改" : "添加食物"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function FoodLibraryView({
  foods,
  onSaveFood,
  onToggleFavorite,
  onDeleteFood,
}: FoodLibraryViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [foodToDelete, setFoodToDelete] = useState<FoodItem | null>(null);

  const sorted = sortFoods(foods);

  const openAdd = () => {
    setEditingFood(null);
    setFormOpen(true);
  };

  const openEdit = (food: FoodItem) => {
    setEditingFood(food);
    setFormOpen(true);
  };

  const handleSave = async (draft: FoodDraft): Promise<boolean> => {
    const saved = await onSaveFood(draft, editingFood?.id ?? null);
    return saved !== null;
  };

  const confirmDelete = () => {
    const food = foodToDelete;
    setFoodToDelete(null);
    if (food) {
      void onDeleteFood(food.id);
    }
  };

  return (
    <div className="space-y-6">
      <section aria-labelledby="food-library-heading">
        <SectionHeading
          id="food-library-heading"
          title="食物库"
          meta={`${foods.length} 种食物`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="add-food-button"
              onClick={openAdd}
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              新增食物
            </Button>
          }
        />

        <p className="mb-4 px-1 text-[12px] leading-relaxed text-muted-foreground">
          内置了常见的一人份食物，营养数据为估算值。点星标可以把常吃的食物设为「常用」；修改食物库不会改动已经记录的历史饮食。
        </p>

        {sorted.length === 0 ? (
          <div className="paper-card flex flex-col items-center rounded-card px-5 py-11 text-center">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full bg-study-soft text-study"
            >
              <Star className="size-5" strokeWidth={1.8} />
            </span>
            <p className="mt-3.5 text-[15px] font-medium text-foreground">
              食物库还是空的
            </p>
            <p className="mt-1.5 max-w-[280px] text-[12.5px] leading-relaxed text-muted-foreground">
              把常吃的食物和一人份的估算值加进来，之后记录饮食就会快很多。
            </p>
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={openAdd}
              className="mt-4 h-9 px-4 text-[12.5px]"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              添加第一种食物
            </Button>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((food) => (
              <article
                key={food.id}
                data-testid="food-card"
                data-food-id={food.id}
                className="paper-card flex flex-col rounded-[22px] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-[14.5px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
                        {food.name}
                      </h3>
                      {food.isFavorite ? (
                        <span className="inline-flex shrink-0 rounded-full bg-fitness-wash px-2 py-0.5 text-[9.5px] leading-none font-medium text-fitness">
                          常用
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[11px] leading-none text-ink-faint">
                      {food.servingLabel}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-pressed={food.isFavorite}
                      aria-label={
                        food.isFavorite
                          ? `取消常用：${food.name}`
                          : `设为常用：${food.name}`
                      }
                      data-testid={`food-favorite-${food.id}`}
                      onClick={() => {
                        void onToggleFavorite(food.id);
                      }}
                      className="flex size-9 items-center justify-center rounded-full outline-none transition-colors hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-90"
                    >
                      <Star
                        className={cn(
                          "size-4",
                          food.isFavorite
                            ? "fill-current text-fitness"
                            : "text-ink-faint",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`更多操作：${food.name}`}
                          className="-mr-1.5 flex size-9 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary"
                        >
                          <MoreHorizontal className="size-[18px]" aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={2} className="w-[160px]">
                        <DropdownMenuItem onSelect={() => openEdit(food)}>
                          <Pencil aria-hidden="true" />
                          编辑食物
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setFoodToDelete(food)}
                        >
                          <Trash2 aria-hidden="true" />
                          删除食物
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-[24px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular">
                    {food.calories}
                  </span>
                  <span className="text-[11px] font-medium text-ink-faint">
                    kcal / 份
                  </span>
                </div>
                <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft tabular">
                  蛋白 {formatMacro(food.protein)} g · 脂肪{" "}
                  {formatMacro(food.fat)} g · 碳水 {formatMacro(food.carbs)} g
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <FoodFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        food={editingFood}
        onSave={handleSave}
      />

      <AlertDialog
        open={foodToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setFoodToDelete(null);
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
            <AlertDialogTitle>删除这种食物？</AlertDialogTitle>
            <AlertDialogDescription>
              {foodToDelete
                ? `「${foodToDelete.name}」会从食物库移除。已经记录过的饮食会保留当时的名称和营养数据，不受影响。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留食物</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="confirm-delete-food-button"
              className="bg-destructive text-destructive-foreground shadow-none hover:bg-[#9d594d]"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
