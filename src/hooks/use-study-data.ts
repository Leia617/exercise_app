"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { getProgressRepository } from "@/lib/data";
import { newId, nowIso } from "@/lib/date";
import type {
  ChapterDraft,
  DayRecord,
  ExamRecord,
  ExamRecordDraft,
  MistakeDraft,
  MistakeItem,
  StudyChapter,
  UserProfile,
} from "@/lib/domain/types";

interface StudyState {
  ready: boolean;
  error: string | null;
  profile: UserProfile | null;
  days: DayRecord[];
  chapters: StudyChapter[];
  examRecords: ExamRecord[];
  mistakes: MistakeItem[];
}

const INITIAL_STATE: StudyState = {
  ready: false,
  error: null,
  profile: null,
  days: [],
  chapters: [],
  examRecords: [],
  mistakes: [],
};

function sortChapters(chapters: StudyChapter[]): StudyChapter[] {
  return [...chapters].sort((a, b) => {
    if (a.subject !== b.subject) return a.subject === "subjectOne" ? -1 : 1;
    return a.order - b.order || a.createdAt.localeCompare(b.createdAt);
  });
}

function sortExamRecords(records: ExamRecord[]): ExamRecord[] {
  return [...records].sort(
    (a, b) =>
      b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
  );
}

