"use client";

import { useState, type DragEvent, type KeyboardEvent } from "react";
import { ArrowRight, Clock, FileText, MapPin } from "lucide-react";

import { formatShortDate } from "@/lib/date";
import {
  JOB_STATUS_META,
  findResumeVersion,
  getDeadlineInfo,
  getNextJobStatus,
  groupJobsByStatus,
  sortJobsForBoard,
} from "@/lib/domain/career";
import {
  JOB_STATUSES,
  type Job,
  type JobStatus,
  type ResumeVersion,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { DEADLINE_VISUAL, JOB_STATUS_VISUAL } from "./presentation";

interface JobViewProps {
  jobs: Job[];
  todayKey: string;
  resumeVersions: ResumeVersion[];
  onEdit: (job: Job) => void;
  onAdvance: (job: Job) => void;
}

interface JobBoardProps extends JobViewProps {
  onMoveJob: (jobId: string, status: JobStatus) => void;
}

function JobSummary({
  job,
  todayKey,
  resumeName,
  onEdit,
  showNotes = false,
  showAppliedDate = true,
}: {
  job: Job;
  todayKey: string;
  resumeName: string | null;
  onEdit: (job: Job) => void;
  showNotes?: boolean;
  showAppliedDate?: boolean;
}) {
  const deadline = getDeadlineInfo(job, todayKey);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onEdit(job);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onEdit(job)}
      onKeyDown={handleKeyDown}
      aria-label={`编辑岗位：${job.companyName} · ${job.jobTitle}`}
      className="block cursor-pointer rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/35"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex rounded-full bg-[#f8f6f1] px-2 py-1 text-[10px] leading-none font-medium text-ink-soft">
          {job.companyType}
        </span>
        {deadline.tone !== "none" ? (
          <span
            data-testid="job-deadline-chip"
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] leading-none font-medium",
              DEADLINE_VISUAL[deadline.tone].chip,
            )}
          >
            <Clock className="size-2.5" aria-hidden="true" />
            {deadline.label}
          </span>
        ) : null}
      </div>

      <h3 className="mt-2.5 text-[14.5px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
        {job.companyName}
      </h3>
      <p className="mt-1 text-[12.5px] leading-snug text-ink-soft">
        {job.jobTitle}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] leading-none text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          {job.location}
        </span>
        {job.salaryRange ? (
          <span className="tabular">{job.salaryRange}</span>
        ) : null}
      </div>

      {resumeName || (showAppliedDate && job.appliedDate) ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {resumeName ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary/70 px-2 py-1 text-[10px] leading-none font-medium text-ink-soft">
              <FileText className="size-2.5" aria-hidden="true" />
              {resumeName}
            </span>
          ) : null}
          {showAppliedDate && job.appliedDate ? (
            <span className="text-[10.5px] leading-none text-ink-faint tabular">
              投递 {formatShortDate(job.appliedDate)}
            </span>
          ) : null}
        </div>
      ) : null}

      {showNotes && job.notes ? (
        <p className="mt-2.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">
          {job.notes}
        </p>
      ) : null}
    </div>
  );
}

function AdvanceControl({
  job,
  onAdvance,
}: {
  job: Job;
  onAdvance: (job: Job) => void;
}) {
  const nextStatus = getNextJobStatus(job.status);

  if (!nextStatus) {
    return (
      <span className="text-[10.5px] leading-none text-ink-faint">
        {job.status === "offered" ? "流程已完成" : "已归档"}
      </span>
    );
  }

  return (
    <button
      type="button"
      data-testid="advance-job-button"
      onClick={() => onAdvance(job)}
      className="inline-flex h-8 items-center gap-1 rounded-full bg-accent px-3 text-[11px] leading-none font-medium text-accent-foreground outline-none transition-colors hover:bg-study-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-95"
    >
      推进至 {JOB_STATUS_META[nextStatus].label}
      <ArrowRight className="size-3" aria-hidden="true" />
    </button>
  );
}

