"use client";

import { useEffect, useRef, useState } from "react";

import { ModuleErrorState, ModuleLoadingState } from "@/components/module-states";
import { PageTopBar } from "@/components/page-topbar";
import { PillTabs, type PillTabItem } from "@/components/pill-tabs";
import { useFitnessData } from "@/hooks/use-fitness-data";
import { useTodayKey } from "@/hooks/use-today-key";
import {
  getCurrentFitnessWeek,
  getFitnessWeekStartDate,
} from "@/lib/domain/workout-plan";

import { ExerciseLibraryView } from "./exercise-library-view";
import { FitnessPlanView } from "./fitness-plan-view";
import { NutritionView } from "./nutrition-view";
import { WeightTrendView } from "./weight-trend-view";

type FitnessTab = "plan" | "exercises" | "nutrition" | "weight";

export function FitnessPage() {
  const todayKey = useTodayKey();
  const fitness = useFitnessData();

  const [activeTab, setActiveTab] = useState<FitnessTab>("plan");
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    if (!todayKey || !fitness.profile) return;
    initializedRef.current = true;
    setSelectedWeek(getCurrentFitnessWeek(todayKey, fitness.profile));
    setSelectedDate(todayKey);
  }, [todayKey, fitness.profile]);

  if (!todayKey || !fitness.ready) {
    return <ModuleLoadingState label="正在准备健身与饮食模块" />;
  }

  if (fitness.error || !fitness.profile) {
    return (
      <ModuleErrorState
        message={fitness.error ?? "还没有读取到健身数据。"}
        onRetry={fitness.reload}
      />
    );
  }

  const profile = fitness.profile;

  if (!selectedDate) {
    return <ModuleLoadingState label="正在准备 12 周训练日历" />;
  }

  const currentWeek = getCurrentFitnessWeek(todayKey, profile);

  const tabItems: PillTabItem<FitnessTab>[] = [
    { value: "plan", label: "训练计划" },
    { value: "exercises", label: "动作库", count: 13 },
    { value: "nutrition", label: "饮食记录" },
    { value: "weight", label: "体重趋势" },
  ];

  const handleSelectWeek = (week: number) => {
    setSelectedWeek(week);
    setSelectedDate(
      week === currentWeek ? todayKey : getFitnessWeekStartDate(week, profile),
    );
  };

  const handleGoCurrentWeek = () => {
    setSelectedWeek(currentWeek);
    setSelectedDate(todayKey);
  };

  return (
    <main className="mx-auto w-full max-w-[1120px] px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10 lg:px-10">
      <div className="animate-soft-in">
        <PageTopBar />

        <header className="mt-7 sm:mt-9">
          <p className="text-[12px] leading-none font-medium tracking-[0.08em] text-ink-soft">
            健身 · 12 周 · 零基础友好
          </p>
          <h1 className="mt-2.5 text-[29px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
            健身与增肌
          </h1>
          <p className="mt-2.5 max-w-[680px] text-[13px] leading-[1.8] text-muted-foreground sm:text-[13.5px]">
            从零开始，用哑铃、徒手和一点耐心慢慢变壮。力量日、恢复日和休息日各有各的位置；动作质量优先，不自动安排大重量，所有训练计划都可以按自己的状态修改。
          </p>
        </header>

        <PillTabs
          items={tabItems}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="健身与饮食功能"
          idPrefix="fitness"
          plainCounts
          className="mt-6 sm:max-w-[680px]"
        />

        <div
          id={`fitness-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`fitness-tab-${activeTab}`}
          className="mt-6"
        >
          {activeTab === "plan" ? (
            <FitnessPlanView
              todayKey={todayKey}
              profile={profile}
              plans={fitness.plans}
              logs={fitness.logs}
              selectedWeek={selectedWeek}
              selectedDate={selectedDate}
              onSelectWeek={handleSelectWeek}
              onSelectDate={setSelectedDate}
              onGoCurrentWeek={handleGoCurrentWeek}
              onSavePlan={(dateKey, draft) => fitness.savePlan(dateKey, draft)}
              onResetPlan={(dateKey) => fitness.resetPlan(dateKey)}
              onEnsureLog={fitness.ensureWorkoutLog}
              onSaveLog={fitness.saveWorkoutLog}
            />
          ) : null}

          {activeTab === "exercises" ? <ExerciseLibraryView /> : null}

          {activeTab === "nutrition" ? (
            <NutritionView
              todayKey={todayKey}
              targets={fitness.targets}
              foods={fitness.foods}
              mealEntries={fitness.mealEntries}
              onSaveEntry={fitness.saveMealEntry}
              onDeleteEntry={fitness.deleteMealEntry}
              onSaveFood={fitness.saveFood}
              onToggleFoodFavorite={fitness.toggleFoodFavorite}
              onDeleteFood={fitness.deleteFood}
              onSaveTargets={fitness.saveNutritionTargets}
            />
          ) : null}

          {activeTab === "weight" ? (
            <WeightTrendView
              todayKey={todayKey}
              profile={profile}
              weights={fitness.weights}
              onSaveWeight={fitness.saveWeight}
              onDeleteWeight={fitness.deleteWeight}
            />
          ) : null}
        </div>
      </div>
    </main>
  );
}
