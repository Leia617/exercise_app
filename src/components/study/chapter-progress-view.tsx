"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  GraduationCap,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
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
import { SUBJECT_META } from "@/lib/domain/defaults";
import { getChapterProgress, getSubjectDisplayName } from "@/lib/domain/study-plan";
import { validateChapterDraft } from "@/lib/domain/module-validation";
import {
  SUBJECT_KEYS,
  type ChapterDraft,
  type StudyChapter,
  type SubjectKey,
  type UserProfile,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { SUBJECT_VISUAL } from "./presentation";

interface ChapterProgressViewProps {
  profile: UserProfile;
  chapters: StudyChapter[];
  onSaveChapter: (
    draft: ChapterDraft,
    chapterId: string | null,
  ) => Promise<StudyChapter | null>;
  onToggleChapter: (chapterId: string) => Promise<boolean>;
  onDeleteChapter: (chapterId: string) => Promise<boolean>;
}

interface ChapterFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chapter: StudyChapter | null;
  initialSubject: SubjectKey;
  profile: UserProfile;
  onSave: (draft: ChapterDraft) => Promise<boolean>;
}

function ChapterFormSheet({
  open,
  onOpenChange,
  chapter,
  initialSubject,
  profile,
  onSave,
}: ChapterFormSheetProps) {
  const [subject, setSubject] = useState<SubjectKey>(initialSubject);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSubject(chapter?.subject ?? initialSubject);
    setTitle(chapter?.title ?? "");
    setError(null);
    setSubmitting(false);
  }, [open, chapter, initialSubject]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateChapterDraft({ subject, title });
    if (!result.ok) {
      setError(result.errors.title ?? result.errors.subject ?? "请检查章节信息。");
      return;
    }

    setSubmitting(true);
    const saved = await onSave(result.value);
    if (saved) {
      onOpenChange(false);
    } else {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[480px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{chapter ? "编辑章节" : "添加章节"}</SheetTitle>
          <SheetDescription>
            科目二的知识模块可以随报考科目和复习资料自由调整。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <Label id="chapter-subject-label" className="mb-2">
                所属科目
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="chapter-subject-label"
                className="grid grid-cols-2 gap-2.5"
              >
                {SUBJECT_KEYS.map((key) => {
                  const display = getSubjectDisplayName(key, profile);
                  const visual = SUBJECT_VISUAL[key];
                  const selected = subject === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`chapter-subject-${key}`}
                      onClick={() => setSubject(key)}
                      className={cn(
                        "flex min-h-[62px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2.5 text-left outline-none transition-all active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                        selected
                          ? cn("border-transparent ring-[1.5px] ring-current/20", visual.soft, visual.text)
                          : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                      )}
                    >
                      <span className="text-[11px] leading-none font-medium opacity-80">
                        {display.shortLabel}
                      </span>
                      <span className="mt-1.5 text-[13px] leading-tight font-medium">
                        {display.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="chapter-title">章节名称</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {title.length}/40
                </span>
              </div>
              <Input
                id="chapter-title"
                data-testid="chapter-title-input"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="例如：中学教学"
                maxLength={40}
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "chapter-title-error" : undefined}
              />
              {error ? (
                <p
                  id="chapter-title-error"
                  role="alert"
                  className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {error}
                </p>
              ) : null}
            </div>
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
              data-testid="chapter-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {chapter ? "保存修改" : "添加章节"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function ChapterProgressView({
  profile,
  chapters,
  onSaveChapter,
  onToggleChapter,
  onDeleteChapter,
}: ChapterProgressViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<StudyChapter | null>(null);
  const [formSubject, setFormSubject] = useState<SubjectKey>("subjectOne");
  const [chapterToDelete, setChapterToDelete] = useState<StudyChapter | null>(null);

  const subjectOneProgress = getChapterProgress(chapters, "subjectOne");
  const subjectTwoProgress = getChapterProgress(chapters, "subjectTwo");

  const openAddChapter = (subject: SubjectKey) => {
    setEditingChapter(null);
    setFormSubject(subject);
    setFormOpen(true);
  };

  const openEditChapter = (chapter: StudyChapter) => {
    setEditingChapter(chapter);
    setFormSubject(chapter.subject);
    setFormOpen(true);
  };

  const handleSave = async (draft: ChapterDraft): Promise<boolean> => {
    const saved = await onSaveChapter(draft, editingChapter?.id ?? null);
    return saved !== null;
  };

  const confirmDelete = () => {
    const chapter = chapterToDelete;
    setChapterToDelete(null);
    if (chapter) {
      void onDeleteChapter(chapter.id);
    }
  };

  const summaryCards = SUBJECT_KEYS.map((subject) => {
    const display = getSubjectDisplayName(subject, profile);
    const progress =
      subject === "subjectOne" ? subjectOneProgress : subjectTwoProgress;
    const visual = SUBJECT_VISUAL[subject];
    const Icon = subject === "subjectOne" ? BookOpen : GraduationCap;

    return (
      <div
        key={subject}
        data-testid={`subject-summary-${subject}`}
        className="paper-card rounded-card p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-9 items-center justify-center rounded-[13px]",
              visual.soft,
              visual.text,
            )}
          >
            <Icon className="size-[18px]" strokeWidth={1.85} />
          </span>
          <p className="text-[19px] leading-none font-semibold tracking-[-0.02em] text-foreground tabular">
            {progress.completed}
            <span className="text-[12px] font-medium text-ink-faint">
              /{progress.total}
            </span>
          </p>
        </div>
        <p className="mt-3.5 text-[10.5px] leading-none font-medium text-ink-faint">
          {display.shortLabel}
        </p>
        <p className="mt-1.5 text-[14px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
          {display.name}
        </p>
        <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-secondary/80">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", visual.bar)}
            style={{ width: `${progress.percent}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] leading-none text-muted-foreground tabular">
          已完成 {progress.completed} 章
          {progress.total > 0 ? ` · ${progress.percent}%` : ""}
        </p>
      </div>
    );
  });

  return (
    <div className="space-y-7">
      <section aria-label="科目章节完成概览">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">{summaryCards}</div>
        <p className="mt-3 px-1 text-[11.5px] leading-relaxed text-ink-faint">
          章节列表是初始参考模块（{profile.examStage}学段），全部可以改名、增删；完成一章就勾选一次。
        </p>
      </section>

      {SUBJECT_KEYS.map((subject) => {
        const display = getSubjectDisplayName(subject, profile);
        const visual = SUBJECT_VISUAL[subject];
        const subjectChapters = chapters
          .filter((chapter) => chapter.subject === subject)
          .sort((a, b) => a.order - b.order);
        const progress =
          subject === "subjectOne" ? subjectOneProgress : subjectTwoProgress;

        return (
          <section
            key={subject}
            aria-labelledby={`chapters-heading-${subject}`}
            className="paper-card rounded-card p-2 sm:p-2.5"
          >
            <div className="flex items-center justify-between gap-3 px-3 pt-2.5 pb-2">
              <div className="min-w-0">
                <h2
                  id={`chapters-heading-${subject}`}
                  className="text-[14.5px] leading-tight font-semibold tracking-[-0.01em] text-foreground"
                >
                  {display.fullLabel}
                </h2>
                <p className="mt-1 text-[11.5px] leading-none text-muted-foreground tabular">
                  已完成 {progress.completed} / {progress.total} 章
                  {progress.total > 0 ? ` · ${progress.percent}%` : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid={`add-chapter-${subject}`}
                onClick={() => openAddChapter(subject)}
                className="h-9 shrink-0 gap-1 rounded-full px-3 text-[12px] text-ink-soft"
              >
                <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
                添加章节
              </Button>
            </div>

            {subjectChapters.length > 0 ? (
              <ul aria-label={`${display.fullLabel}章节列表`} className="flex flex-col gap-0.5">
                {subjectChapters.map((chapter, index) => {
                  const completed = chapter.completed;

                  return (
                    <li
                      key={chapter.id}
                      data-testid="chapter-row"
                      data-completed={completed}
                      className={cn(
                        "flex items-start gap-1 rounded-[18px] px-2.5 py-3 transition-colors",
                        completed ? "bg-study-wash/80" : "hover:bg-[#faf8f3]",
                      )}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={completed}
                        aria-label={
                          completed
                            ? `取消完成章节：${chapter.title}`
                            : `完成章节：${chapter.title}`
                        }
                        onClick={() => {
                          void onToggleChapter(chapter.id);
                        }}
                        className="group/check -mt-2.5 -ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full outline-none transition-transform active:scale-90 focus-visible:ring-[3px] focus-visible:ring-ring/35"
                      >
                        <span
                          className={cn(
                            "flex size-6 items-center justify-center rounded-[9px] border transition-all duration-200",
                            completed
                              ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_12px_-8px_rgba(63,92,69,0.8)]"
                              : "border-[1.5px] border-ink-faint/45 bg-card group-hover/check:border-primary/65 group-hover/check:bg-study-wash",
                          )}
                        >
                          {completed ? (
                            <Check
                              className="size-3.5 animate-check-pop stroke-[2.8]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                      </button>

                      <button
                        type="button"
                        aria-label={`编辑章节：${chapter.title}`}
                        onClick={() => openEditChapter(chapter)}
                        className="min-w-0 flex-1 rounded-xl px-1 py-0.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
                      >
                        <span className="block text-[10.5px] leading-none font-medium text-ink-faint tabular">
                          {String(index + 1).padStart(2, "0")} · {SUBJECT_META[subject].shortLabel}
                        </span>
                        <span
                          className={cn(
                            "mt-1.5 block text-[14.5px] leading-snug font-medium tracking-[-0.005em]",
                            completed
                              ? "text-ink-soft line-through decoration-ink-faint/45 decoration-[1.2px]"
                              : "text-foreground",
                          )}
                        >
                          {chapter.title}
                        </span>
                        {completed ? (
                          <span className="mt-1 block text-[10.5px] leading-none font-medium text-study">
                            已完成
                          </span>
                        ) : null}
                      </button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={`更多操作：${chapter.title}`}
                            className="-mt-1.5 -mr-1 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary data-[state=open]:text-ink-soft"
                          >
                            <MoreHorizontal className="size-[18px]" aria-hidden="true" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={2} className="w-[164px]">
                          <DropdownMenuItem onSelect={() => openEditChapter(chapter)}>
                            <Pencil aria-hidden="true" />
                            编辑章节
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setChapterToDelete(chapter)}
                          >
                            <Trash2 aria-hidden="true" />
                            删除章节
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center px-5 py-8 text-center">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-11 items-center justify-center rounded-full",
                    visual.soft,
                    visual.text,
                  )}
                >
                  <BookOpen className="size-[18px]" strokeWidth={1.8} />
                </span>
                <p className="mt-3 text-[14px] font-medium text-foreground">
                  还没有{display.shortLabel}章节
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                  按你的复习资料添加章节，之后可以随时改名或删除。
                </p>
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  onClick={() => openAddChapter(subject)}
                  className="mt-4 h-9 px-4 text-[12.5px]"
                >
                  <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
                  添加一个章节
                </Button>
              </div>
            )}
          </section>
        );
      })}

      <ChapterFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        chapter={editingChapter}
        initialSubject={formSubject}
        profile={profile}
        onSave={handleSave}
      />

      <AlertDialog
        open={chapterToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setChapterToDelete(null);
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
            <AlertDialogTitle>删除这个章节？</AlertDialogTitle>
            <AlertDialogDescription>
              {chapterToDelete ? (
                <>
                  「{chapterToDelete.title}」会从章节进度中移除，删除后无法恢复。
                  已经记录在错题本里的关联错题会保留，章节名称会作为当时的快照留下。
                </>
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留章节</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="confirm-delete-chapter-button"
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
