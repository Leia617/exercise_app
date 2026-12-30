"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { getProgressRepository } from "@/lib/data";
import { newId, nowIso } from "@/lib/date";
import {
  JOB_STATUS_META,
  applyStatusToJob,
  normalizeJobDraftForSave,
  sortResumeVersions,
} from "@/lib/domain/career";
import type {
  Job,
  JobDraft,
  JobStatus,
  ResumeVersion,
  ResumeVersionDraft,
} from "@/lib/domain/types";

interface CareerState {
  ready: boolean;
  error: string | null;
  jobs: Job[];
  resumeVersions: ResumeVersion[];
}

const INITIAL_STATE: CareerState = {
  ready: false,
  error: null,
  jobs: [],
  resumeVersions: [],
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "求职数据暂时没有读取成功，请稍后再试。";
}

export function useCareerData() {
  const [state, setState] = useState<CareerState>(INITIAL_STATE);
  const [reloadToken, setReloadToken] = useState(0);
  const stateRef = useRef<CareerState>(INITIAL_STATE);

  const applyState = useCallback(
    (updater: (previous: CareerState) => CareerState) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    applyState((previous) => ({ ...previous, ready: false, error: null }));

    const load = async () => {
      try {
        const repository = getProgressRepository();
        const [jobs, resumeVersions] = await Promise.all([
          repository.getJobs(),
          repository.getResumeVersions(),
        ]);

        if (cancelled) return;
        applyState(() => ({
          ready: true,
          error: null,
          jobs,
          resumeVersions: sortResumeVersions(resumeVersions),
        }));
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load career data", error);
        applyState((previous) => ({
          ...previous,
          ready: true,
          error: getErrorMessage(error),
        }));
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [applyState, reloadToken]);

  const reload = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const saveJob = useCallback(
    async (
      draft: JobDraft,
      jobId: string | null,
      todayKey: string,
    ): Promise<Job | null> => {
      const existing = jobId
        ? stateRef.current.jobs.find((job) => job.id === jobId) ?? null
        : null;
      const timestamp = nowIso();
      const normalized = normalizeJobDraftForSave(draft, todayKey);
      const job: Job = {
        ...normalized,
        id: existing?.id ?? newId("job"),
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveJob(job);
        applyState((current) => ({
          ...current,
          jobs: [
            job,
            ...current.jobs.filter((entry) => entry.id !== job.id),
          ],
        }));
        toast.success(existing ? "岗位信息已更新。" : "岗位已添加。", {
          duration: 1800,
        });
        return job;
      } catch (error) {
        console.error("Failed to save job", error);
        toast.error("岗位没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const updateJobStatus = useCallback(
    async (
      jobId: string,
      status: JobStatus,
      todayKey: string,
    ): Promise<boolean> => {
      const existing = stateRef.current.jobs.find((job) => job.id === jobId);
      if (!existing) return false;
      if (existing.status === status) return true;

      const next = applyStatusToJob(existing, status, todayKey);
      applyState((current) => ({
        ...current,
        jobs: [
          next,
          ...current.jobs.filter((job) => job.id !== jobId),
        ],
      }));

      try {
        await getProgressRepository().saveJob(next);
        toast(`已移到「${JOB_STATUS_META[status].label}」`, {
          description:
            existing.status !== status && !existing.appliedDate && next.appliedDate
              ? "已把今天记为投递日期，本周投递统计会同步更新。"
              : JOB_STATUS_META[status].description,
          duration: 2200,
        });
        return true;
      } catch (error) {
        console.error("Failed to update job status", error);
        applyState((current) => ({
          ...current,
          jobs: current.jobs.map((job) =>
            job.id === jobId ? existing : job,
          ),
        }));
        toast.error("状态没有更新成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const deleteJob = useCallback(
    async (jobId: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteJob(jobId);
        applyState((current) => ({
          ...current,
          jobs: current.jobs.filter((job) => job.id !== jobId),
        }));
        toast("已删除岗位。", { duration: 1800 });
        return true;
      } catch (error) {
        console.error("Failed to delete job", error);
        toast.error("岗位没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /* ----------------------------- Resume versions ----------------------------- */

  const saveResumeVersion = useCallback(
    async (
      draft: ResumeVersionDraft,
      versionId: string | null,
    ): Promise<ResumeVersion | null> => {
      const previous = stateRef.current;
      const existing = versionId
        ? previous.resumeVersions.find((version) => version.id === versionId) ??
          null
        : null;
      const timestamp = nowIso();
      const order = existing
        ? existing.order
        : previous.resumeVersions.reduce(
            (max, version) => Math.max(max, version.order),
            0,
          ) + 1;

      const version: ResumeVersion = {
        id: existing?.id ?? newId("resume"),
        name: draft.name.trim(),
        fileUrl: draft.fileUrl.trim(),
        suitableFor: draft.suitableFor.trim(),
        notes: draft.notes.trim(),
        order,
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveResumeVersion(version);
        applyState((current) => ({
          ...current,
          resumeVersions: sortResumeVersions([
            ...current.resumeVersions.filter((entry) => entry.id !== version.id),
            version,
          ]),
        }));
        toast.success(existing ? "简历版本已更新。" : "简历版本已添加。", {
          duration: 1800,
        });
        return version;
      } catch (error) {
        console.error("Failed to save resume version", error);
        toast.error("简历版本没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const deleteResumeVersion = useCallback(
    async (versionId: string): Promise<boolean> => {
      const previous = stateRef.current;
      const timestamp = nowIso();
      const affected = previous.jobs
        .filter((job) => job.resumeVersionId === versionId)
        .map((job) => ({
          ...job,
          resumeVersionId: null,
          updatedAt: timestamp,
        }));

      try {
        const repository = getProgressRepository();
        if (affected.length > 0) {
          await repository.saveJobs(affected);
        }
        await repository.deleteResumeVersion(versionId);

        applyState((current) => {
          const affectedById = new Map(affected.map((job) => [job.id, job]));
          return {
            ...current,
            resumeVersions: current.resumeVersions.filter(
              (version) => version.id !== versionId,
            ),
            jobs: current.jobs.map((job) => affectedById.get(job.id) ?? job),
          };
        });

        toast(
          affected.length > 0
            ? "已删除简历版本，关联岗位已改为「未选择」。"
            : "已删除简历版本。",
          { duration: 2200 },
        );
        return true;
      } catch (error) {
        console.error("Failed to delete resume version", error);
        toast.error("简历版本没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  return {
    ready: state.ready,
    error: state.error,
    jobs: state.jobs,
    resumeVersions: state.resumeVersions,
    reload,
    saveJob,
    updateJobStatus,
    deleteJob,
    saveResumeVersion,
    deleteResumeVersion,
  };
}

export type CareerDataController = ReturnType<typeof useCareerData>;
