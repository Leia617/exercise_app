import { differenceInCalendarDays } from "date-fns";

import { addDaysToKey, formatShortDate, parseDateKey } from "@/lib/date";

import {
  APPLIED_JOB_STATUSES,
  COMPANY_TYPES,
  JOB_STATUSES,
  type Job,
  type JobDraft,
  type JobStatus,
  type ResumeVersion,
} from "./types";

export interface JobStatusMeta {
  label: string;
  description: string;
}

export const JOB_STATUS_META: Record<JobStatus, JobStatusMeta> = {
  screening: {
    label: "待筛选",
    description: "先收藏，判断是否值得投入时间",
  },
  preparing: {
    label: "准备投递",
    description: "正在针对岗位调整简历或准备材料",
  },
  applied: {
    label: "已投递",
    description: "简历已经投出，等待筛选",
  },
  written: {
    label: "笔试",
    description: "收到笔试或在线测评通知",
  },
  interview: {
    label: "面试",
    description: "进入一面、二面或终面环节",
  },
  offer_pending: {
    label: "待录用通知",
    description: "流程接近尾声，等待正式结果",
  },
  offered: {
    label: "已录用",
    description: "已经拿到录用通知",
  },
  closed: {
    label: "已结束",
    description: "未通过、主动放弃或岗位关闭",
  },
};

export const JOB_STATUS_ORDER: readonly JobStatus[] = JOB_STATUSES;

export function isAppliedJobStatus(status: JobStatus): boolean {
  return APPLIED_JOB_STATUSES.includes(status);
}

export function getNextJobStatus(status: JobStatus): JobStatus | null {
  if (status === "offered" || status === "closed") return null;
  const index = JOB_STATUSES.indexOf(status);
  return JOB_STATUSES[index + 1] ?? null;
}

/**
 * When a job moves into an applied stage, make sure it has an application date
 * so weekly submission stats stay honest. Existing dates are never overwritten.
 */
