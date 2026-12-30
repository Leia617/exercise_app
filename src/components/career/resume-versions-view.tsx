"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ExternalLink,
  FileText,
  LoaderCircle,
  MoreHorizontal,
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
import { countJobsUsingResume } from "@/lib/domain/career";
import {
  isValidHttpUrl,
  validateResumeVersionDraft,
} from "@/lib/domain/module-validation";
import type {
  Job,
  ResumeVersion,
  ResumeVersionDraft,
} from "@/lib/domain/types";
import { cn } from "@/lib/utils";

interface ResumeVersionsViewProps {
  resumeVersions: ResumeVersion[];
  jobs: Job[];
  onSaveVersion: (
    draft: ResumeVersionDraft,
    versionId: string | null,
  ) => Promise<ResumeVersion | null>;
  onDeleteVersion: (versionId: string) => Promise<boolean>;
}

interface ResumeVersionFormSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  version: ResumeVersion | null;
  onSave: (draft: ResumeVersionDraft) => Promise<boolean>;
}

function ResumeVersionFormSheet({
  open,
  onOpenChange,
  version,
  onSave,
}: ResumeVersionFormSheetProps) {
  const [name, setName] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [suitableFor, setSuitableFor] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<
    ReturnType<typeof validateResumeVersionDraft>["errors"]
  >({});
  const [submitting, setSubmitting] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(version?.name ?? "");
    setFileUrl(version?.fileUrl ?? "");
    setSuitableFor(version?.suitableFor ?? "");
    setNotes(version?.notes ?? "");
    setErrors({});
    setSubmitting(false);
  }, [open, version]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const result = validateResumeVersionDraft({
      name,
      fileUrl,
      suitableFor,
      notes,
    });
    setErrors(result.errors);

    if (!result.ok) {
      if (result.errors.name) nameRef.current?.focus();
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

  const isEditing = version !== null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 sm:max-w-[540px]">
        <SheetHeader className="pr-14">
          <SheetTitle>{isEditing ? "编辑简历版本" : "新增简历版本"}</SheetTitle>
          <SheetDescription>
            不用在线编辑简历内容，只需要记下版本名称、文件链接和适用岗位。
          </SheetDescription>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pt-4 pb-6">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="resume-name">版本名称</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {name.length}/30
                </span>
              </div>
              <Input
                ref={nameRef}
                id="resume-name"
                data-testid="resume-name-input"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((previous) => ({ ...previous, name: undefined }));
                }}
                placeholder="例如：国企综合管理"
                maxLength={30}
                autoComplete="off"
                autoFocus
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "resume-name-error" : undefined}
              />
              {errors.name ? (
                <p
                  id="resume-name-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="resume-url" className="mb-2">
                文件链接（可选）
              </Label>
              <Input
                id="resume-url"
                data-testid="resume-url-input"
                type="url"
                inputMode="url"
                value={fileUrl}
                onChange={(event) => {
                  setFileUrl(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    fileUrl: undefined,
                  }));
                }}
                placeholder="https://… 网盘、文档或在线简历链接"
                maxLength={500}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.fileUrl)}
                aria-describedby={
                  errors.fileUrl ? "resume-url-error" : undefined
                }
              />
              {errors.fileUrl ? (
                <p
                  id="resume-url-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-relaxed text-destructive"
                >
                  <AlertCircle
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {errors.fileUrl}
                </p>
              ) : null}
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                只支持 http:// 或 https:// 开头的链接，之后可以在岗位卡片里直接打开。
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="resume-suitable">适用岗位（可选）</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {suitableFor.length}/100
                </span>
              </div>
              <Textarea
                id="resume-suitable"
                data-testid="resume-suitable-input"
                value={suitableFor}
                onChange={(event) => {
                  setSuitableFor(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    suitableFor: undefined,
                  }));
                }}
                placeholder="这份简历主要投哪些方向？"
                maxLength={100}
                rows={2}
                aria-invalid={Boolean(errors.suitableFor)}
              />
              {errors.suitableFor ? (
                <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                  {errors.suitableFor}
                </p>
              ) : null}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <Label htmlFor="resume-notes">备注（可选）</Label>
                <span className="text-[11px] text-ink-faint tabular">
                  {notes.length}/300
                </span>
              </div>
              <Textarea
                id="resume-notes"
                data-testid="resume-notes-input"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    notes: undefined,
                  }));
                }}
                placeholder="这份版本突出什么、投递时要注意什么？"
                maxLength={300}
                rows={3}
                className="min-h-[84px]"
                aria-invalid={Boolean(errors.notes)}
              />
              {errors.notes ? (
                <p role="alert" className="mt-1.5 text-[12px] text-destructive">
                  {errors.notes}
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
              data-testid="resume-submit-button"
              className="h-12 w-full sm:h-11 sm:min-w-[124px] sm:w-auto"
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {isEditing ? "保存修改" : "添加版本"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function ResumeVersionsView({
  resumeVersions,
  jobs,
  onSaveVersion,
  onDeleteVersion,
}: ResumeVersionsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingVersion, setEditingVersion] = useState<ResumeVersion | null>(
    null,
  );
  const [versionToDelete, setVersionToDelete] = useState<ResumeVersion | null>(
    null,
  );

  const sortedVersions = [...resumeVersions].sort(
    (a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt),
  );

  const openAdd = () => {
    setEditingVersion(null);
    setFormOpen(true);
  };

  const openEdit = (version: ResumeVersion) => {
    setEditingVersion(version);
    setFormOpen(true);
  };

  const handleSave = async (draft: ResumeVersionDraft): Promise<boolean> => {
    const saved = await onSaveVersion(draft, editingVersion?.id ?? null);
    return saved !== null;
  };

  const confirmDelete = () => {
    const version = versionToDelete;
    setVersionToDelete(null);
    if (version) {
      void onDeleteVersion(version.id);
    }
  };

  const deleteUsageCount = versionToDelete
    ? countJobsUsingResume(jobs, versionToDelete.id)
    : 0;

  return (
    <div className="space-y-6">
      <section aria-labelledby="resume-versions-heading">
        <SectionHeading
          id="resume-versions-heading"
          title="简历版本"
          meta={`${sortedVersions.length} 个版本`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="add-resume-version-button"
              onClick={openAdd}
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              新增版本
            </Button>
          }
        />

        <p className="mb-4 px-1 text-[12px] leading-relaxed text-muted-foreground">
          四个初始版本：国企综合管理、外贸国际商务、高校事业单位、互联网 AI 产品。可以随时改名、补充文件链接，也可以按自己的求职方向增删。
        </p>

        {sortedVersions.length === 0 ? (
          <div className="paper-card flex flex-col items-center rounded-card px-5 py-11 text-center">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full bg-career-soft text-career"
            >
              <FileText className="size-5" strokeWidth={1.8} />
            </span>
            <p className="mt-3.5 text-[15px] font-medium text-foreground">
              还没有简历版本
            </p>
            <p className="mt-1.5 max-w-[290px] text-[12.5px] leading-relaxed text-muted-foreground">
              为不同方向的岗位准备不同侧重的简历，投递时会更从容。
            </p>
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={openAdd}
              className="mt-4 h-9 px-4 text-[12.5px]"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              新增第一个版本
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {sortedVersions.map((version, index) => {
              const usageCount = countJobsUsingResume(jobs, version.id);
              const hasValidUrl = isValidHttpUrl(version.fileUrl);

              return (
                <article
                  key={version.id}
                  data-testid="resume-card"
                  data-resume-id={version.id}
                  className="paper-card flex flex-col rounded-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-[14px] bg-accent text-[12px] leading-none font-semibold text-primary tabular"
                      >
                        V{String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] leading-snug font-semibold tracking-[-0.01em] text-foreground">
                          {version.name}
                        </h3>
                        <p className="mt-1 text-[11px] leading-none text-ink-faint">
                          用于 {usageCount} 个岗位
                        </p>
                      </div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={`更多操作：${version.name}`}
                          className="-mt-1.5 -mr-1.5 flex size-10 shrink-0 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary data-[state=open]:text-ink-soft"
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
                        <DropdownMenuItem onSelect={() => openEdit(version)}>
                          <Pencil aria-hidden="true" />
                          编辑版本
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setVersionToDelete(version)}
                        >
                          <Trash2 aria-hidden="true" />
                          删除版本
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="mt-4 flex-1 space-y-3 pb-4">
                    {version.suitableFor ? (
                      <div>
                        <p className="text-[10.5px] leading-none font-medium text-ink-faint">
                          适用岗位
                        </p>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">
                          {version.suitableFor}
                        </p>
                      </div>
                    ) : (
                      <p className="text-[12px] leading-relaxed text-ink-faint">
                        还没有填写适用岗位
                      </p>
                    )}

                    {version.notes ? (
                      <div>
                        <p className="text-[10.5px] leading-none font-medium text-ink-faint">
                          备注
                        </p>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">
                          {version.notes}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-4">
                    {hasValidUrl ? (
                      <a
                        href={version.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full text-[12px] leading-none font-medium text-primary outline-none transition-colors hover:text-[#46624c] focus-visible:ring-[3px] focus-visible:ring-ring/35"
                      >
                        <ExternalLink
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        打开简历文件
                      </a>
                    ) : (
                      <span
                        className={cn(
                          "text-[11.5px] leading-none",
                          version.fileUrl ? "text-destructive" : "text-ink-faint",
                        )}
                      >
                        {version.fileUrl
                          ? "文件链接格式需要修改"
                          : "还没有文件链接"}
                      </span>
                    )}

                    <button
                      type="button"
                      aria-label={`编辑简历版本：${version.name}`}
                      onClick={() => openEdit(version)}
                      className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/70 focus-visible:ring-[3px] focus-visible:ring-ring/35"
                    >
                      <Pencil className="size-3" aria-hidden="true" />
                      编辑
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ResumeVersionFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        version={editingVersion}
        onSave={handleSave}
      />

      <AlertDialog
        open={versionToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setVersionToDelete(null);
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
            <AlertDialogTitle>删除这个简历版本？</AlertDialogTitle>
            <AlertDialogDescription>
              {versionToDelete ? (
                deleteUsageCount > 0 ? (
                  <>
                    「{versionToDelete.name}」正在被 {deleteUsageCount}{" "}
                    个岗位使用。删除后，这些岗位的简历版本会变为「暂不选择」，岗位本身不会被删除。
                  </>
                ) : (
                  `「${versionToDelete.name}」会从简历版本中移除，删除后无法恢复。`
                )
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留版本</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="confirm-delete-resume-button"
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
