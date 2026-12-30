"use client";

import { useEffect, useRef, useState } from "react";

import { ModuleErrorState, ModuleLoadingState } from "@/components/module-states";
import { PageTopBar } from "@/components/page-topbar";
import { PillTabs, type PillTabItem } from "@/components/pill-tabs";
import { useDayRecord } from "@/hooks/use-day-record";
import { useStudyData } from "@/hooks/use-study-data";
import { useTodayKey } from "@/hooks/use-today-key";
import {
  getCurrentStudyWeek,
  getStudyWeekStartDate,
} from "@/lib/domain/study-plan";
import type { TaskDraft } from "@/lib/domain/types";

import { ChapterProgressView } from "./chapter-progress-view";
import { ExamDateSheet } from "./exam-date-sheet";
import { ExamRecordsView } from "./exam-records-view";
import { MistakeBookView } from "./mistake-book-view";
import { StudyPlanView } from "./study-plan-view";

type StudyTab = "plan" | "chapters" | "exams" | "mistakes";

export function StudyPage() {
  const todayKey = useTodayKey();
  const study = useStudyData();

  const [activeTab, setActiveTab] = useState<StudyTab>("plan");
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [examDateSheetOpen, setExamDateSheetOpen] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    if (!todayKey || !study.profile) return;

    initializedRef.current = true;
    setSelectedWeek(getCurrentStudyWeek(todayKey, study.profile));
    setSelectedDate(todayKey);
  }, [todayKey, study.profile]);

  const dayEditor = useDayRecord(selectedDate, {
    nextDayLabel: "次日",
    onDayChange: study.upsertDay,
  });

  if (!todayKey || !study.ready) {
    return <ModuleLoadingState label="正在准备教资备考模块" />;
  }

  if (study.error || !study.profile) {
    return (
      <ModuleErrorState
        message={study.error ?? "还没有读取到备考数据。"}
        onRetry={study.reload}
      />
    );
  }

  const profile = study.profile;

  if (!selectedDate) {
    return <ModuleLoadingState label="正在准备 12 周备考日历" />;
  }

  const currentWeek = getCurrentStudyWeek(todayKey, profile);
  const completedChapters = study.chapters.filter(
    (chapter) => chapter.completed,
  ).length;

  const tabItems: PillTabItem<StudyTab>[] = [
    { value: "plan", label: "学习计划" },
    {
      value: "chapters",
      label: "章节进度",
      count: `${completedChapters}/${study.chapters.length}`,
    },
    { value: "exams", label: "真题记录", count: study.examRecords.length },
    { value: "mistakes", label: "错题本", count: study.mistakes.length },
  ];

  const handleSelectWeek = (week: number) => {
    setSelectedWeek(week);
    setSelectedDate(
      week === currentWeek ? todayKey : getStudyWeekStartDate(week, profile),
    );
  };

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
  };

  const handleGoCurrentWeek = () => {
    setSelectedWeek(currentWeek);
    setSelectedDate(todayKey);
  };

  const handleAddTask = async (draft: TaskDraft): Promise<boolean> => {
    const task = await dayEditor.addTask(draft);
    return task !== null;
  };

  return (
    <>
      <main className="mx-auto w-full max-w-[1120px] px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10 lg:px-10">
        <div className="animate-soft-in">
          <PageTopBar />

          <header className="mt-7 sm:mt-9">
            <p className="text-[12px] leading-none font-medium tracking-[0.08em] text-ink-soft">
              备考 · 12 周 · {profile.examStage}学段
            </p>
            <h1 className="mt-2.5 text-[29px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
              教资备考
            </h1>
            <p className="mt-2.5 max-w-[660px] text-[13px] leading-[1.8] text-muted-foreground sm:text-[13.5px]">
              把两个科目放进 12 周里：先打基础，再做专项与真题，最后用限时模拟查漏补缺。未完成的任务由你决定怎么重排，不会自动堆到第二天。
            </p>
          </header>

          <PillTabs
            items={tabItems}
            value={activeTab}
            onChange={setActiveTab}
            ariaLabel="教资备考功能"
            idPrefix="study"
            plainCounts
            className="mt-6 sm:max-w-[640px]"
          />

          <div
            id={`study-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`study-tab-${activeTab}`}
            className="mt-6"
          >
            {activeTab === "plan" ? (
              <StudyPlanView
                todayKey={todayKey}
                profile={profile}
                days={study.days}
                selectedWeek={selectedWeek}
                selectedDate={selectedDate}
                onSelectWeek={handleSelectWeek}
                onSelectDate={handleSelectDate}
                onGoCurrentWeek={handleGoCurrentWeek}
                dayReady={dayEditor.ready}
                dayError={dayEditor.error}
                day={dayEditor.day}
                onRetryDay={dayEditor.reload}
                onOpenExamDate={() => setExamDateSheetOpen(true)}
                onAddTask={handleAddTask}
                onUpdateTask={(taskId, draft) =>
                  dayEditor.updateTask(taskId, draft)
                }
                onDeleteTask={(taskId) => dayEditor.deleteTask(taskId)}
                onToggleTask={(taskId) => {
                  void dayEditor.toggleTask(taskId);
                }}
                onSkipTask={(taskId) => {
                  void dayEditor.skipTask(taskId);
                }}
                onRestoreTask={(taskId) => {
                  void dayEditor.restoreTask(taskId);
                }}
                onMoveTask={(taskId) => {
                  void dayEditor.moveTaskToNextDay(taskId);
                }}
              />
            ) : null}

            {activeTab === "chapters" ? (
              <ChapterProgressView
                profile={profile}
                chapters={study.chapters}
                onSaveChapter={study.saveChapter}
                onToggleChapter={study.toggleChapter}
                onDeleteChapter={study.deleteChapter}
              />
            ) : null}

            {activeTab === "exams" ? (
              <ExamRecordsView
                profile={profile}
                todayKey={todayKey}
                records={study.examRecords}
                onSaveRecord={study.saveExamRecord}
                onDeleteRecord={study.deleteExamRecord}
              />
            ) : null}

            {activeTab === "mistakes" ? (
              <MistakeBookView
                profile={profile}
                chapters={study.chapters}
                mistakes={study.mistakes}
                onSaveMistake={study.saveMistake}
                onToggleMastered={study.toggleMistakeMastered}
                onDeleteMistake={study.deleteMistake}
              />
            ) : null}
          </div>
        </div>
      </main>

      <ExamDateSheet
        open={examDateSheetOpen}
        onOpenChange={setExamDateSheetOpen}
        currentDate={profile.examDate}
        todayKey={todayKey}
        onSave={study.saveExamDate}
      />
    </>
  );
}
