"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import {
  AlertCircle,
  ChevronDown,
  Info,
  LoaderCircle,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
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
import {
  JOB_STATUS_META,
  isAppliedJobStatus,
} from "@/lib/domain/career";
import { validateJobDraft } from "@/lib/domain/module-validation";
import {
  COMPANY_TYPES,
  JOB_STATUSES,
  type Job,
  type JobDraft,
  type JobStatus,
  type ResumeVersion,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

interface NativeSelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  testId: string;
  invalid?: boolean;
  children: ReactNode;
}

function NativeSelect({
  testId,
  invalid,
  className,
  children,
  ...props
}: NativeSelectProps) {
  return (
    <div className="relative">
      <select
        data-testid={testId}
        aria-invalid={invalid || undefined}
        className={cn(
          "h-12 w-full appearance-none rounded-2xl border border-input bg-card px-4 pr-10 text-[15px] text-foreground shadow-[inset_0_1px_2px_rgba(38,48,41,0.025)] outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20 aria-invalid:border-destructive",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-faint"
        aria-hidden="true"
      />
    </div>
  );
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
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

function createEmptyJobDraft(): JobDraft {
  return {
    companyName: "",
    companyType: "国有企业",
    jobTitle: "",
    location: "",
    salaryRange: "",
    jobLink: "",
    deadline: null,
    requirements: "",
    resumeVersionId: null,
    appliedDate: null,
    status: "screening",
    notes: "",
  };
}

interface JobFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  job: Job | null;
  todayKey: string;
  resumeVersions: ResumeVersion[];
  onSave: (draft: JobDraft) => Promise<boolean>;
  onDeleteRequest: (job: Job) => void;
}

export function JobFormSheet({
  open,
  onOpenChange,
  job,
  todayKey,
  resumeVersions,
  onSave,
  onDeleteRequest,
}: JobFormSheetProps) {
  const [draft, setDraft] = useState<JobDraft>(createEmptyJobDraft);
  const [errors, setErrors] = useState<
    ReturnType<typeof validateJobDraft>["errors"]
  >({});
  const [hints, setHints] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const companyNameRef = useRef<HTMLInputElement>(null);
  const jobTitleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (job) {
      setDraft({
        companyName: job.companyName,
        companyType: job.companyType,
        jobTitle: job.jobTitle,
        location: job.location,
        salaryRange: job.salaryRange,
        jobLink: job.jobLink,
        deadline: job.deadline,
        requirements: job.requirements,
        resumeVersionId: job.resumeVersionId,
        appliedDate: job.appliedDate,
        status: job.status,
        notes: job.notes,
      });
    } else {
      setDraft(createEmptyJobDraft());
    }
    setErrors({});
    setHints([]);
    setSubmitting(false);
  }, [open, job]);

  const updateField = <K extends keyof JobDraft>(
    key: K,
    value: JobDraft[K],
  ) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setHints([]);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateJobDraft(draft, todayKey);
    setErrors(result.errors);
    setHints(result.hints);

    if (!result.ok) {
      if (result.errors.companyName) {
        companyNameRef.current?.focus();
      } else if (result.errors.jobTitle) {
        jobTitleRef.current?.focus();
      }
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

  const isEditing = job !== null;
  const willAutoFillAppliedDate =
    isAppliedJobStatus(draft.status) && !draft.appliedDate;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[580px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{isEditing ? "编辑岗位" : "新增岗位"}</SheetTitle>
          <SheetDescription>
            把值得跟进的机会记下来。信息不用一次填满，之后随时可以补充。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 pt-4 pb-6">
            <section className="space-y-4">
              <p className="text-[11px] leading-none font-medium tracking-[0.08em] text-ink-faint">
                基本信息
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="job-company-name" className="mb-2">
                    企业名称
                  </Label>
                  <Input
                    ref={companyNameRef}
                    id="job-company-name"
                    data-testid="job-company-name-input"
                    value={draft.companyName}
                    onChange={(event) =>
                      updateField("companyName", event.target.value)
                    }
                    placeholder="例如：中国移动四川公司"
                    maxLength={50}
                    autoComplete="off"
                    autoFocus={!isEditing}
                    aria-invalid={Boolean(errors.companyName)}
                    aria-describedby={
                      errors.companyName ? "job-company-name-error" : undefined
                    }
                  />
                  {errors.companyName ? (
                    <FieldError id="job-company-name-error">
                      {errors.companyName}
                    </FieldError>
                  ) : null}
                </div>

                <div>
                  <Label htmlFor="job-title" className="mb-2">
                    岗位名称
                  </Label>
                  <Input
                    ref={jobTitleRef}
                    id="job-title"
                    data-testid="job-title-input"
                    value={draft.jobTitle}
                    onChange={(event) =>
                      updateField("jobTitle", event.target.value)
                    }
                    placeholder="例如：综合管理岗"
                    maxLength={50}
                    autoComplete="off"
                    aria-invalid={Boolean(errors.jobTitle)}
                    aria-describedby={
                      errors.jobTitle ? "job-title-error" : undefined
                    }
                  />
                  {errors.jobTitle ? (
                    <FieldError id="job-title-error">
                      {errors.jobTitle}
                    </FieldError>
                  ) : null}
                </div>
              </div>

              <div>
                <Label id="job-company-type-label" className="mb-2">
                  企业性质
                </Label>
                <div
                  role="radiogroup"
                  aria-labelledby="job-company-type-label"
                  className="grid grid-cols-2 gap-2 sm:grid-cols-3"
                >
                  {COMPANY_TYPES.map((type) => {
                    const selected = draft.companyType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`job-company-type-${type}`}
                        onClick={() => updateField("companyType", type)}
                        className={cn(
                          "flex h-10 items-center justify-center rounded-2xl border px-2 text-[12px] font-medium outline-none transition-all active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/35",
                          selected
                            ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary/20"
                            : "border-border bg-card text-ink-soft hover:bg-secondary/50",
                        )}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
                {errors.companyType ? (
                  <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                    {errors.companyType}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="job-location" className="mb-2">
                    工作地点
                  </Label>
                  <Input
                    id="job-location"
                    data-testid="job-location-input"
                    value={draft.location}
                    onChange={(event) =>
                      updateField("location", event.target.value)
                    }
                    placeholder="例如：成都 / 重庆"
                    maxLength={30}
                    autoComplete="off"
                    aria-invalid={Boolean(errors.location)}
                    aria-describedby={
                      errors.location ? "job-location-error" : undefined
                    }
                  />
                  {errors.location ? (
                    <FieldError id="job-location-error">
                      {errors.location}
                    </FieldError>
                  ) : null}
                </div>

                <div>
                  <Label htmlFor="job-salary" className="mb-2">
                    薪资范围（可选）
                  </Label>
                  <Input
                    id="job-salary"
                    data-testid="job-salary-input"
                    value={draft.salaryRange}
                    onChange={(event) =>
                      updateField("salaryRange", event.target.value)
                    }
                    placeholder="例如：5000–7000 元/月"
                    maxLength={30}
                    autoComplete="off"
                    aria-invalid={Boolean(errors.salaryRange)}
                  />
                  {errors.salaryRange ? (
                    <FieldError id="job-salary-error">
                      {errors.salaryRange}
                    </FieldError>
                  ) : null}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="job-link" className="mb-2">
                    招聘链接（可选）
                  </Label>
                  <Input
                    id="job-link"
                    data-testid="job-link-input"
                    type="url"
                    inputMode="url"
                    value={draft.jobLink}
                    onChange={(event) =>
                      updateField("jobLink", event.target.value)
                    }
                    placeholder="https://…"
                    maxLength={500}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={Boolean(errors.jobLink)}
                    aria-describedby={
                      errors.jobLink ? "job-link-error" : undefined
                    }
                  />
                  {errors.jobLink ? (
                    <FieldError id="job-link-error">{errors.jobLink}</FieldError>
                  ) : null}
                </div>

                <div>
                  <Label htmlFor="job-deadline" className="mb-2">
                    招聘截止时间（可选）
                  </Label>
                  <Input
                    id="job-deadline"
                    data-testid="job-deadline-input"
                    type="date"
                    value={draft.deadline ?? ""}
                    onChange={(event) =>
                      updateField("deadline", event.target.value || null)
                    }
                    aria-invalid={Boolean(errors.deadline)}
                    aria-describedby={
                      errors.deadline ? "job-deadline-error" : undefined
                    }
                    className="tabular"
                  />
                  {errors.deadline ? (
                    <FieldError id="job-deadline-error">
                      {errors.deadline}
                    </FieldError>
                  ) : null}
                </div>
              </div>
            </section>

            <section className="space-y-4 border-t border-line-soft pt-5">
              <p className="text-[11px] leading-none font-medium tracking-[0.08em] text-ink-faint">
                投递设置
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="job-status" className="mb-2">
                    投递状态
                  </Label>
                  <NativeSelect
                    id="job-status"
                    testId="job-status-select"
                    value={draft.status}
                    onChange={(event) =>
                      updateField("status", event.target.value as JobStatus)
                    }
                    invalid={Boolean(errors.status)}
                  >
                    {JOB_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {JOB_STATUS_META[status].label}
                      </option>
                    ))}
                  </NativeSelect>
                  {errors.status ? (
                    <FieldError id="job-status-error">{errors.status}</FieldError>
                  ) : null}
                </div>

                <div>
                  <Label htmlFor="job-resume" className="mb-2">
                    使用的简历版本
                  </Label>
                  <NativeSelect
                    id="job-resume"
                    testId="job-resume-select"
                    value={draft.resumeVersionId ?? ""}
                    onChange={(event) =>
                      updateField(
                        "resumeVersionId",
                        event.target.value || null,
                      )
                    }
                  >
                    <option value="">暂不选择</option>
                    {resumeVersions.map((version) => (
                      <option key={version.id} value={version.id}>
                        {version.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>

              <div className="sm:max-w-[230px]">
                <Label htmlFor="job-applied-date" className="mb-2">
                  投递日期（可选）
                </Label>
                <Input
                  id="job-applied-date"
                  data-testid="job-applied-date-input"
                  type="date"
                  value={draft.appliedDate ?? ""}
                  onChange={(event) =>
                    updateField("appliedDate", event.target.value || null)
                  }
                  aria-invalid={Boolean(errors.appliedDate)}
                  aria-describedby={
                    errors.appliedDate ? "job-applied-date-error" : undefined
                  }
                  className="tabular"
                />
                {errors.appliedDate ? (
                  <FieldError id="job-applied-date-error">
                    {errors.appliedDate}
                  </FieldError>
                ) : null}
              </div>

              <p className="-mt-1 text-[11.5px] leading-relaxed text-ink-faint">
                {willAutoFillAppliedDate
                  ? "还没有填投递日期，保存时会自动把今天记为投递日期，方便统计本周投递。"
                  : "投递日期用于按周统计投递数量；留空时，已投递及之后的阶段会自动记为今天。"}
              </p>
            </section>

            <section className="space-y-4 border-t border-line-soft pt-5">
              <p className="text-[11px] leading-none font-medium tracking-[0.08em] text-ink-faint">
                岗位要求与备注
              </p>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label htmlFor="job-requirements">岗位要求（可选）</Label>
                  <span className="text-[11px] text-ink-faint tabular">
                    {draft.requirements.length}/600
                  </span>
                </div>
                <Textarea
                  id="job-requirements"
                  data-testid="job-requirements-input"
                  value={draft.requirements}
                  onChange={(event) =>
                    updateField("requirements", event.target.value)
                  }
                  placeholder="专业、学历、证书、经验等硬性要求，或需要重点准备的内容。"
                  maxLength={600}
                  rows={3}
                  className="min-h-[88px]"
                  aria-invalid={Boolean(errors.requirements)}
                />
                {errors.requirements ? (
                  <FieldError id="job-requirements-error">
                    {errors.requirements}
                  </FieldError>
                ) : null}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <Label htmlFor="job-notes">备注（可选）</Label>
                  <span className="text-[11px] text-ink-faint tabular">
                    {draft.notes.length}/500
                  </span>
                </div>
                <Textarea
                  id="job-notes"
                  data-testid="job-notes-input"
                  value={draft.notes}
                  onChange={(event) =>
                    updateField("notes", event.target.value)
                  }
                  placeholder="内推人、简历重点、面试感受，或任何想记住的细节。"
                  maxLength={500}
                  rows={2}
                  aria-invalid={Boolean(errors.notes)}
                />
                {errors.notes ? (
                  <FieldError id="job-notes-error">{errors.notes}</FieldError>
                ) : null}
              </div>
            </section>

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

            {isEditing && job ? (
              <div className="border-t border-line-soft pt-4">
                <button
                  type="button"
                  data-testid="job-delete-request-button"
                  onClick={() => onDeleteRequest(job)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-destructive outline-none transition-colors hover:bg-destructive/8 focus-visible:ring-[3px] focus-visible:ring-destructive/20 active:scale-[0.98]"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  删除这个岗位
                </button>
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
              data-testid="job-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {isEditing ? "保存修改" : "添加岗位"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
