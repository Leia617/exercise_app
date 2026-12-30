"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Info,
  LoaderCircle,
  MoreHorizontal,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { SectionHeading } from "@/components/home/section-heading";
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
import { Textarea } from "@/components/ui/textarea";
import { validateMistakeDraft } from "@/lib/domain/module-validation";
import { getSubjectDisplayName } from "@/lib/domain/study-plan";
import {
  SUBJECT_KEYS,
  type MistakeDraft,
  type MistakeItem,
  type StudyChapter,
  type SubjectKey,
  type UserProfile,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import { SUBJECT_VISUAL } from "./presentation";

type SubjectFilter = typeof SUBJECT_KEYS[number] | "all";
type StatusFilter = "all" | "pending" | "mastered";

interface MistakeBookViewProps {
  profile: UserProfile;
  chapters: StudyChapter[];
  mistakes: MistakeItem[];
  onSaveMistake: (
    draft: MistakeDraft,
    mistakeId: string | null,
  ) => Promise<MistakeItem | null>;
  onToggleMastered: (mistakeId: string) => Promise<boolean>;
  onDeleteMistake: (mistakeId: string) => Promise<boolean>;
}

function shorten(text: string, max = 26): string {
  const singleLine = text.replace(/\s+/g, " ").trim();
  return singleLine.length > max
    ? `${singleLine.slice(0, max)}…`
    : singleLine;
}

interface MistakeFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mistake: MistakeItem | null;
  profile: UserProfile;
  chapters: StudyChapter[];
  onSave: (draft: MistakeDraft) => Promise<boolean>;
}