function sortMistakes(mistakes: MistakeItem[]): MistakeItem[] {
  return [...mistakes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "备考数据暂时没有读取成功，请稍后再试。";
}

export function useStudyData() {
  const [state, setState] = useState<StudyState>(INITIAL_STATE);
  const [reloadToken, setReloadToken] = useState(0);
  const stateRef = useRef<StudyState>(INITIAL_STATE);

  const applyState = useCallback(
    (updater: (previous: StudyState) => StudyState) => {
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
        const [profile, days, chapters, examRecords, mistakes] =
          await Promise.all([
            repository.getProfile(),
            repository.getAllDays(),
            repository.getChapters(),
            repository.getExamRecords(),
            repository.getMistakes(),
          ]);

        if (cancelled) return;
        applyState(() => ({
          ready: true,
          error: null,
          profile,
          days,
          chapters: sortChapters(chapters),
          examRecords: sortExamRecords(examRecords),
          mistakes: sortMistakes(mistakes),
        }));
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load study data", error);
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

  /** Keeps the calendar cache in sync when the shared day editor saves. */
  const upsertDay = useCallback(
    (day: DayRecord) => {
      applyState((previous) => {
        const others = previous.days.filter((entry) => entry.date !== day.date);
        return {
          ...previous,
          days: [...others, day].sort((a, b) => a.date.localeCompare(b.date)),
        };
      });
    },
    [applyState],
  );

  const saveExamDate = useCallback(
    async (examDate: string | null): Promise<boolean> => {
      const profile = stateRef.current.profile;
      if (!profile) return false;

      const nextProfile: UserProfile = { ...profile, examDate };
      try {
        await getProgressRepository().saveProfile(nextProfile);
        applyState((previous) => ({ ...previous, profile: nextProfile }));
        toast.success(
          examDate ? "考试日期已更新。" : "已清除考试日期。",
          { duration: 2000 },
        );
        return true;
      } catch (error) {
        console.error("Failed to save exam date", error);
        toast.error("考试日期没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /* ----------------------------- Chapters ----------------------------- */

  const saveChapter = useCallback(
    async (
      draft: ChapterDraft,
      chapterId: string | null,
    ): Promise<StudyChapter | null> => {
      const previous = stateRef.current;
      const existing = chapterId
        ? previous.chapters.find((chapter) => chapter.id === chapterId) ?? null
        : null;
      const timestamp = nowIso();

      const maxOrder = previous.chapters
        .filter(
          (chapter) =>
            chapter.subject === draft.subject && chapter.id !== existing?.id,
        )
        .reduce((max, chapter) => Math.max(max, chapter.order), 0);

      const chapter: StudyChapter = existing
        ? {
            ...existing,
            subject: draft.subject,
            title: draft.title.trim(),
            order:
              existing.subject === draft.subject
                ? existing.order
                : maxOrder + 1,
            updatedAt: timestamp,
          }
        : {
            id: newId("chapter"),
            subject: draft.subject,
            title: draft.title.trim(),
            completed: false,
            order: maxOrder + 1,
            completedAt: null,
            createdAt: timestamp,
            updatedAt: timestamp,
          };

      try {
        const repository = getProgressRepository();
        await repository.saveChapter(chapter);

        // Keep the snapshot title on linked mistakes readable after a rename.
        let updatedMistakes = previous.mistakes;
        if (existing && existing.title !== chapter.title) {
          const linked = previous.mistakes.filter(
            (mistake) => mistake.chapterId === chapter.id,
          );
          if (linked.length > 0) {
            const nextLinked = linked.map((mistake) => ({
              ...mistake,
              chapterTitle: chapter.title,
              updatedAt: timestamp,
            }));
            const results = await Promise.allSettled(
              nextLinked.map((mistake) => repository.saveMistake(mistake)),
            );
            const fulfilledIds = new Set(
              nextLinked
                .filter((_, index) => results[index]?.status === "fulfilled")
                .map((mistake) => mistake.id),
            );
            updatedMistakes = sortMistakes(
              previous.mistakes.map((mistake) =>
                fulfilledIds.has(mistake.id)
                  ? nextLinked.find((entry) => entry.id === mistake.id) ?? mistake
                  : mistake,
              ),
            );
          }
        }

        applyState((current) => ({
          ...current,
          chapters: sortChapters([
            ...current.chapters.filter((entry) => entry.id !== chapter.id),
            chapter,
          ]),
          mistakes: updatedMistakes,
        }));
        toast.success(existing ? "章节已更新。" : "章节已添加。", {
          duration: 1800,
        });
        return chapter;
      } catch (error) {
        console.error("Failed to save chapter", error);
        toast.error("章节没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const toggleChapter = useCallback(
    async (chapterId: string): Promise<boolean> => {
      const existing = stateRef.current.chapters.find(
        (chapter) => chapter.id === chapterId,
      );
      if (!existing) return false;

      const timestamp = nowIso();
      const next: StudyChapter = {
        ...existing,
        completed: !existing.completed,
        completedAt: !existing.completed ? timestamp : null,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveChapter(next);
        applyState((current) => ({
          ...current,
          chapters: sortChapters(
            current.chapters.map((chapter) =>
              chapter.id === chapterId ? next : chapter,
            ),
          ),
        }));
        return true;
      } catch (error) {
        console.error("Failed to toggle chapter", error);
        toast.error("章节进度没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const deleteChapter = useCallback(
    async (chapterId: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteChapter(chapterId);
        applyState((current) => ({
          ...current,
          chapters: current.chapters.filter(
            (chapter) => chapter.id !== chapterId,
          ),
        }));
        toast("已删除章节。", { duration: 1800 });
        return true;
      } catch (error) {
        console.error("Failed to delete chapter", error);
        toast.error("章节没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /* ----------------------------- Exam records ----------------------------- */

  const saveExamRecord = useCallback(
    async (
      draft: ExamRecordDraft,
      recordId: string | null,
    ): Promise<ExamRecord | null> => {
      const existing = recordId
        ? stateRef.current.examRecords.find((record) => record.id === recordId) ??
          null
        : null;
      const timestamp = nowIso();
      const record: ExamRecord = {
        ...draft,
        id: existing?.id ?? newId("exam"),
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveExamRecord(record);
        applyState((current) => ({
          ...current,
          examRecords: sortExamRecords([
            ...current.examRecords.filter((entry) => entry.id !== record.id),
            record,
          ]),
        }));
        toast.success(existing ? "练习记录已更新。" : "练习记录已添加。", {
          duration: 1800,
        });
        return record;
      } catch (error) {
        console.error("Failed to save exam record", error);
        toast.error("记录没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const deleteExamRecord = useCallback(
    async (recordId: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteExamRecord(recordId);
        applyState((current) => ({
          ...current,
          examRecords: current.examRecords.filter(
            (record) => record.id !== recordId,
          ),
        }));
        toast("已删除练习记录。", { duration: 1800 });
        return true;
      } catch (error) {
        console.error("Failed to delete exam record", error);
        toast.error("记录没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  /* ----------------------------- Mistakes ----------------------------- */

  const saveMistake = useCallback(
    async (
      draft: MistakeDraft,
      mistakeId: string | null,
    ): Promise<MistakeItem | null> => {
      const previous = stateRef.current;
      const existing = mistakeId
        ? previous.mistakes.find((mistake) => mistake.id === mistakeId) ?? null
        : null;
      const chapter = draft.chapterId
        ? previous.chapters.find((entry) => entry.id === draft.chapterId) ?? null
        : null;
      const timestamp = nowIso();
      const mistake: MistakeItem = {
        id: existing?.id ?? newId("mistake"),
        subject: draft.subject,
        chapterId: chapter?.id ?? null,
        chapterTitle: chapter?.title ?? "",
        source: draft.source.trim(),
        question: draft.question.trim(),
        wrongReason: draft.wrongReason.trim(),
        correctIdea: draft.correctIdea.trim(),
        mastered: existing?.mastered ?? false,
        masteredAt: existing?.masteredAt ?? null,
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveMistake(mistake);
        applyState((current) => ({
          ...current,
          mistakes: sortMistakes([
            ...current.mistakes.filter((entry) => entry.id !== mistake.id),
            mistake,
          ]),
        }));
        toast.success(existing ? "错题已更新。" : "错题已加入错题本。", {
          duration: 1800,
        });
        return mistake;
      } catch (error) {
        console.error("Failed to save mistake", error);
        toast.error("错题没有保存成功，请再试一次。");
        return null;
      }
    },
    [applyState],
  );

  const toggleMistakeMastered = useCallback(
    async (mistakeId: string): Promise<boolean> => {
      const existing = stateRef.current.mistakes.find(
        (mistake) => mistake.id === mistakeId,
      );
      if (!existing) return false;

      const timestamp = nowIso();
      const next: MistakeItem = {
        ...existing,
        mastered: !existing.mastered,
        masteredAt: !existing.mastered ? timestamp : null,
        updatedAt: timestamp,
      };

      try {
        await getProgressRepository().saveMistake(next);
        applyState((current) => ({
          ...current,
          mistakes: sortMistakes(
            current.mistakes.map((mistake) =>
              mistake.id === mistakeId ? next : mistake,
            ),
          ),
        }));
        return true;
      } catch (error) {
        console.error("Failed to toggle mistake", error);
        toast.error("错题状态没有保存成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  const deleteMistake = useCallback(
    async (mistakeId: string): Promise<boolean> => {
      try {
        await getProgressRepository().deleteMistake(mistakeId);
        applyState((current) => ({
          ...current,
          mistakes: current.mistakes.filter(
            (mistake) => mistake.id !== mistakeId,
          ),
        }));
        toast("已从错题本删除。", { duration: 1800 });
        return true;
      } catch (error) {
        console.error("Failed to delete mistake", error);
        toast.error("错题没有删除成功，请再试一次。");
        return false;
      }
    },
    [applyState],
  );

  return {
    ready: state.ready,
    error: state.error,
    profile: state.profile,
    days: state.days,
    chapters: state.chapters,
    examRecords: state.examRecords,
    mistakes: state.mistakes,
    reload,
    upsertDay,
    saveExamDate,
    saveChapter,
    toggleChapter,
    deleteChapter,
    saveExamRecord,
    deleteExamRecord,
    saveMistake,
    toggleMistakeMastered,
    deleteMistake,
  };
}

export type StudyDataController = ReturnType<typeof useStudyData>;
