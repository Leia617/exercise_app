"use client";

import { useMemo, useState } from "react";
import {
  Apple,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Info,
  MoonStar,
  MoreHorizontal,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sunrise,
  Trash2,
  Utensils,
  type LucideIcon,
} from "lucide-react";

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
import { addDaysToKey, formatHeaderDate } from "@/lib/date";
import {
  MEAL_META,
  formatMacro,
  getDailyNutrition,
  getDerivedCarbTarget,
  getEntriesByMeal,
  getMealEntryTotals,
  getMealSlotNutrition,
  getNutritionProgressCopy,
} from "@/lib/domain/nutrition";
import {
  MEAL_SLOTS,
  type FoodDraft,
  type FoodItem,
  type MealEntry,
  type MealEntryDraft,
  type MealSlot,
  type NutritionTargets,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { FoodLibraryView } from "./food-library-view";
import { MealEntrySheet } from "./meal-entry-sheet";
import { NutritionTargetsSheet } from "./nutrition-targets-sheet";

const MEAL_ICON: Record<MealSlot, LucideIcon> = {
  breakfast: Sunrise,
  lunch: Utensils,
  snack: Apple,
  dinner: ChefHat,
  bedtime: MoonStar,
};

interface NutritionViewProps {
  todayKey: string;
  targets: NutritionTargets;
  foods: FoodItem[];
  mealEntries: MealEntry[];
  onSaveEntry: (
    draft: MealEntryDraft,
    entryId: string | null,
  ) => Promise<MealEntry | null>;
  onDeleteEntry: (entryId: string) => Promise<boolean>;
  onSaveFood: (draft: FoodDraft, foodId: string | null) => Promise<FoodItem | null>;
  onToggleFoodFavorite: (foodId: string) => Promise<boolean>;
  onDeleteFood: (foodId: string) => Promise<boolean>;
  onSaveTargets: (targets: NutritionTargets) => Promise<boolean>;
}

function MacroStat({
  label,
  value,
  targetLabel,
  percent,
  barClass,
  valueTestId,
}: {
  label: string;
  value: number;
  targetLabel: string;
  percent: number;
  barClass: string;
  valueTestId: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10.5px] leading-none font-medium text-ink-faint">
        {label}
      </p>
      <p className="mt-2 flex items-baseline gap-1">
        <span
          data-testid={valueTestId}
          className="text-[19px] leading-none font-semibold tracking-[-0.02em] text-foreground tabular"
        >
          {formatMacro(value)}
        </span>
        <span className="text-[10.5px] leading-none text-ink-faint">g</span>
      </p>
      <p className="mt-1.5 text-[10.5px] leading-tight text-ink-faint tabular">
        {targetLabel}
      </p>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-secondary/80">
        <div
          className={cn("h-full rounded-full transition-[width] duration-500", barClass)}
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
    </div>
  );
}

