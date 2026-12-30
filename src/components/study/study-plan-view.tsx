"use client";

import { useEffect, useMemo, useRef } from "react";
import { differenceInCalendarDays } from "date-fns";
import { CalendarDays, Info, RotateCcw } from "lucide-react";

import { SectionHeading } from "@/components/home/section-heading";
import { CategoryTaskPanel } from "@/components/tasks/category-task-panel";
import { Button } from "@/components/ui/button";
import {
  formatHeaderDate,
  formatShortDate,
  getWeekdayIndex,
  parseDateKey,
} from "@/lib/date";
import {
  STUDY_PHASES,
  WEEKDAY_SHORT,
  formatMonthDayRange,
  getCurrentStudyWeek,
  getStudyPhaseDefinition,
  getStudyWeekDateKeys,
  getStudyWeekGoals,
  getStudyWeekRange,
  getStudyWeekStats,
} from "@/lib/domain/study-plan";
import type {
  DayRecord,
  TaskDraft,
  UserProfile,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { STUDY_PHASE_VISUAL } from "./presentation";

interface StudyPlanViewProps {
  todayKey: string;
  profile: UserProfile;
  days: DayRecord[];
  selectedWeek: number;
  selectedDate: string;
  onSelectWeek: (week: number) => void;
  onSelectDate: (dateKey: string) => void;
  onGoCurrentWeek: () => void;
  dayReady: boolean;
  dayError: string | null;
  day: DayRecord | null;
  onRetryDay: () => void;
  onOpenExamDate: () => void;
  onAddTask: (draft: TaskDraft) => Promise<boolean>;
  onUpdateTask: (taskId: string, draft: TaskDraft) => Promise<boolean>;
  onDeleteTask: (taskId: string) => Promise<boolean>;
  onToggleTask: (taskId: string) => void;
  onSkipTask: (taskId: string) => void;
  onRestoreTask: (taskId: string) => void;
  onMoveTask: (taskId: string) => void;
}

const PHASE_COMPACT_LABEL: Record<1 | 2 | 3, string> = {
  1: "基础知识学习",
  2: "专项与真题",
  3: "模拟与补漏",
};

function formatExamDateLong(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function getExamCountdown(examDate: string, todayKey: string): string {
  const daysLeft = differenceInCalendarDays(
    parseDateKey(examDate),
    parseDateKey(todayKey),
  );
  if (daysLeft > 1) return `距离考试还有 ${daysLeft} 天，按自己的节奏走就好。`;
  if (daysLeft === 1) return "明天考试。今天早点休息，把会的内容稳稳拿下。";
  if (daysLeft === 0) return "就是今天。深呼吸，按平时练习的节奏来。";
  return "这个考试日期已经过去，可以随时更新为新的日期。";
}

export function StudyPlanView({
  todayKey,
  profile,
  days,
  selectedWeek,
  selectedDate,
  onSelectWeek,
  onSelectDate,
  onGoCurrentWeek,
  dayReady,
  dayError,
  day,
  onRetryDay,
  onOpenExamDate,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onToggleTask,
  onSkipTask,
  onRestoreTask,
  onMoveTask,
}: StudyPlanViewProps) {
  const stripRef = useRef<HTMLDivElement>(null);
  const currentWeek = getCurrentStudyWeek(todayKey, profile);
  const selectedPhase = getStudyPhaseDefinition(selectedWeek);
  const selectedVisual = STUDY_PHASE_VISUAL[selectedPhase.phase];
  const weeklyGoals = getStudyWeekGoals(selectedWeek, profile);

  const daysByDate = useMemo(
    () => new Map(days.map((entry) => [entry.date, entry])),
    [days],
  );

  const weekStatsList = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        getStudyWeekStats(index + 1, profile, daysByDate),
      ),
    [profile, daysByDate],
  );

  const selectedWeekStats = weekStatsList[selectedWeek - 1];
  const selectedDayStats = selectedWeekStats.dayStats.find(
    (entry) => entry.date === selectedDate,
  );

  useEffect(() => {
    const container = stripRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(
      `[data-week="${selectedWeek}"]`,
    );
    if (!target) return;
    const left =
      target.offsetLeft - container.clientWidth / 2 + target.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [selectedWeek]);

  const examDate = profile.examDate;
  const selectedIsToday = selectedDate === todayKey;

  return (
    <div className="space-y-7">
      {/* Exam date + overview */}
      <section
        aria-labelledby="exam-date-heading"
        className="paper-card rounded-card p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-[16px] bg-accent text-primary"
            >
              <CalendarDays className="size-[19px]" strokeWidth={1.8} />
            </span>
            <div>
              <h2
                id="exam-date-heading"
                className="text-[12px] leading-none font-medium text-ink-soft"
              >
                考试日期
              </h2>
              <p
                data-testid="exam-date-display"
                className="mt-2 text-[21px] leading-tight font-semibold tracking-[-0.02em] text-foreground"
              >
                {examDate ? formatExamDateLong(examDate) : "还没设置具体日期"}
              </p>
              <p
                data-testid="exam-date-hint"
                className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground"
              >
                {examDate
                  ? getExamCountdown(examDate, todayKey)
                  : `${profile.expectedExamWindow} · 可以先按 12 周计划走，之后再补上日期。`}
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            variant={examDate ? "secondary" : "soft"}
            data-testid="exam-date-trigger"
            onClick={onOpenExamDate}
            className="h-10 shrink-0 self-start gap-1.5 px-4 text-[12.5px] sm:self-center"
          >
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {examDate ? "修改日期" : "设置日期"}
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line-soft pt-4">
          {STUDY_PHASES.map((phase) => {
            const visual = STUDY_PHASE_VISUAL[phase.phase];
            const active = phase.phase === selectedPhase.phase;
            const isCurrentPhase =
              currentWeek >= phase.fromWeek && currentWeek <= phase.toWeek;

            return (
              <div
                key={phase.phase}
                title={`${phase.label}：${phase.description}`}
                className={cn(
                  "min-w-0 rounded-2xl px-2.5 py-2.5 transition-colors sm:px-3.5 sm:py-3",
                  active ? visual.soft : "bg-[#faf8f4]",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <p
                    className={cn(
                      "truncate text-[9.5px] leading-none font-medium tabular sm:text-[10.5px]",
                      active ? visual.text : "text-ink-faint",
                    )}
                  >
                    第 {phase.fromWeek}–{phase.toWeek} 周
                  </p>
                  {isCurrentPhase ? (
                    <span
                      className={cn(
                        "shrink-0 text-[9px] leading-none font-semibold sm:text-[10px]",
                        visual.text,
                      )}
                    >
                      当前
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 truncate text-[12.5px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
                  {phase.shortLabel}
                </p>
                <p
                  className={cn(
                    "mt-1 truncate text-[9.5px] leading-tight sm:text-[10.5px]",
                    active ? visual.text : "text-ink-faint",
                  )}
                >
                  {PHASE_COMPACT_LABEL[phase.phase]}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 12-week strip */}
      <section aria-labelledby="study-weeks-heading">
        <SectionHeading
          id="study-weeks-heading"
          title="12 周备考日历"
          meta={`第 ${selectedWeek} 周 · ${selectedPhase.label}`}
          action={
            selectedWeek !== currentWeek ? (
              <button
                type="button"
                onClick={onGoCurrentWeek}
                data-testid="go-current-week"
                className="inline-flex h-9 items-center rounded-full px-3 text-[12px] font-medium text-primary outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/35"
              >
                回到本周
              </button>
            ) : (
              <span className="inline-flex h-9 items-center rounded-full bg-accent px-3 text-[11.5px] font-medium text-accent-foreground">
                正在进行
              </span>
            )
          }
        />

        <div
          ref={stripRef}
          role="group"
          aria-label="选择备考周"
          className="no-scrollbar relative -mx-5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0"
        >
          {weekStatsList.map(({ week, totals }) => {
            const range = getStudyWeekRange(week, profile);
            const phase = getStudyPhaseDefinition(week);
            const visual = STUDY_PHASE_VISUAL[phase.phase];
            const selected = week === selectedWeek;
            const isCurrent = week === currentWeek;

            return (
              <button
                key={week}
                type="button"
                data-week={week}
                data-testid={`study-week-${week}`}
                aria-pressed={selected}
                aria-label={`第 ${week} 周，${range.label}，${phase.label}，已完成 ${totals.completed} / ${totals.active}`}
                onClick={() => onSelectWeek(week)}
                className={cn(
                  "w-[112px] shrink-0 snap-start rounded-[22px] border p-3.5 text-left outline-none transition-all duration-200 active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                  selected
                    ? "-translate-y-0.5 border-transparent bg-card shadow-card ring-2 ring-primary/40"
                    : "border-white/70 bg-card/55 hover:-translate-y-0.5 hover:bg-card/90 hover:shadow-card sm:border-border/60",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2 py-1 text-[10px] leading-none font-medium",
                      visual.soft,
                      visual.text,
                    )}
                  >
                    {phase.shortLabel}
                  </span>
                  {isCurrent ? (
                    <span className="text-[10px] leading-none font-medium text-primary">
                      本周
                    </span>
                  ) : null}
                </div>

                <p className="mt-3 text-[16px] leading-none font-semibold tracking-[-0.02em] text-foreground">
                  第 {week} 周
                </p>
                <p className="mt-1.5 text-[10.5px] leading-none text-muted-foreground tabular">
                  {range.label}
                </p>

                <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-secondary/80">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-500", visual.bar)}
                    style={{ width: `${totals.percent}%` }}
                  />
                </div>
                <p className="mt-2 text-[10px] leading-none text-ink-faint tabular">
                  {totals.active > 0
                    ? `已完成 ${totals.completed}/${totals.active}`
                    : "暂无学习任务"}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Weekly goals + selected day */}
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-6">
        <section
          aria-labelledby="weekly-goals-heading"
          className="paper-card flex flex-col rounded-card p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="weekly-goals-heading"
              className="text-[15px] leading-tight font-semibold tracking-[-0.01em] text-foreground"
            >
              第 {selectedWeek} 周学习目标
            </h2>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1 text-[10.5px] leading-none font-medium",
                selectedVisual.soft,
                selectedVisual.text,
              )}
            >
              {selectedPhase.label}
            </span>
          </div>

          <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
            {selectedPhase.description}
          </p>

          <ul className="mt-4 space-y-3" aria-label="本周学习目标">
            {weeklyGoals.map((goal, index) => (
              <li
                key={goal}
                className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-soft"
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] leading-none font-semibold tabular",
                    selectedVisual.soft,
                    selectedVisual.text,
                  )}
                >
                  {index + 1}
                </span>
                <span>{goal}</span>
              </li>
            ))}
          </ul>

          <p className="mt-auto flex items-start gap-2 pt-5 text-[11.5px] leading-relaxed text-ink-faint">
            <Info
              className="mt-0.5 size-3.5 shrink-0"
              aria-hidden="true"
            />
            目标按 12 周阶段自动生成。每日学习任务与首页共享，完成一项，两边都会同步。
          </p>
        </section>

        <div className="lg:col-span-7">
          <div className="mb-3 flex items-end justify-between gap-3 px-1">
            <div>
              <h2 className="text-[15px] leading-tight font-semibold tracking-[-0.01em] text-foreground">
                选择一天
              </h2>
              <p className="mt-1 text-[11.5px] leading-none text-muted-foreground">
                {formatMonthDayRange(
                  getStudyWeekDateKeys(selectedWeek, profile)[0],
                  getStudyWeekDateKeys(selectedWeek, profile)[6],
                )}{" "}
                · 点击日期查看当天任务
              </p>
            </div>
            <span className="text-[11px] leading-none text-ink-faint tabular">
              第 {selectedWeek} 周
            </span>
          </div>

          <div
            role="group"
            aria-label="选择学习日期"
            className="grid grid-cols-7 gap-1.5 sm:gap-2"
          >
            {selectedWeekStats.dayStats.map((stats) => {
              const date = stats.date;
              const dateObj = parseDateKey(date);
              const weekdayIndex = getWeekdayIndex(date);
              const weekdayLabel = WEEKDAY_SHORT[(weekdayIndex + 6) % 7];
              const selected = date === selectedDate;
              const isToday = date === todayKey;

              return (
                <button
                  key={date}
                  type="button"
                  data-date={date}
                  data-testid={`study-day-${date}`}
                  aria-pressed={selected}
                  aria-label={`${formatHeaderDate(date)}${isToday ? "，今天" : ""}，学习任务完成 ${stats.completed} / ${stats.active}`}
                  onClick={() => onSelectDate(date)}
                  className={cn(
                    "flex min-h-[70px] flex-col items-center justify-center rounded-[18px] border px-0.5 py-2 outline-none transition-all duration-200 active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                    selected
                      ? "border-transparent bg-primary text-primary-foreground shadow-[0_10px_20px_-14px_rgba(63,92,69,0.8)]"
                      : "border-border bg-card text-foreground hover:bg-secondary/45",
                  )}
                >
                  <span
                    className={cn(
                      "flex items-center gap-1 text-[10px] leading-none font-medium",
                      selected ? "text-primary-foreground/75" : "text-ink-faint",
                    )}
                  >
                    周{weekdayLabel}
                    {isToday ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1 rounded-full",
                          selected ? "bg-primary-foreground" : "bg-primary",
                        )}
                      />
                    ) : null}
                  </span>
                  <span className="mt-2 text-[16px] leading-none font-semibold tracking-[-0.01em] tabular">
                    {dateObj.getDate()}
                  </span>
                  <span
                    className={cn(
                      "mt-2 text-[9.5px] leading-none font-medium tabular",
                      selected
                        ? "text-primary-foreground/85"
                        : isToday
                          ? "text-primary"
                          : "text-ink-faint",
                    )}
                  >
                    {isToday
                      ? "今天"
                      : stats.active > 0
                        ? `${stats.completed}/${stats.active}`
                        : "—"}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            {dayError ? (
              <div className="paper-card rounded-card px-5 py-6 text-center">
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {dayError}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={onRetryDay}
                  className="mt-3 h-9 px-4 text-[12.5px]"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  重新读取这一天
                </Button>
              </div>
            ) : !dayReady || !day || day.date !== selectedDate ? (
              <div
                aria-busy="true"
                aria-label="正在读取当天的学习任务"
                className="paper-card rounded-card p-4"
              >
                <div className="animate-pulse space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-28 rounded-full bg-[#e1ddd3]" />
                    <div className="h-9 w-16 rounded-full bg-[#e6e2d8]" />
                  </div>
                  <div className="h-[86px] rounded-[18px] bg-[#f1eee7]" />
                  <div className="h-[86px] rounded-[18px] bg-[#f1eee7]" />
                </div>
              </div>
            ) : (
              <CategoryTaskPanel
                category="study"
                allTasks={day.tasks}
                dateKey={day.date}
                isToday={selectedIsToday}
                profile={profile}
                title={selectedIsToday ? "今天的学习任务" : `${formatShortDate(selectedDate)}的学习任务`}
                emptyTitle={
                  selectedDayStats && selectedDayStats.persisted
                    ? "这一天还没有学习任务"
                    : "这一天还没有安排学习任务"
                }
                emptyBody="可以自己加一件小事，或者切换到其他日期看看。完成情况会和首页同步。"
                addLabel="添加学习任务"
                moveLabel="移到次日"
                onAdd={onAddTask}
                onUpdate={onUpdateTask}
                onDelete={onDeleteTask}
                onToggle={onToggleTask}
                onSkip={onSkipTask}
                onRestore={onRestoreTask}
                onMove={onMoveTask}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
