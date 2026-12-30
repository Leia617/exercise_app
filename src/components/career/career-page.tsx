"use client";

import { useState } from "react";
import {
  Briefcase,
  Columns3,
  FileText,
  List,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { SectionHeading } from "@/components/home/section-heading";
import { ModuleErrorState, ModuleLoadingState } from "@/components/module-states";
import { PageTopBar } from "@/components/page-topbar";
import { PillTabs, type PillTabItem } from "@/components/pill-tabs";
import { CategoryTaskPanel } from "@/components/tasks/category-task-panel";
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
import { Input } from "@/components/ui/input";
import { useCareerData } from "@/hooks/use-career-data";
import { useDayRecord } from "@/hooks/use-day-record";
import { useTodayKey } from "@/hooks/use-today-key";
import {
  EMPTY_JOB_FILTERS,
  countActiveApplications,
  countWeeklyApplications,
  filterJobs,
  getJobLocationOptions,
  getNextJobStatus,
  hasActiveJobFilters,
  type JobFilters,
} from "@/lib/domain/career";
import type {
  Job,
  JobDraft,
  JobStatus,
  TaskDraft,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { JobFilterMenus } from "./job-filters";
import { JobFormSheet } from "./job-form-sheet";
import { JobBoard, JobList } from "./job-views";
import { ResumeVersionsView } from "./resume-versions-view";

type CareerTab = "jobs" | "resumes";
type JobViewMode = "board" | "list";

function StatCard({
  label,
  value,
  highlight = false,
  testId,
}: {
  label: string;
  value: number;
  highlight?: boolean;
  testId?: string;
}) {
  return (
    <div className="paper-card rounded-[22px] p-4 sm:p-5">
      <p className="text-[11px] leading-none font-medium text-ink-faint">
        {label}
      </p>
      <p
        data-testid={testId}
        className={cn(
          "mt-2.5 text-[24px] leading-none font-semibold tracking-[-0.03em] tabular sm:text-[26px]",
          highlight ? "text-primary" : "text-foreground",
        )}
      >
        {value}
        <span className="ml-1 text-[11px] font-medium text-ink-faint">个</span>
      </p>
    </div>
  );
}

export function CareerPage() {
  const todayKey = useTodayKey();
  const career = useCareerData();
  const dayEditor = useDayRecord(todayKey, { nextDayLabel: "明天" });

  const [activeTab, setActiveTab] = useState<CareerTab>("jobs");
  const [view, setView] = useState<JobViewMode>("board");
  const [filters, setFilters] = useState<JobFilters>(EMPTY_JOB_FILTERS);

  const [jobSheetOpen, setJobSheetOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [jobToDelete, setJobToDelete] = useState<Job | null>(null);

  if (!todayKey || !career.ready || !dayEditor.ready) {
    return <ModuleLoadingState label="正在准备求职管理模块" />;
  }

  if (
    career.error ||
    dayEditor.error ||
    !dayEditor.profile ||
    !dayEditor.day
  ) {
    return (
      <ModuleErrorState
        message={
          career.error ??
          dayEditor.error ??
          "还没有读取到求职数据。"
        }
        onRetry={() => {
          career.reload();
          dayEditor.reload();
        }}
      />
    );
  }

  const profile = dayEditor.profile;
  const todayDay = dayEditor.day;

  const filteredJobs = filterJobs(career.jobs, filters);
  const locationOptions = getJobLocationOptions(career.jobs);
  const weeklyApplications = countWeeklyApplications(career.jobs, todayKey);
  const activeApplications = countActiveApplications(career.jobs);
  const hasFilters = hasActiveJobFilters(filters);

  const tabItems: PillTabItem<CareerTab>[] = [
    {
      value: "jobs",
      label: "岗位库",
      icon: Briefcase,
      count: career.jobs.length,
    },
    {
      value: "resumes",
      label: "简历版本",
      icon: FileText,
      count: career.resumeVersions.length,
    },
  ];

  const openAddJob = () => {
    setEditingJob(null);
    setJobSheetOpen(true);
  };

  const openEditJob = (job: Job) => {
    setEditingJob(job);
    setJobSheetOpen(true);
  };

  const handleSaveJob = async (draft: JobDraft): Promise<boolean> => {
    const saved = await career.saveJob(
      draft,
      editingJob?.id ?? null,
      todayKey,
    );
    return saved !== null;
  };

  const handleAdvanceJob = (job: Job) => {
    const nextStatus = getNextJobStatus(job.status);
    if (!nextStatus) return;
    void career.updateJobStatus(job.id, nextStatus, todayKey);
  };

  const handleMoveJob = (jobId: string, status: JobStatus) => {
    const job = career.jobs.find((entry) => entry.id === jobId);
    if (!job || job.status === status) return;
    void career.updateJobStatus(jobId, status, todayKey);
  };

  const confirmDeleteJob = () => {
    const job = jobToDelete;
    setJobToDelete(null);
    setJobSheetOpen(false);
    if (job) {
      void career.deleteJob(job.id);
    }
  };

  const handleAddCareerTask = async (draft: TaskDraft): Promise<boolean> => {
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
              求职 · 个人 CRM
            </p>
            <h1 className="mt-2.5 text-[29px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
              求职管理
            </h1>
            <p className="mt-2.5 max-w-[660px] text-[13px] leading-[1.8] text-muted-foreground sm:text-[13.5px]">
              把想去的岗位、投递进度和简历版本放在一处。目标清晰，但不把每天塞满；每一次投递都按自己的节奏来。
            </p>
          </header>

          <PillTabs
            items={tabItems}
            value={activeTab}
            onChange={setActiveTab}
            ariaLabel="求职管理功能"
            idPrefix="career"
            className="mt-6 sm:max-w-[420px]"
          />

          <div
            id={`career-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`career-tab-${activeTab}`}
            className="mt-6"
          >
            {activeTab === "jobs" ? (
              <div className="space-y-8">
                <section aria-label="求职数据概览">
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                    <StatCard label="岗位总数" value={career.jobs.length} />
                    <StatCard
                      label="本周投递"
                      value={weeklyApplications}
                      highlight
                      testId="weekly-applications"
                    />
                    <StatCard label="推进中" value={activeApplications} />
                  </div>
                </section>

                <section aria-labelledby="jobs-heading">
                  <SectionHeading
                    id="jobs-heading"
                    title="岗位库"
                    meta={
                      career.jobs.length === 0
                        ? "还没有岗位"
                        : `${filteredJobs.length} / ${career.jobs.length} 个岗位`
                    }
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="add-job-button"
                        onClick={openAddJob}
                        className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
                      >
                        <Plus
                          className="size-3.5"
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                        新增岗位
                      </Button>
                    }
                  />

                  {career.jobs.length === 0 ? (
                    <div className="paper-card flex flex-col items-center rounded-card px-5 py-12 text-center">
                      <span
                        aria-hidden="true"
                        className="flex size-12 items-center justify-center rounded-full bg-career-soft text-career"
                      >
                        <Briefcase className="size-5" strokeWidth={1.8} />
                      </span>
                      <p className="mt-3.5 text-[15px] font-medium text-foreground">
                        还没有岗位记录
                      </p>
                      <p className="mt-1.5 max-w-[300px] text-[12.5px] leading-relaxed text-muted-foreground">
                        从第一个真正想去的岗位开始。先记下企业和岗位，其他信息可以慢慢补。
                      </p>
                      <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        onClick={openAddJob}
                        data-testid="empty-add-job-button"
                        className="mt-4 h-9 px-4 text-[12.5px]"
                      >
                        <Plus
                          className="size-3.5"
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                        新增第一个岗位
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <div className="relative min-w-0 flex-1">
                          <Search
                            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-faint"
                            aria-hidden="true"
                          />
                          <Input
                            data-testid="job-search-input"
                            aria-label="搜索企业、岗位或地点"
                            value={filters.query}
                            onChange={(event) =>
                              setFilters((previous) => ({
                                ...previous,
                                query: event.target.value,
                              }))
                            }
                            placeholder="搜索企业、岗位或地点"
                            className="h-10 rounded-full border-border bg-card pr-4 pl-10 text-[13px]"
                          />
                        </div>

                        <div
                          role="group"
                          aria-label="岗位视图"
                          className="inline-flex w-fit shrink-0 rounded-full bg-secondary/70 p-1"
                        >
                          <button
                            type="button"
                            data-testid="job-view-board"
                            aria-pressed={view === "board"}
                            onClick={() => setView("board")}
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
                              view === "board"
                                ? "bg-card text-foreground shadow-[0_2px_6px_rgba(38,48,41,0.08)]"
                                : "text-ink-soft hover:text-foreground",
                            )}
                          >
                            <Columns3
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            看板
                          </button>
                          <button
                            type="button"
                            data-testid="job-view-list"
                            aria-pressed={view === "list"}
                            onClick={() => setView("list")}
                            className={cn(
                              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
                              view === "list"
                                ? "bg-card text-foreground shadow-[0_2px_6px_rgba(38,48,41,0.08)]"
                                : "text-ink-soft hover:text-foreground",
                            )}
                          >
                            <List className="size-3.5" aria-hidden="true" />
                            列表
                          </button>
                        </div>
                      </div>

                      <div className="mt-3.5 mb-4">
                        <JobFilterMenus
                          filters={filters}
                          locations={locationOptions}
                          onChange={(patch) =>
                            setFilters((previous) => ({
                              ...previous,
                              ...patch,
                            }))
                          }
                          onReset={() => setFilters(EMPTY_JOB_FILTERS)}
                        />
                      </div>

                      {filteredJobs.length === 0 ? (
                        <div className="paper-card flex flex-col items-center rounded-card px-5 py-11 text-center">
                          <span
                            aria-hidden="true"
                            className="flex size-11 items-center justify-center rounded-full bg-secondary text-ink-soft"
                          >
                            <Search
                              className="size-[18px]"
                              strokeWidth={1.8}
                            />
                          </span>
                          <p className="mt-3 text-[14.5px] font-medium text-foreground">
                            没有符合筛选条件的岗位
                          </p>
                          <p className="mt-1.5 max-w-[280px] text-[12.5px] leading-relaxed text-muted-foreground">
                            可以换一个筛选条件，或者把筛选清空，看看全部岗位。
                          </p>
                          {hasFilters ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              data-testid="empty-reset-job-filters"
                              onClick={() => setFilters(EMPTY_JOB_FILTERS)}
                              className="mt-4 h-9 px-4 text-[12.5px]"
                            >
                              清空筛选
                            </Button>
                          ) : null}
                        </div>
                      ) : view === "board" ? (
                        <JobBoard
                          jobs={filteredJobs}
                          todayKey={todayKey}
                          resumeVersions={career.resumeVersions}
                          onEdit={openEditJob}
                          onAdvance={handleAdvanceJob}
                          onMoveJob={handleMoveJob}
                        />
                      ) : (
                        <JobList
                          jobs={filteredJobs}
                          todayKey={todayKey}
                          resumeVersions={career.resumeVersions}
                          onEdit={openEditJob}
                          onAdvance={handleAdvanceJob}
                        />
                      )}
                    </>
                  )}
                </section>

                <CategoryTaskPanel
                  category="career"
                  allTasks={todayDay.tasks}
                  dateKey={todayKey}
                  isToday
                  profile={profile}
                  title="今日求职任务"
                  emptyTitle="今天还没有求职任务"
                  emptyBody="可以加一件小事，比如只收藏一个真正想去的岗位。完成情况会和首页同步。"
                  addLabel="添加求职任务"
                  moveLabel="移到明天"
                  onAdd={handleAddCareerTask}
                  onUpdate={(taskId, draft) =>
                    dayEditor.updateTask(taskId, draft)
                  }
                  onDelete={(taskId) => dayEditor.deleteTask(taskId)}
                  onToggle={(taskId) => {
                    void dayEditor.toggleTask(taskId);
                  }}
                  onSkip={(taskId) => {
                    void dayEditor.skipTask(taskId);
                  }}
                  onRestore={(taskId) => {
                    void dayEditor.restoreTask(taskId);
                  }}
                  onMove={(taskId) => {
                    void dayEditor.moveTaskToNextDay(taskId);
                  }}
                />
              </div>
            ) : null}

            {activeTab === "resumes" ? (
              <ResumeVersionsView
                resumeVersions={career.resumeVersions}
                jobs={career.jobs}
                onSaveVersion={career.saveResumeVersion}
                onDeleteVersion={career.deleteResumeVersion}
              />
            ) : null}
          </div>
        </div>
      </main>

      <JobFormSheet
        open={jobSheetOpen}
        onOpenChange={setJobSheetOpen}
        job={editingJob}
        todayKey={todayKey}
        resumeVersions={career.resumeVersions}
        onSave={handleSaveJob}
        onDeleteRequest={(job) => setJobToDelete(job)}
      />

      <AlertDialog
        open={jobToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setJobToDelete(null);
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
            <AlertDialogTitle>删除这个岗位？</AlertDialogTitle>
            <AlertDialogDescription>
              {jobToDelete ? (
                <>
                  「{jobToDelete.companyName} · {jobToDelete.jobTitle}
                  」会从岗位库移除，相关投递记录与统计也会更新，删除后无法恢复。
                </>
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留岗位</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteJob}
              data-testid="confirm-delete-job-button"
              className="bg-destructive text-destructive-foreground shadow-none hover:bg-[#9d594d]"
            >
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