export function NutritionView({
  todayKey,
  targets,
  foods,
  mealEntries,
  onSaveEntry,
  onDeleteEntry,
  onSaveFood,
  onToggleFoodFavorite,
  onDeleteFood,
  onSaveTargets,
}: NutritionViewProps) {
  const [view, setView] = useState<"log" | "foods">("log");
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [entrySheetOpen, setEntrySheetOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MealEntry | null>(null);
  const [entryMeal, setEntryMeal] = useState<MealSlot>("breakfast");
  const [targetsSheetOpen, setTargetsSheetOpen] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<MealEntry | null>(null);

  const totals = useMemo(
    () => getDailyNutrition(mealEntries, selectedDate),
    [mealEntries, selectedDate],
  );
  const entriesByMeal = useMemo(
    () => getEntriesByMeal(mealEntries, selectedDate),
    [mealEntries, selectedDate],
  );

  const carbTarget = getDerivedCarbTarget(targets);
  const dayEntryCount = MEAL_SLOTS.reduce(
    (total, meal) => total + entriesByMeal[meal].length,
    0,
  );

  const caloriePercent =
    targets.calories > 0 ? (totals.calories / targets.calories) * 100 : 0;
  const proteinPercent =
    targets.proteinMax > 0 ? (totals.protein / targets.proteinMax) * 100 : 0;
  const fatPercent =
    targets.fatMax > 0 ? (totals.fat / targets.fatMax) * 100 : 0;
  const carbPercent = carbTarget > 0 ? (totals.carbs / carbTarget) * 100 : 0;

  const openAddEntry = (meal: MealSlot) => {
    setEditingEntry(null);
    setEntryMeal(meal);
    setEntrySheetOpen(true);
  };

  const openEditEntry = (entry: MealEntry) => {
    setEditingEntry(entry);
    setEntryMeal(entry.meal);
    setEntrySheetOpen(true);
  };

  const confirmDeleteEntry = () => {
    const entry = entryToDelete;
    setEntryToDelete(null);
    if (entry) {
      void onDeleteEntry(entry.id);
    }
  };

  const canGoNext = selectedDate < todayKey;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="饮食功能"
          className="inline-flex w-fit rounded-full bg-secondary/70 p-1"
        >
          <button
            type="button"
            data-testid="nutrition-view-log"
            aria-pressed={view === "log"}
            onClick={() => setView("log")}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
              view === "log"
                ? "bg-card text-foreground shadow-[0_2px_6px_rgba(38,48,41,0.08)]"
                : "text-ink-soft hover:text-foreground",
            )}
          >
            <Utensils className="size-3.5" aria-hidden="true" />
            每日记录
          </button>
          <button
            type="button"
            data-testid="nutrition-view-foods"
            aria-pressed={view === "foods"}
            onClick={() => setView("foods")}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
              view === "foods"
                ? "bg-card text-foreground shadow-[0_2px_6px_rgba(38,48,41,0.08)]"
                : "text-ink-soft hover:text-foreground",
            )}
          >
            <Apple className="size-3.5" aria-hidden="true" />
            食物库
            <span className="text-[10.5px] leading-none font-medium text-ink-faint tabular">
              {foods.length}
            </span>
          </button>
        </div>

        {view === "log" ? (
          <div className="flex items-center gap-1.5" role="group" aria-label="切换饮食记录日期">
            <button
              type="button"
              data-testid="nutrition-prev-day"
              aria-label="前一天"
              onClick={() => setSelectedDate((date) => addDaysToKey(date, -1))}
              className="flex size-9 items-center justify-center rounded-full border border-border bg-card text-ink-soft outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-95"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <div className="min-w-[142px] px-1 text-center">
              <p
                data-testid="nutrition-date-label"
                className="text-[12.5px] leading-none font-medium text-foreground"
              >
                {selectedDate === todayKey
                  ? "今天"
                  : formatHeaderDate(selectedDate)}
              </p>
              <p className="mt-1 text-[10.5px] leading-none text-ink-faint">
                {selectedDate === todayKey
                  ? formatHeaderDate(selectedDate)
                  : "补记或回看"}
              </p>
            </div>
            <button
              type="button"
              data-testid="nutrition-next-day"
              aria-label="后一天"
              disabled={!canGoNext}
              onClick={() => setSelectedDate((date) => addDaysToKey(date, 1))}
              className="flex size-9 items-center justify-center rounded-full border border-border bg-card text-ink-soft outline-none transition-colors hover:bg-secondary/60 focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-95 disabled:pointer-events-none disabled:opacity-35"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
            {selectedDate !== todayKey ? (
              <button
                type="button"
                data-testid="nutrition-back-today"
                onClick={() => setSelectedDate(todayKey)}
                className="ml-1 inline-flex h-8 items-center rounded-full px-2.5 text-[11.5px] font-medium text-primary outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/35"
              >
                回到今天
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {view === "foods" ? (
        <FoodLibraryView
          foods={foods}
          onSaveFood={onSaveFood}
          onToggleFavorite={onToggleFoodFavorite}
          onDeleteFood={onDeleteFood}
        />
      ) : (
        <>
          <section
            aria-labelledby="nutrition-summary-heading"
            className="paper-card rounded-card p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] leading-none font-medium tracking-[0.06em] text-ink-faint">
                  {selectedDate === todayKey ? "今日营养" : "当日营养"}
                </p>
                <h2
                  id="nutrition-summary-heading"
                  className="mt-2 text-[19px] leading-tight font-semibold tracking-[-0.02em] text-foreground"
                >
                  热量与蛋白质
                </h2>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                data-testid="edit-nutrition-targets-button"
                onClick={() => setTargetsSheetOpen(true)}
                className="h-9 shrink-0 gap-1.5 px-3.5 text-[12px]"
              >
                <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                调整目标
              </Button>
            </div>

            <div className="mt-5">
              <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
                <p className="text-[12px] leading-none font-medium text-ink-faint">
                  热量
                </p>
                <p className="text-[12px] leading-none text-ink-faint tabular">
                  <span
                    data-testid="nutrition-calories-total"
                    className="text-[27px] leading-none font-semibold tracking-[-0.03em] text-foreground"
                  >
                    {formatMacro(totals.calories)}
                  </span>
                  <span className="ml-1">/ {targets.calories} kcal</span>
                </p>
              </div>
              <div
                role="progressbar"
                aria-label="热量目标进度"
                aria-valuemin={0}
                aria-valuemax={targets.calories}
                aria-valuenow={Math.round(totals.calories)}
                className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-secondary/80"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, caloriePercent))}%` }}
                />
              </div>
              <p
                data-testid="nutrition-copy"
                className="mt-2.5 text-[12px] leading-relaxed text-ink-soft"
              >
                {getNutritionProgressCopy(totals, targets)}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line-soft pt-4 sm:gap-5">
              <MacroStat
                label="蛋白质"
                value={totals.protein}
                targetLabel={`目标 ${targets.proteinMin}–${targets.proteinMax} g`}
                percent={proteinPercent}
                barClass="bg-study"
                valueTestId="nutrition-protein-total"
              />
              <MacroStat
                label="脂肪"
                value={totals.fat}
                targetLabel={`目标 ${targets.fatMin}–${targets.fatMax} g`}
                percent={fatPercent}
                barClass="bg-fitness"
                valueTestId="nutrition-fat-total"
              />
              <MacroStat
                label="碳水"
                value={totals.carbs}
                targetLabel={`参考约 ${carbTarget} g`}
                percent={carbPercent}
                barClass="bg-career"
                valueTestId="nutrition-carbs-total"
              />
            </div>

            <p className="mt-5 flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
              <Info className="mt-0.5 size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
              热量与营养目标是试行参考值，不是医疗处方。食量小就少量多餐，按饥饿感调整，不用硬撑。
            </p>
          </section>

          <section aria-label="今日各餐记录" className="space-y-3.5">
            {MEAL_SLOTS.map((meal) => {
              const meta = MEAL_META[meal];
              const Icon = MEAL_ICON[meal];
              const entries = entriesByMeal[meal];
              const subtotal = getMealSlotNutrition(mealEntries, selectedDate, meal);

              return (
                <div
                  key={meal}
                  data-testid={`meal-section-${meal}`}
                  className="paper-card rounded-card p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-accent text-primary"
                      >
                        <Icon className="size-[18px]" strokeWidth={1.85} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[14.5px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
                          {meta.label}
                          {entries.length > 0 ? (
                            <span className="ml-2 text-[11px] leading-none font-normal text-ink-faint tabular">
                              {formatMacro(subtotal.calories)} kcal · 蛋白{" "}
                              {formatMacro(subtotal.protein)} g
                            </span>
                          ) : null}
                        </h3>
                        <p className="mt-1.5 truncate text-[11px] leading-none text-ink-faint">
                          {meta.hint}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      data-testid={`add-meal-${meal}`}
                      onClick={() => openAddEntry(meal)}
                      className="h-9 shrink-0 gap-1 rounded-full px-3 text-[12px] text-ink-soft"
                    >
                      <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
                      添加
                    </Button>
                  </div>

                  {entries.length > 0 ? (
                    <ul className="mt-3.5 space-y-0.5 border-t border-line-soft pt-2">
                      {entries.map((entry) => {
                        const entryTotals = getMealEntryTotals(entry);
                        return (
                          <li
                            key={entry.id}
                            data-testid="meal-entry-row"
                            data-entry-id={entry.id}
                            className="flex items-start gap-1.5 rounded-[16px] px-1.5 py-2.5 transition-colors hover:bg-[#faf8f3]"
                          >
                            <button
                              type="button"
                              aria-label={`编辑饮食记录：${entry.name}`}
                              onClick={() => openEditEntry(entry)}
                              className="min-w-0 flex-1 rounded-xl px-1 py-0.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
                            >
                              <span className="block text-[13.5px] leading-snug font-medium text-foreground">
                                {entry.name}
                                <span className="ml-1.5 text-[11px] font-normal text-ink-faint">
                                  × {entry.servings} 份 · {entry.servingLabel}
                                </span>
                              </span>
                              <span className="mt-1 block text-[11.5px] leading-none text-ink-soft tabular">
                                {formatMacro(entryTotals.calories)} kcal · 蛋白{" "}
                                {formatMacro(entryTotals.protein)} g · 脂肪{" "}
                                {formatMacro(entryTotals.fat)} g · 碳水{" "}
                                {formatMacro(entryTotals.carbs)} g
                              </span>
                            </button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`更多操作：${entry.name}`}
                                  className="-mt-1.5 -mr-1 flex size-9 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary"
                                >
                                  <MoreHorizontal className="size-[18px]" aria-hidden="true" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" sideOffset={2} className="w-[160px]">
                                <DropdownMenuItem onSelect={() => openEditEntry(entry)}>
                                  <Pencil aria-hidden="true" />
                                  编辑记录
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => setEntryToDelete(entry)}
                                >
                                  <Trash2 aria-hidden="true" />
                                  删除记录
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </section>

          {dayEntryCount === 0 ? (
            <p className="px-2 text-center text-[11.5px] leading-relaxed text-ink-faint">
              {selectedDate === todayKey
                ? "从早餐开始，或者先记录一杯牛奶也可以。"
                : "这一天还没有饮食记录，可以点上面的「添加」补记。"}
            </p>
          ) : null}
        </>
      )}

      <MealEntrySheet
        open={entrySheetOpen}
        onOpenChange={setEntrySheetOpen}
        dateKey={selectedDate}
        initialMeal={entryMeal}
        entry={editingEntry}
        foods={foods}
        onSave={onSaveEntry}
      />

      <NutritionTargetsSheet
        open={targetsSheetOpen}
        onOpenChange={setTargetsSheetOpen}
        targets={targets}
        onSave={onSaveTargets}
      />

      <AlertDialog
        open={entryToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setEntryToDelete(null);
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
            <AlertDialogTitle>删除这条饮食记录？</AlertDialogTitle>
            <AlertDialogDescription>
              {entryToDelete
                ? `「${entryToDelete.name} × ${entryToDelete.servings} 份」会从这一天的记录中移除，当天的热量和蛋白质统计会随之更新。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留记录</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteEntry}
              data-testid="confirm-delete-meal-entry-button"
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