function MistakeFormSheet({
  open,
  onOpenChange,
  mistake,
  profile,
  chapters,
  onSave,
}: MistakeFormSheetProps) {
  const [subject, setSubject] = useState<SubjectKey>("subjectOne");
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [source, setSource] = useState("");
  const [question, setQuestion] = useState("");
  const [wrongReason, setWrongReason] = useState("");
  const [correctIdea, setCorrectIdea] = useState("");
  const [errors, setErrors] = useState<
    ReturnType<typeof validateMistakeDraft>["errors"]
  >({});
  const [submitting, setSubmitting] = useState(false);
  const questionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setSubject(mistake?.subject ?? "subjectOne");
    setChapterId(mistake?.chapterId ?? null);
    setSource(mistake?.source ?? "");
    setQuestion(mistake?.question ?? "");
    setWrongReason(mistake?.wrongReason ?? "");
    setCorrectIdea(mistake?.correctIdea ?? "");
    setErrors({});
    setSubmitting(false);
  }, [open, mistake]);

  const chapterOptions = chapters
    .filter((chapter) => chapter.subject === subject)
    .sort((a, b) => a.order - b.order);

  const handleSubjectChange = (nextSubject: SubjectKey) => {
    setSubject(nextSubject);
    setChapterId((previous) => {
      if (!previous) return null;
      const chapter = chapters.find((entry) => entry.id === previous);
      return chapter?.subject === nextSubject ? previous : null;
    });
    setErrors((previous) => ({ ...previous, subject: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateMistakeDraft({
      subject,
      chapterId,
      source,
      question,
      wrongReason,
      correctIdea,
    });
    setErrors(result.errors);

    if (!result.ok) {
      if (result.errors.question) questionRef.current?.focus();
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

  const isEditing = mistake !== null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[560px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{isEditing ? "编辑错题" : "添加错题"}</SheetTitle>
          <SheetDescription>
            写下错在哪里，比抄下整道题更有用。之后可以随时回来补充或修改。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <Label id="mistake-subject-label" className="mb-2">
                所属科目
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="mistake-subject-label"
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
                      data-testid={`mistake-subject-${key}`}
                      onClick={() => handleSubjectChange(key)}
                      className={cn(
                        "flex min-h-[58px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left outline-none transition-all active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                        selected
                          ? cn(
                              "border-transparent ring-[1.5px] ring-current/20",
                              visual.soft,
                              visual.text,
                            )
                          : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                      )}
                    >
                      <span className="text-[10.5px] leading-none font-medium opacity-80">
                        {display.shortLabel}
                      </span>
                      <span className="mt-1.5 text-[12.5px] leading-tight font-medium">
                        {display.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              {errors.subject ? (
                <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                  {errors.subject}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="mistake-chapter" className="mb-2">
                关联章节（可选）
              </Label>
              <div className="relative">
                <select
                  id="mistake-chapter"
                  data-testid="mistake-chapter-select"
                  value={chapterId ?? ""}
                  onChange={(event) =>
                    setChapterId(event.target.value || null)
                  }
                  className="h-12 w-full appearance-none rounded-2xl border border-input bg-card px-4 pr-10 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20"
                >
                  <option value="">不关联具体章节</option>
                  {chapterOptions.map((chapter) => (
                    <option key={chapter.id} value={chapter.id}>
                      {chapter.title}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-faint"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                如果章节列表里还没有对应模块，可以先去「章节进度」里添加。
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="mistake-source">题目来源（可选）</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {source.length}/60
                </span>
              </div>
              <Input
                id="mistake-source"
                data-testid="mistake-source-input"
                value={source}
                onChange={(event) => {
                  setSource(event.target.value);
                  setErrors((previous) => ({ ...previous, source: undefined }));
                }}
                placeholder="例如：2025 下半年真题 / 专项练习"
                maxLength={60}
                autoComplete="off"
                aria-invalid={Boolean(errors.source)}
              />
              {errors.source ? (
                <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                  {errors.source}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="mistake-question">题目或知识点</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {question.length}/300
                </span>
              </div>
              <Textarea
                ref={questionRef}
                id="mistake-question"
                data-testid="mistake-question-input"
                value={question}
                onChange={(event) => {
                  setQuestion(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    question: undefined,
                  }));
                }}
                placeholder="例如：德育过程的基本规律有哪些？我漏掉了「知情意行」的统一。"
                maxLength={300}
                rows={3}
                autoFocus={!isEditing}
                aria-invalid={Boolean(errors.question)}
                aria-describedby={
                  errors.question ? "mistake-question-error" : undefined
                }
              />
              {errors.question ? (
                <p
                  id="mistake-question-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {errors.question}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="mistake-wrong-reason">错误原因（可选）</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {wrongReason.length}/300
                </span>
              </div>
              <Textarea
                id="mistake-wrong-reason"
                data-testid="mistake-wrong-reason-input"
                value={wrongReason}
                onChange={(event) => {
                  setWrongReason(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    wrongReason: undefined,
                  }));
                }}
                placeholder="是概念混淆、审题不清，还是根本没记住？"
                maxLength={300}
                rows={2}
                aria-invalid={Boolean(errors.wrongReason)}
              />
              {errors.wrongReason ? (
                <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                  {errors.wrongReason}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="mistake-correct-idea">正确思路（可选）</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {correctIdea.length}/300
                </span>
              </div>
              <Textarea
                id="mistake-correct-idea"
                data-testid="mistake-correct-idea-input"
                value={correctIdea}
                onChange={(event) => {
                  setCorrectIdea(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    correctIdea: undefined,
                  }));
                }}
                placeholder="下次遇到同类题，应该怎么想？"
                maxLength={300}
                rows={3}
                aria-invalid={Boolean(errors.correctIdea)}
              />
              {errors.correctIdea ? (
                <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                  {errors.correctIdea}
                </p>
              ) : null}
            </div>

            <div className="flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft">
              <Info
                className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
                aria-hidden="true"
              />
              之后复习时，只要觉得这类题已经能稳定做对，就可以在错题本里标记为「已掌握」。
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
              data-testid="mistake-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {isEditing ? "保存修改" : "加入错题本"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function MistakeBookView({
  profile,
  chapters,
  mistakes,
  onSaveMistake,
  onToggleMastered,
  onDeleteMistake,
}: MistakeBookViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMistake, setEditingMistake] = useState<MistakeItem | null>(null);
  const [mistakeToDelete, setMistakeToDelete] = useState<MistakeItem | null>(
    null,
  );

  const pendingCount = mistakes.filter((mistake) => !mistake.mastered).length;
  const masteredCount = mistakes.length - pendingCount;

  const filteredMistakes = mistakes.filter((mistake) => {
    if (subjectFilter !== "all" && mistake.subject !== subjectFilter) {
      return false;
    }
    if (statusFilter === "pending" && mistake.mastered) return false;
    if (statusFilter === "mastered" && !mistake.mastered) return false;
    return true;
  });

  const openAdd = () => {
    setEditingMistake(null);
    setFormOpen(true);
  };

  const openEdit = (mistake: MistakeItem) => {
    setEditingMistake(mistake);
    setFormOpen(true);
  };

  const handleSave = async (draft: MistakeDraft): Promise<boolean> => {
    const saved = await onSaveMistake(draft, editingMistake?.id ?? null);
    return saved !== null;
  };

  const confirmDelete = () => {
    const mistake = mistakeToDelete;
    setMistakeToDelete(null);
    if (mistake) {
      void onDeleteMistake(mistake.id);
    }
  };

  const resetFilters = () => {
    setSubjectFilter("all");
    setStatusFilter("all");
  };

  const hasActiveFilters = subjectFilter !== "all" || statusFilter !== "all";

  const subjectFilterOptions: Array<{ value: SubjectFilter; label: string }> = [
    { value: "all", label: "全部科目" },
    ...SUBJECT_KEYS.map((key) => ({
      value: key as SubjectFilter,
      label: getSubjectDisplayName(key, profile).shortLabel,
    })),
  ];

  const statusFilterOptions: Array<{ value: StatusFilter; label: string }> = [
    { value: "all", label: "全部" },
    { value: "pending", label: "待复习" },
    { value: "mastered", label: "已掌握" },
  ];

  return (
    <div className="space-y-6">
      <section aria-labelledby="mistake-book-heading">
        <SectionHeading
          id="mistake-book-heading"
          title="错题本"
          meta={
            mistakes.length > 0
              ? `待复习 ${pendingCount} · 已掌握 ${masteredCount}`
              : "还没有错题"
          }
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="add-mistake-button"
              onClick={openAdd}
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              添加错题
            </Button>
          }
        />

        <div className="mb-4 flex flex-col gap-2.5 rounded-[22px] border border-border bg-card/70 p-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="按科目筛选错题"
            className="no-scrollbar flex gap-1.5 overflow-x-auto"
          >
            {subjectFilterOptions.map((option) => {
              const active = subjectFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  data-testid={`mistake-filter-subject-${option.value}`}
                  aria-pressed={active}
                  onClick={() => setSubjectFilter(option.value)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[12px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/35",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-ink-soft hover:bg-secondary/70",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="按掌握状态筛选错题"
            className="inline-flex w-fit shrink-0 rounded-full bg-secondary/70 p-1"
          >
            {statusFilterOptions.map((option) => {
              const active = statusFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  data-testid={`mistake-filter-status-${option.value}`}
                  aria-pressed={active}
                  onClick={() => setStatusFilter(option.value)}
                  className={cn(
                    "inline-flex h-8 items-center rounded-full px-3 text-[11.5px] font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/35",
                    active
                      ? "bg-card text-foreground shadow-[0_2px_6px_rgba(38,48,41,0.08)]"
                      : "text-ink-soft hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {mistakes.length === 0 ? (
          <div className="paper-card flex flex-col items-center rounded-card px-5 py-11 text-center">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full bg-study-soft text-study"
            >
              <NotebookPen className="size-5" strokeWidth={1.8} />
            </span>
            <p className="mt-3.5 text-[15px] font-medium text-foreground">
              错题本还是空的
            </p>
            <p className="mt-1.5 max-w-[290px] text-[12.5px] leading-relaxed text-muted-foreground">
              做错的题不是失败，而是下一次复习的路线图。把容易混淆的题记下来，定期回来看看。
            </p>
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={openAdd}
              data-testid="empty-add-mistake-button"
              className="mt-4 h-9 px-4 text-[12.5px]"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              记下第一道错题
            </Button>
          </div>
        ) : filteredMistakes.length === 0 ? (
          <div className="paper-card flex flex-col items-center rounded-card px-5 py-10 text-center">
            <span
              aria-hidden="true"
              className="flex size-11 items-center justify-center rounded-full bg-secondary text-ink-soft"
            >
              <NotebookPen className="size-[18px]" strokeWidth={1.8} />
            </span>
            <p className="mt-3 text-[14px] font-medium text-foreground">
              这个筛选下没有错题
            </p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
              换一个科目或状态看看，或者把筛选清空。
            </p>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={resetFilters}
                data-testid="reset-mistake-filters"
                className="mt-4 h-9 px-4 text-[12.5px]"
              >
                查看全部错题
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredMistakes.map((mistake) => {
              const visual = SUBJECT_VISUAL[mistake.subject];
              const subject = getSubjectDisplayName(mistake.subject, profile);
              const mastered = mistake.mastered;

              return (
                <article
                  key={mistake.id}
                  data-testid="mistake-card"
                  data-mastered={mastered}
                  data-subject={mistake.subject}
                  className={cn(
                    "paper-card rounded-card p-4 transition-colors sm:p-5",
                    mastered && "bg-study-wash/50",
                  )}
                >
                  <div className="flex items-start gap-1.5">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={mastered}
                      aria-label={
                        mastered
                          ? `重新加入待复习：${shorten(mistake.question)}`
                          : `标记为已掌握：${shorten(mistake.question)}`
                      }
                      onClick={() => {
                        void onToggleMastered(mistake.id);
                      }}
                      className="group/check -mt-2.5 -ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full outline-none transition-transform active:scale-90 focus-visible:ring-[3px] focus-visible:ring-ring/35"
                    >
                      <span
                        className={cn(
                          "flex size-6 items-center justify-center rounded-[9px] border transition-all duration-200",
                          mastered
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-[1.5px] border-ink-faint/45 bg-card group-hover/check:border-primary/65 group-hover/check:bg-study-wash",
                        )}
                      >
                        {mastered ? (
                          <Check
                            className="size-3.5 animate-check-pop stroke-[2.8]"
                            aria-hidden="true"
                          />
                        ) : null}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-1 text-[10px] leading-none font-medium",
                            visual.soft,
                            visual.text,
                          )}
                        >
                          {subject.shortLabel}
                        </span>
                        {mistake.chapterTitle ? (
                          <span className="inline-flex max-w-[170px] truncate rounded-full bg-secondary px-2 py-1 text-[10px] leading-none font-medium text-ink-soft">
                            {mistake.chapterTitle}
                          </span>
                        ) : null}
                        {mistake.source ? (
                          <span className="max-w-[150px] truncate text-[10.5px] leading-none text-ink-faint">
                            {mistake.source}
                          </span>
                        ) : null}
                        {mastered ? (
                          <span className="text-[10.5px] leading-none font-medium text-study">
                            已掌握
                          </span>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        aria-label={`编辑错题：${shorten(mistake.question)}`}
                        onClick={() => openEdit(mistake)}
                        className="mt-2 block w-full rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
                      >
                        <p
                          className={cn(
                            "text-[14px] leading-[1.7] font-medium whitespace-pre-line",
                            mastered ? "text-ink-soft" : "text-foreground",
                          )}
                        >
                          {mistake.question}
                        </p>
                      </button>

                      {mistake.wrongReason ? (
                        <div className="mt-3 rounded-2xl bg-[#fbf7f0] px-3.5 py-2.5">
                          <p className="text-[10px] leading-none font-medium text-[#786650]">
                            错因
                          </p>
                          <p className="mt-1.5 text-[12px] leading-relaxed whitespace-pre-line text-ink-soft">
                            {mistake.wrongReason}
                          </p>
                        </div>
                      ) : null}

                      {mistake.correctIdea ? (
                        <div className="mt-2 rounded-2xl bg-study-wash/85 px-3.5 py-2.5">
                          <p className="text-[10px] leading-none font-medium text-study">
                            正确思路
                          </p>
                          <p className="mt-1.5 text-[12px] leading-relaxed whitespace-pre-line text-ink-soft">
                            {mistake.correctIdea}
                          </p>
                        </div>
                      ) : null}
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`更多操作：${shorten(mistake.question)}`}
                          className="-mt-1.5 -mr-1 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary data-[state=open]:text-ink-soft"
                        >
                          <MoreHorizontal
                            className="size-[18px]"
                            aria-hidden="true"
                          />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        sideOffset={2}
                        className="w-[164px]"
                      >
                        <DropdownMenuItem onSelect={() => openEdit(mistake)}>
                          <Pencil aria-hidden="true" />
                          编辑错题
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setMistakeToDelete(mistake)}
                        >
                          <Trash2 aria-hidden="true" />
                          删除错题
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <MistakeFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        mistake={editingMistake}
        profile={profile}
        chapters={chapters}
        onSave={handleSave}
      />

      <AlertDialog
        open={mistakeToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setMistakeToDelete(null);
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
            <AlertDialogTitle>删除这道错题？</AlertDialogTitle>
            <AlertDialogDescription>
              {mistakeToDelete
                ? `「${shorten(mistakeToDelete.question, 34)}」会从错题本移除，删除后无法恢复。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留错题</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="confirm-delete-mistake-button"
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