export function applyStatusToJob(
  job: Job,
  status: JobStatus,
  todayKey: string,
): Job {
  return {
    ...job,
    status,
    appliedDate:
      isAppliedJobStatus(status) && !job.appliedDate
        ? todayKey
        : job.appliedDate,
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeJobDraftForSave(
  draft: JobDraft,
  todayKey: string,
): JobDraft {
  return {
    ...draft,
    appliedDate:
      isAppliedJobStatus(draft.status) && !draft.appliedDate
        ? todayKey
        : draft.appliedDate,
  };
}

/* ----------------------------- Dates & stats ----------------------------- */

export function getWeekBounds(todayKey: string): {
  startDate: string;
  endDate: string;
} {
  const today = parseDateKey(todayKey);
  const weekday = today.getDay(); // 0 = Sunday
  const daysSinceMonday = weekday === 0 ? 6 : weekday - 1;
  const startDate = addDaysToKey(todayKey, -daysSinceMonday);
  const endDate = addDaysToKey(startDate, 6);
  return { startDate, endDate };
}

export function countWeeklyApplications(
  jobs: Job[],
  todayKey: string,
): number {
  const { startDate, endDate } = getWeekBounds(todayKey);
  return jobs.filter(
    (job) =>
      job.appliedDate !== null &&
      job.appliedDate >= startDate &&
      job.appliedDate <= endDate,
  ).length;
}

export function countActiveApplications(jobs: Job[]): number {
  const activeStatuses: JobStatus[] = [
    "applied",
    "written",
    "interview",
    "offer_pending",
  ];
  return jobs.filter((job) => activeStatuses.includes(job.status)).length;
}

export type DeadlineTone = "none" | "normal" | "soon" | "expired";

export interface DeadlineInfo {
  tone: DeadlineTone;
  label: string;
  daysLeft: number | null;
}

export function getDeadlineInfo(
  job: Pick<Job, "deadline" | "status">,
  todayKey: string,
): DeadlineInfo {
  if (!job.deadline) {
    return { tone: "none", label: "", daysLeft: null };
  }
  if (job.status === "closed" || job.status === "offered") {
    return { tone: "none", label: "", daysLeft: null };
  }

  const daysLeft = differenceInCalendarDays(
    parseDateKey(job.deadline),
    parseDateKey(todayKey),
  );

  if (daysLeft < 0) {
    return { tone: "expired", label: "已截止", daysLeft };
  }
  if (daysLeft === 0) {
    return { tone: "soon", label: "今天截止", daysLeft };
  }
  if (daysLeft <= 7) {
    return { tone: "soon", label: `${daysLeft} 天后截止`, daysLeft };
  }
  return {
    tone: "normal",
    label: `${formatShortDate(job.deadline)}截止`,
    daysLeft,
  };
}

/* ----------------------------- Filtering ----------------------------- */

export const ALL_FILTER = "all" as const;

export interface JobFilters {
  query: string;
  companyType: (typeof COMPANY_TYPES)[number] | typeof ALL_FILTER;
  location: string | typeof ALL_FILTER;
  status: JobStatus | typeof ALL_FILTER;
}

export const EMPTY_JOB_FILTERS: JobFilters = {
  query: "",
  companyType: ALL_FILTER,
  location: ALL_FILTER,
  status: ALL_FILTER,
};

export function hasActiveJobFilters(filters: JobFilters): boolean {
  return (
    filters.query.trim().length > 0 ||
    filters.companyType !== ALL_FILTER ||
    filters.location !== ALL_FILTER ||
    filters.status !== ALL_FILTER
  );
}

export function countActiveFilterGroups(filters: JobFilters): number {
  let count = 0;
  if (filters.companyType !== ALL_FILTER) count += 1;
  if (filters.location !== ALL_FILTER) count += 1;
  if (filters.status !== ALL_FILTER) count += 1;
  return count;
}

export function filterJobs(jobs: Job[], filters: JobFilters): Job[] {
  const query = filters.query.trim().toLowerCase();

  return jobs.filter((job) => {
    if (filters.companyType !== ALL_FILTER && job.companyType !== filters.companyType) {
      return false;
    }
    if (filters.location !== ALL_FILTER && job.location !== filters.location) {
      return false;
    }
    if (filters.status !== ALL_FILTER && job.status !== filters.status) {
      return false;
    }
    if (query) {
      const haystack =
        `${job.companyName} ${job.jobTitle} ${job.location} ${job.notes}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function getJobLocationOptions(jobs: Job[]): string[] {
  return Array.from(
    new Set(jobs.map((job) => job.location.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, "zh-CN"));
}

function compareDeadline(a: Job, b: Job): number {
  if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
  if (a.deadline) return -1;
  if (b.deadline) return 1;
  return b.updatedAt.localeCompare(a.updatedAt);
}

/** Soonest deadlines first, jobs without deadlines last. */
export function sortJobsForBoard(jobs: Job[]): Job[] {
  return [...jobs].sort(compareDeadline);
}

export function groupJobsByStatus(jobs: Job[]): Record<JobStatus, Job[]> {
  const grouped = Object.fromEntries(
    JOB_STATUSES.map((status) => [status, [] as Job[]]),
  ) as Record<JobStatus, Job[]>;

  for (const job of sortJobsForBoard(jobs)) {
    grouped[job.status].push(job);
  }
  return grouped;
}

export function countJobsUsingResume(
  jobs: Job[],
  resumeVersionId: string,
): number {
  return jobs.filter((job) => job.resumeVersionId === resumeVersionId).length;
}

export function findResumeVersion(
  versions: ResumeVersion[],
  id: string | null,
): ResumeVersion | null {
  if (!id) return null;
  return versions.find((version) => version.id === id) ?? null;
}

export function sortResumeVersions(versions: ResumeVersion[]): ResumeVersion[] {
  return [...versions].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.createdAt.localeCompare(b.createdAt);
  });
}
