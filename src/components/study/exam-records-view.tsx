"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  ClipboardCheck,
  FileText,
  Info,
  LoaderCircle,
  MoreHorizontal,
  PenLine,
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
import { formatShortDate } from "@/lib/date";
import {
  validateExamRecordForm,
  type ExamRecordFormValues,
} from "@/lib/domain/module-validation";
import { getSubjectDisplayName } from "@/lib/domain/study-plan";
import {
  SUBJECT_KEYS,
  type ExamRecord,
  type ExamRecordDraft,
  type ExamRecordKind,
  type UserProfile,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

import {
  EXAM_KIND_LABEL,
  EXAM_KIND_ORDER,
  SUBJECT_VISUAL,
} from "./presentation";

interface ExamRecordsViewProps {
  profile: UserProfile;
  todayKey: string;
  records: ExamRecord[];
  onSaveRecord: (
    draft: ExamRecordDraft,
    recordId: string | null,
  ) => Promise<ExamRecord | null>;
  onDeleteRecord: (recordId: string) => Promise<boolean>;
}

const KIND_ICON: Record<ExamRecordKind, typeof FileText> = {
  real: FileText,
  subjective: PenLine,
  mock: ClipboardCheck,
};

const KIND_VISUAL: Record<ExamRecordKind, { soft: string; text: string }> = {
  real: SUBJECT_VISUAL.subjectOne,
  subjective: SUBJECT_VISUAL.subjectTwo,
  mock: {
    soft: "bg-fitness-soft",
    text: "text-fitness",
  },
};

function getAccuracy(record: ExamRecord): number | null {
  if (record.kind === "subjective" || record.questionCount <= 0) return null;
  return Math.round((record.correctCount / record.questionCount) * 100);
}

function getOverview(records: ExamRecord[]): {
  questionTotal: number;
  accuracy: number | null;
} {
  const scorable = records.filter(
    (record) => record.kind !== "subjective" && record.questionCount > 0,
  );
  const questionTotal = records.reduce(
    (total, record) => total + record.questionCount,
    0,
  );
  if (scorable.length === 0) {
    return { questionTotal, accuracy: null };
  }
  const correctTotal = scorable.reduce(
    (total, record) => total + record.correctCount,
    0,
  );
  const scorableQuestions = scorable.reduce(
    (total, record) => total + record.questionCount,
    0,
  );
  return {
    questionTotal,
    accuracy: Math.round((correctTotal / scorableQuestions) * 100),
  };
}

function createDefaultFormValues(todayKey: string): ExamRecordFormValues {
  return {
    date: todayKey,
    subject: "subjectOne",
    kind: "real",
    title: "",
    questionCount: "",
    correctCount: "",
    score: "",
    durationMinutes: "",
    notes: "",
  };
}

function recordToFormValues(record: ExamRecord): ExamRecordFormValues {
  return {
    date: record.date,
    subject: record.subject,
    kind: record.kind,
    title: record.title,
    questionCount: String(record.questionCount),
    correctCount: record.kind === "subjective" ? "" : String(record.correctCount),
    score: record.score === null ? "" : String(record.score),
    durationMinutes:
      record.durationMinutes === null ? "" : String(record.durationMinutes),
    notes: record.notes,
  };
}

interface FieldErrorProps {
  id: string;
  children: ReactNode;
}

function FieldError({ id, children }: FieldErrorProps) {
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
    >
      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

interface ExamRecordFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: ExamRecord | null;
  todayKey: string;
  profile: UserProfile;
  onSave: (draft: ExamRecordDraft) => Promise<boolean>;
}

function ExamRecordFormSheet({
  open,
  onOpenChange,
  record,
  todayKey,
  profile,
  onSave,
}: ExamRecordFormSheetProps) {
  const [values, setValues] = useState<ExamRecordFormValues>(() =>
    createDefaultFormValues(todayKey),
  );
  const [errors, setErrors] = useState<
    ReturnType<typeof validateExamRecordForm>["errors"]
  >({});
  const [hints, setHints] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setValues(
      record ? recordToFormValues(record) : createDefaultFormValues(todayKey),
    );
    setErrors({});
    setHints([]);
    setSubmitting(false);
  }, [open, record, todayKey]);

  const updateField = <K extends keyof ExamRecordFormValues>(
    key: K,
    value: ExamRecordFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateExamRecordForm(values, todayKey);
    setErrors(result.errors);
    setHints(result.hints);

    if (!result.ok) {
      if (result.errors.title) titleRef.current?.focus();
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

  const isSubjective = values.kind === "subjective";
  const isEditing = record !== null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[560px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{isEditing ? "编辑练习记录" : "记录一次练习"}</SheetTitle>
          <SheetDescription>
            只记录真实完成的情况，不追求好看的数字。之后回看趋势会更可靠。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            {/* Kind */}
            <div>
              <Label id="exam-kind-label" className="mb-2">
                练习类型
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="exam-kind-label"
                className="grid grid-cols-3 gap-2"
              >
                {EXAM_KIND_ORDER.map((kind) => {
                  const selected = values.kind === kind;
                  const visual = KIND_VISUAL[kind];
                  const Icon = KIND_ICON[kind];

                  return (
                    <button
                      key={kind}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`exam-kind-${kind}`}
                      onClick={() => {
                        updateField("kind", kind);
                        setHints([]);
                        if (kind === "subjective") {
                          setErrors((previous) => ({
                            ...previous,
                            correctCount: undefined,
                          }));
                        }
                      }}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-2xl border px-2 text-[12px] font-medium outline-none transition-all active:scale-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                        selected
                          ? cn(
                              "border-transparent ring-[1.5px] ring-current/20",
                              visual.soft,
                              visual.text,
                            )
                          : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                      {EXAM_KIND_LABEL[kind]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subject */}
            <div>
              <Label id="exam-subject-label" className="mb-2">
                所属科目
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="exam-subject-label"
                className="grid grid-cols-2 gap-2.5"
              >
                {SUBJECT_KEYS.map((subject) => {
                  const display = getSubjectDisplayName(subject, profile);
                  const visual = SUBJECT_VISUAL[subject];
                  const selected = values.subject === subject;

                  return (
                    <button
                      key={subject}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`exam-subject-${subject}`}
                      onClick={() => updateField("subject", subject)}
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
            </div>

            {/* Date + title */}
            <div className="grid gap-4 sm:grid-cols-[150px_minmax(0,1fr)]">
              <div>
                <Label htmlFor="exam-date" className="mb-2">
                  练习日期
                </Label>
                <Input
                  id="exam-date"
                  data-testid="exam-date-input"
                  type="date"
                  max={todayKey}
                  value={values.date}
                  onChange={(event) => updateField("date", event.target.value)}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={errors.date ? "exam-date-error" : undefined}
                  className="tabular"
                />
                {errors.date ? (
                  <FieldError id="exam-date-error">{errors.date}</FieldError>
                ) : null}
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label htmlFor="exam-title">名称</Label>
                  <span className="text-[11px] text-ink-faint tabular">
                    {values.title.length}/60
                  </span>
                </div>
                <Input
                  ref={titleRef}
                  id="exam-title"
                  data-testid="exam-title-input"
                  value={values.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder="例如：2025 下半年真题（回忆版）"
                  maxLength={60}
                  autoComplete="off"
                  autoFocus={!isEditing}
                  aria-invalid={Boolean(errors.title)}
                  aria-describedby={errors.title ? "exam-title-error" : undefined}
                />
                {errors.title ? (
                  <FieldError id="exam-title-error">{errors.title}</FieldError>
                ) : null}
              </div>
            </div>

            {/* Numbers */}
            <div
              className={cn(
                "grid gap-3",
                isSubjective ? "grid-cols-1" : "grid-cols-2",
              )}
            >
              <div>
                <Label htmlFor="exam-question-count" className="mb-2">
                  {isSubjective ? "题目数量" : "总题数"}
                </Label>
                <Input
                  id="exam-question-count"
                  data-testid="exam-question-count-input"
                  inputMode="numeric"
                  value={values.questionCount}
                  onChange={(event) =>
                    updateField("questionCount", event.target.value)
                  }
                  placeholder={isSubjective ? "例如：2" : "例如：30"}
                  aria-invalid={Boolean(errors.questionCount)}
                  aria-describedby={
                    errors.questionCount ? "exam-question-error" : undefined
                  }
                  className="tabular"
                />
                {errors.questionCount ? (
                  <FieldError id="exam-question-error">
                    {errors.questionCount}
                  </FieldError>
                ) : null}
              </div>

              {!isSubjective ? (
                <div>
                  <Label htmlFor="exam-correct-count" className="mb-2">
                    正确题数
                  </Label>
                  <Input
                    id="exam-correct-count"
                    data-testid="exam-correct-count-input"
                    inputMode="numeric"
                    value={values.correctCount}
                    onChange={(event) =>
                      updateField("correctCount", event.target.value)
                    }
                    placeholder="例如：24"
                    aria-invalid={Boolean(errors.correctCount)}
                    aria-describedby={
                      errors.correctCount ? "exam-correct-error" : undefined
                    }
                    className="tabular"
                  />
                  {errors.correctCount ? (
                    <FieldError id="exam-correct-error">
                      {errors.correctCount}
                    </FieldError>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="exam-score" className="mb-2">
                  得分（可选）
                </Label>
                <Input
                  id="exam-score"
                  data-testid="exam-score-input"
                  inputMode="decimal"
                  value={values.score}
                  onChange={(event) => updateField("score", event.target.value)}
                  placeholder="0–150"
                  aria-invalid={Boolean(errors.score)}
                  aria-describedby={errors.score ? "exam-score-error" : undefined}
                  className="tabular"
                />
                {errors.score ? (
                  <FieldError id="exam-score-error">{errors.score}</FieldError>
                ) : null}
              </div>
              <div>
                <Label htmlFor="exam-duration" className="mb-2">
                  用时（分钟，可选）
                </Label>
                <Input
                  id="exam-duration"
                  data-testid="exam-duration-input"
                  inputMode="numeric"
                  value={values.durationMinutes}
                  onChange={(event) =>
                    updateField("durationMinutes", event.target.value)
                  }
                  placeholder="例如：90"
                  aria-invalid={Boolean(errors.durationMinutes)}
                  aria-describedby={
                    errors.durationMinutes ? "exam-duration-error" : undefined
                  }
                  className="tabular"
                />
                {errors.durationMinutes ? (
                  <FieldError id="exam-duration-error">
                    {errors.durationMinutes}
                  </FieldError>
                ) : null}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="exam-notes">备注（可选）</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {values.notes.length}/300
                </span>
              </div>
              <Textarea
                id="exam-notes"
                data-testid="exam-notes-input"
                value={values.notes}
                onChange={(event) => updateField("notes", event.target.value)}
                placeholder="这次练习里，最值得记住的是什么？"
                maxLength={300}
                rows={3}
                className="min-h-[84px]"
                aria-invalid={Boolean(errors.notes)}
              />
              {errors.notes ? (
                <FieldError id="exam-notes-error">{errors.notes}</FieldError>
              ) : null}
            </div>

            {hints.length > 0 ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-2xl border border-[#eee4d5] bg-[#fbf7f0] px-3.5 py-3 text-[12px] leading-relaxed text-[#7b6a56]"
              >
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <div className="space-y-1">
                  {hints.map((hint) => (
                    <p key={hint}>{hint}</p>
                  ))}
                </div>
              </div>
            ) : null}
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
              data-testid="exam-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {isEditing ? "保存修改" : "保存记录"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function ExamRecordsView({
  profile,
  todayKey,
  records,
  onSaveRecord,
  onDeleteRecord,
}: ExamRecordsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ExamRecord | null>(null);
  const [recordToDelete, setRecordToDelete] = useState<ExamRecord | null>(null);

  const overview = getOverview(records);

  const openAdd = () => {
    setEditingRecord(null);
    setFormOpen(true);
  };

  const openEdit = (record: ExamRecord) => {
    setEditingRecord(record);
    setFormOpen(true);
  };

  const handleSave = async (draft: ExamRecordDraft): Promise<boolean> => {
    const saved = await onSaveRecord(draft, editingRecord?.id ?? null);
    return saved !== null;
  };

  const confirmDelete = () => {
    const record = recordToDelete;
    setRecordToDelete(null);
    if (record) {
      void onDeleteRecord(record.id);
    }
  };

  return (
    <div className="space-y-7">
      <section aria-label="练习概览">
        <div className="paper-card grid grid-cols-3 divide-x divide-line-soft rounded-card px-2 py-4 sm:py-5">
          <div className="px-3 text-center sm:px-5 sm:text-left">
            <p className="text-[11px] leading-none font-medium text-ink-faint">
              练习记录
            </p>
            <p
              data-testid="exam-record-count"
              className="mt-2 text-[24px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular"
            >
              {records.length}
              <span className="ml-1 text-[11px] font-medium text-ink-faint">
                次
              </span>
            </p>
          </div>
          <div className="px-3 text-center sm:px-5 sm:text-left">
            <p className="text-[11px] leading-none font-medium text-ink-faint">
              累计题数
            </p>
            <p
              data-testid="exam-question-total"
              className="mt-2 text-[24px] leading-none font-semibold tracking-[-0.03em] text-foreground tabular"
            >
              {overview.questionTotal}
              <span className="ml-1 text-[11px] font-medium text-ink-faint">
                题
              </span>
            </p>
          </div>
          <div className="px-3 text-center sm:px-5 sm:text-left">
            <p className="text-[11px] leading-none font-medium text-ink-faint">
              平均正确率
            </p>
            <p
              data-testid="exam-average-accuracy"
              className="mt-2 text-[24px] leading-none font-semibold tracking-[-0.03em] text-primary tabular"
            >
              {overview.accuracy === null ? "—" : `${overview.accuracy}%`}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="exam-records-heading">
        <SectionHeading
          id="exam-records-heading"
          title="真题与模拟记录"
          meta={records.length > 0 ? `${records.length} 条记录` : "还没有记录"}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="add-exam-record-button"
              onClick={openAdd}
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              记录一次练习
            </Button>
          }
        />

        {records.length === 0 ? (
          <div className="paper-card flex flex-col items-center rounded-card px-5 py-11 text-center">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full bg-study-soft text-study"
            >
              <ClipboardCheck className="size-5" strokeWidth={1.8} />
            </span>
            <p className="mt-3.5 text-[15px] font-medium text-foreground">
              还没有练习记录
            </p>
            <p className="mt-1.5 max-w-[290px] text-[12.5px] leading-relaxed text-muted-foreground">
              做完一套真题、主观题或模拟卷后，把结果记在这里。真实的数据，哪怕不理想，也比空白更有用。
            </p>
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={openAdd}
              data-testid="empty-add-exam-record-button"
              className="mt-4 h-9 px-4 text-[12.5px]"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              记录第一次练习
            </Button>
          </div>
        ) : (
          <div className="grid gap-3.5 lg:grid-cols-2">
            {records.map((record) => {
              const visual = KIND_VISUAL[record.kind];
              const subjectVisual = SUBJECT_VISUAL[record.subject];
              const Icon = KIND_ICON[record.kind];
              const subject = getSubjectDisplayName(record.subject, profile);
              const accuracy = getAccuracy(record);

              return (
                <article
                  key={record.id}
                  data-testid="exam-record-card"
                  data-kind={record.kind}
                  className="paper-card rounded-card p-4 sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-[14px]",
                        visual.soft,
                        visual.text,
                      )}
                    >
                      <Icon className="size-[18px]" strokeWidth={1.85} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-1 text-[10px] leading-none font-medium",
                            visual.soft,
                            visual.text,
                          )}
                        >
                          {EXAM_KIND_LABEL[record.kind]}
                        </span>
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-1 text-[10px] leading-none font-medium",
                            subjectVisual.soft,
                            subjectVisual.text,
                          )}
                        >
                          {subject.shortLabel}
                        </span>
                        <span className="text-[11px] leading-none text-ink-faint tabular">
                          {formatShortDate(record.date)}
                        </span>
                      </div>

                      <button
                        type="button"
                        aria-label={`编辑练习记录：${record.title}`}
                        onClick={() => openEdit(record)}
                        className="mt-2 block w-full rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
                      >
                        <h3 className="text-[15px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
                          {record.title}
                        </h3>
                      </button>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {accuracy !== null ? (
                          <span className="inline-flex items-baseline gap-1 rounded-full bg-study-wash px-2.5 py-1 text-[11px] leading-none font-medium text-study">
                            正确率
                            <span className="text-[13px] font-semibold tabular">
                              {accuracy}%
                            </span>
                          </span>
                        ) : null}

                        {record.score !== null ? (
                          <span className="inline-flex items-baseline gap-1 rounded-full bg-[#f8f6f1] px-2.5 py-1 text-[11px] leading-none font-medium text-ink-soft">
                            得分
                            <span className="text-[13px] font-semibold text-foreground tabular">
                              {record.score}
                            </span>
                          </span>
                        ) : null}

                        <span className="text-[11.5px] leading-none text-ink-soft tabular">
                          {record.kind === "subjective"
                            ? `完成 ${record.questionCount} 题`
                            : `正确 ${record.correctCount} / ${record.questionCount} 题`}
                        </span>

                        {record.durationMinutes !== null ? (
                          <span className="text-[11.5px] leading-none text-ink-faint tabular">
                            用时 {record.durationMinutes} 分钟
                          </span>
                        ) : null}
                      </div>

                      {record.notes ? (
                        <p className="mt-2.5 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
                          {record.notes}
                        </p>
                      ) : null}
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`更多操作：${record.title}`}
                          className="-mt-1.5 -mr-1.5 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary data-[state=open]:text-ink-soft"
                        >
                          <MoreHorizontal className="size-[18px]" aria-hidden="true" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" sideOffset={2} className="w-[164px]">
                        <DropdownMenuItem onSelect={() => openEdit(record)}>
                          <Pencil aria-hidden="true" />
                          编辑记录
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setRecordToDelete(record)}
                        >
                          <Trash2 aria-hidden="true" />
                          删除记录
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

      <ExamRecordFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        record={editingRecord}
        todayKey={todayKey}
        profile={profile}
        onSave={handleSave}
      />

      <AlertDialog
        open={recordToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setRecordToDelete(null);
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
            <AlertDialogTitle>删除这条练习记录？</AlertDialogTitle>
            <AlertDialogDescription>
              {recordToDelete
                ? `「${recordToDelete.title}」会从练习记录和统计中移除，删除后无法恢复。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留记录</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="confirm-delete-exam-button"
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