export function JobBoard({
  jobs,
  todayKey,
  resumeVersions,
  onEdit,
  onAdvance,
  onMoveJob,
}: JobBoardProps) {
  const [draggingJobId, setDraggingJobId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<JobStatus | null>(null);

  const grouped = groupJobsByStatus(jobs);

  const handleDragStart = (event: DragEvent<HTMLElement>, job: Job) => {
    event.dataTransfer.setData("text/plain", job.id);
    event.dataTransfer.effectAllowed = "move";
    setDraggingJobId(job.id);
  };

  const handleDragEnd = () => {
    setDraggingJobId(null);
    setDragOverStatus(null);
  };

  const handleDragOver = (
    event: DragEvent<HTMLElement>,
    status: JobStatus,
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = (event: DragEvent<HTMLElement>, status: JobStatus) => {
    event.preventDefault();
    const jobId =
      event.dataTransfer.getData("text/plain") || draggingJobId || "";
    setDragOverStatus(null);
    setDraggingJobId(null);
    if (jobId) {
      onMoveJob(jobId, status);
    }
  };

  return (
    <div
      role="group"
      aria-label="投递看板"
      className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-3 sm:mx-0 sm:px-0"
    >
      {JOB_STATUSES.map((status) => {
        const visual = JOB_STATUS_VISUAL[status];
        const columnJobs = grouped[status];
        const isDragOver = dragOverStatus === status;

        return (
          <section
            key={status}
            data-testid={`kanban-column-${status}`}
            data-status={status}
            aria-label={`${JOB_STATUS_META[status].label}，${columnJobs.length} 个岗位`}
            onDragOver={(event) => handleDragOver(event, status)}
            onDragLeave={(event) => {
              if (
                !event.currentTarget.contains(event.relatedTarget as Node | null)
              ) {
                setDragOverStatus((previous) =>
                  previous === status ? null : previous,
                );
              }
            }}
            onDrop={(event) => handleDrop(event, status)}
            className={cn(
              "flex w-[268px] shrink-0 snap-start flex-col rounded-card border p-2.5 transition-colors duration-150 sm:w-[280px]",
              isDragOver
                ? "border-primary/45 bg-accent/50"
                : "border-border/80",
              !isDragOver && visual.column,
            )}
          >
            <header className="flex items-center justify-between gap-2 px-2 pt-2 pb-3">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn("size-2 shrink-0 rounded-full", visual.dot)}
                />
                <h3 className="truncate text-[13px] leading-none font-semibold tracking-[-0.005em] text-foreground">
                  {JOB_STATUS_META[status].label}
                </h3>
              </div>
              <span
                data-testid={`kanban-count-${status}`}
                className={cn(
                  "inline-flex min-w-[24px] items-center justify-center rounded-full px-2 py-1 text-[10.5px] leading-none font-medium tabular",
                  visual.soft,
                  visual.text,
                )}
              >
                {columnJobs.length}
              </span>
            </header>

            <div className="flex flex-1 flex-col gap-2.5">
              {columnJobs.length === 0 ? (
                <div className="flex min-h-[86px] items-center justify-center rounded-[18px] border border-dashed border-border px-3 py-5 text-center text-[11.5px] leading-relaxed text-ink-faint">
                  暂无岗位
                </div>
              ) : (
                columnJobs.map((job) => {
                  const resume = findResumeVersion(
                    resumeVersions,
                    job.resumeVersionId,
                  );
                  const isDragging = draggingJobId === job.id;

                  return (
                    <article
                      key={job.id}
                      draggable
                      data-testid="job-card"
                      data-job-id={job.id}
                      data-status={job.status}
                      onDragStart={(event) => handleDragStart(event, job)}
                      onDragEnd={handleDragEnd}
                      className={cn(
                        "cursor-grab rounded-[20px] border border-border bg-card p-3.5 text-left shadow-[0_1px_2px_rgba(38,48,41,0.025)] transition-all duration-150 select-none hover:shadow-card active:cursor-grabbing",
                        isDragging && "scale-[0.98] opacity-45",
                      )}
                    >
                      <JobSummary
                        job={job}
                        todayKey={todayKey}
                        resumeName={resume?.name ?? null}
                        onEdit={onEdit}
                      />

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-2.5">
                        <span className="text-[10.5px] leading-none text-ink-faint">
                          {job.appliedDate
                            ? "已投递"
                            : status === "screening"
                              ? "待判断"
                              : "尚未投递"}
                        </span>
                        <AdvanceControl job={job} onAdvance={onAdvance} />
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function JobList({
  jobs,
  todayKey,
  resumeVersions,
  onEdit,
  onAdvance,
}: JobViewProps) {
  const sorted = sortJobsForBoard(jobs);

  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      {sorted.map((job) => {
        const visual = JOB_STATUS_VISUAL[job.status];
        const resume = findResumeVersion(resumeVersions, job.resumeVersionId);

        return (
          <article
            key={job.id}
            data-testid="job-card"
            data-job-id={job.id}
            data-status={job.status}
            className="paper-card rounded-card p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex rounded-full px-2.5 py-1.5 text-[10.5px] leading-none font-medium",
                  visual.soft,
                  visual.text,
                )}
              >
                {JOB_STATUS_META[job.status].label}
              </span>
              <span className="text-[10.5px] leading-none text-ink-faint">
                {JOB_STATUS_META[job.status].description}
              </span>
            </div>

            <div className="mt-3.5">
              <JobSummary
                job={job}
                todayKey={todayKey}
                resumeName={resume?.name ?? null}
                onEdit={onEdit}
                showNotes
                showAppliedDate={false}
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
              <span className="text-[10.5px] leading-none text-ink-faint">
                {job.appliedDate
                  ? `已投递 · ${formatShortDate(job.appliedDate)}`
                  : "尚未投递"}
              </span>
              <AdvanceControl job={job} onAdvance={onAdvance} />
            </div>
          </article>
        );
      })}
    </div>
  );
}
