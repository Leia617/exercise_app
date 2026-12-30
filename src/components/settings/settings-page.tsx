"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Leaf,
  Share,
  ShieldCheck,
  Smartphone,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { ModuleErrorState, ModuleLoadingState } from "@/components/module-states";
import { PageTopBar } from "@/components/page-topbar";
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
import { usePwaInstall } from "@/hooks/use-pwa-install";
import {
  InvalidImportDataError,
  getProgressRepository,
  validateImportedData,
} from "@/lib/data";
import { formatLongDate, formatShortDate, getDateKey } from "@/lib/date";
import type { AppData, UserProfile } from "@/lib/domain/types";

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function SummaryTile({
  label,
  value,
  unit,
}: {
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <div className="rounded-2xl bg-[#f8f6f1] px-3.5 py-3">
      <p className="text-[10.5px] leading-none font-medium text-ink-faint">
        {label}
      </p>
      <p className="mt-2 text-[19px] leading-none font-semibold tracking-[-0.02em] text-foreground tabular">
        {value}
        <span className="ml-1 text-[10.5px] font-medium text-ink-faint">
          {unit}
        </span>
      </p>
    </div>
  );
}

export function SettingsPage() {
  const pwa = usePwaInstall();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [summary, setSummary] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);
  const [importing, setImporting] = useState(false);
  const [lastImportAt, setLastImportAt] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProgressRepository().exportData();
      setProfile(data.profile);
      setSummary(data);
    } catch (loadError) {
      console.error("Failed to load settings data", loadError);
      setError(
        loadError instanceof Error && loadError.message
          ? loadError.message
          : "本地数据暂时没有打开，请稍后再试。",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const data = await getProgressRepository().exportData();
      setSummary(data);
      setProfile(data.profile);
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `my-progress-backup-${getDateKey()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success("备份文件已导出。", {
        description: `包含 ${data.days.length} 天记录、${data.weights.length} 条体重、${data.mealEntries.length} 条饮食记录、${data.jobs.length} 个岗位等。`,
        duration: 2800,
      });
    } catch (exportError) {
      console.error("Failed to export data", exportError);
      toast.error("导出没有成功，请再试一次。");
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("备份文件太大了。", {
        description: "请选择由 My Progress 导出的 .json 备份文件（最大 5 MB）。",
      });
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      toast.error("这个文件不是有效的 JSON。", {
        description: "请选择由 My Progress 导出的 .json 备份文件。当前数据没有被改动。",
      });
      return;
    }

    try {
      const validated = validateImportedData(parsed);
      setPendingImport(validated);
    } catch (validationError) {
      console.error("Invalid import file", validationError);
      toast.error(
        validationError instanceof InvalidImportDataError
          ? validationError.message
          : "导入文件的内容格式不正确。",
        { description: "当前数据没有被改动。" },
      );
    }
  };

  const confirmImport = async () => {
    const data = pendingImport;
    if (!data || importing) return;

    setImporting(true);
    try {
      await getProgressRepository().importData(data);
      const fresh = await getProgressRepository().exportData();
      setSummary(fresh);
      setProfile(fresh.profile);
      setPendingImport(null);
      setLastImportAt(new Date().toISOString());
      toast.success("备份已恢复。", {
        description: `已导入 ${fresh.days.length} 天记录、${fresh.weights.length} 条体重、${fresh.mealEntries.length} 条饮食记录、${fresh.jobs.length} 个岗位等。`,
        duration: 3200,
      });
    } catch (importError) {
      console.error("Failed to import data", importError);
      setPendingImport(null);
      toast.error("导入没有成功，当前数据没有被改动。");
    } finally {
      setImporting(false);
    }
  };

  const handleInstall = async () => {
    const outcome = await pwa.install();
    if (outcome === "accepted") {
      toast.success("正在安装 My Progress。", { duration: 2400 });
    }
  };

  if (loading && !summary) {
    return <ModuleLoadingState label="正在准备设置与数据页" />;
  }

  if (error || !profile || !summary) {
    return (
      <ModuleErrorState
        message={error ?? "还没有读取到本地数据。"}
        onRetry={() => {
          void load();
        }}
      />
    );
  }

  const taskCount = summary.days.reduce(
    (total, day) => total + day.tasks.length,
    0,
  );

  const pendingDays = pendingImport?.days.length ?? 0;
  const pendingWeights = pendingImport?.weights.length ?? 0;
  const pendingJobs = pendingImport?.jobs.length ?? 0;
  const pendingMeals = pendingImport?.mealEntries.length ?? 0;

  return (
    <>
      <main className="mx-auto w-full max-w-[880px] px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10">
        <div className="animate-soft-in">
          <PageTopBar />

          <header className="mt-7 sm:mt-9">
            <p className="text-[12px] leading-none font-medium tracking-[0.08em] text-ink-soft">
              设置 · 本地数据优先
            </p>
            <h1 className="mt-2.5 text-[29px] leading-tight font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
              我的
            </h1>
            <p className="mt-2.5 max-w-[640px] text-[13px] leading-[1.8] text-muted-foreground sm:text-[13.5px]">
              管理数据备份与恢复、把 My Progress 安装到手机桌面，并查看当前使用的基础资料。所有内容都只保存在这台设备上。
            </p>
          </header>

          <div className="mt-7 space-y-5 sm:space-y-6">
            {/* Backup & restore */}
            <section
              aria-labelledby="backup-heading"
              className="paper-card rounded-card p-5 sm:p-6"
            >
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-[16px] bg-accent text-primary"
                >
                  <Database className="size-[19px]" strokeWidth={1.85} />
                </span>
                <div className="min-w-0">
                  <h2
                    id="backup-heading"
                    className="text-[17px] leading-tight font-semibold tracking-[-0.015em] text-foreground"
                  >
                    JSON 备份与恢复
                  </h2>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                    导出一个 JSON 文件保存全部记录；换设备或清理浏览器前先备份。导入会完整恢复备份里的任务、学习、求职、训练、饮食和体重数据。
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <SummaryTile label="天记录" value={summary.days.length} unit="天" />
                <SummaryTile label="任务记录" value={taskCount} unit="项" />
                <SummaryTile
                  label="体重记录"
                  value={summary.weights.length}
                  unit="条"
                />
                <SummaryTile
                  label="训练记录"
                  value={summary.workoutLogs.length}
                  unit="次"
                />
                <SummaryTile
                  label="饮食记录"
                  value={summary.mealEntries.length}
                  unit="条"
                />
                <SummaryTile label="岗位" value={summary.jobs.length} unit="个" />
                <SummaryTile
                  label="错题"
                  value={summary.mistakes.length}
                  unit="道"
                />
                <SummaryTile
                  label="练习记录"
                  value={summary.examRecords.length}
                  unit="条"
                />
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <Button
                  type="button"
                  data-testid="export-data-button"
                  disabled={exporting}
                  onClick={() => void handleExport()}
                  className="h-11 w-full gap-2 sm:w-auto"
                >
                  <Download className="size-4" aria-hidden="true" />
                  {exporting ? "正在导出…" : "导出 JSON 备份"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  data-testid="import-data-button"
                  disabled={importing}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-11 w-full gap-2 sm:w-auto"
                >
                  <Upload className="size-4" aria-hidden="true" />
                  导入并恢复
                </Button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                data-testid="import-file-input"
                aria-label="选择要导入的 JSON 备份文件"
                className="sr-only"
                onChange={(event) => {
                  void handleFileChange(event);
                }}
              />

              {lastImportAt ? (
                <p
                  data-testid="import-success-note"
                  className="mt-3.5 flex items-center gap-2 rounded-2xl bg-study-wash px-3.5 py-2.5 text-[12px] leading-relaxed text-study"
                >
                  <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                  最近一次恢复：{formatDateTime(lastImportAt)}
                </p>
              ) : null}

              <div className="mt-4 flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-3 text-[11.5px] leading-relaxed text-ink-soft">
                <ShieldCheck
                  className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
                  aria-hidden="true"
                />
                <span>
                  备份文件只保存在你选择的位置，不会上传到任何服务器。导入前会先校验文件并请你确认，确认后当前本地数据会被完全替换。
                </span>
              </div>
            </section>

            {/* PWA install */}
            <section
              aria-labelledby="pwa-heading"
              className="paper-card rounded-card p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-[16px] bg-study-soft text-study"
                  >
                    <Smartphone className="size-[19px]" strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="pwa-heading"
                      className="text-[17px] leading-tight font-semibold tracking-[-0.015em] text-foreground"
                    >
                      安装到手机桌面
                    </h2>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                      My Progress 支持安装为独立应用：从桌面图标打开，没有浏览器地址栏，用起来更像原生 App。
                    </p>
                  </div>
                </div>
                <span
                  data-testid="pwa-status"
                  className="inline-flex shrink-0 items-center rounded-full bg-study-soft px-2.5 py-1 text-[10.5px] leading-none font-medium text-study"
                >
                  {pwa.isStandalone ? "已安装" : "PWA"}
                </span>
              </div>

              <div className="mt-4">
                {pwa.isStandalone ? (
                  <p className="flex items-center gap-2 rounded-2xl bg-study-wash px-3.5 py-3 text-[12px] leading-relaxed text-study">
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                    已作为独立应用运行。你仍然可以从这里导出或导入本地数据。
                  </p>
                ) : pwa.canInstall ? (
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <Button
                      type="button"
                      data-testid="pwa-install-button"
                      onClick={() => void handleInstall()}
                      className="h-11 w-full gap-2 sm:w-auto"
                    >
                      <Download className="size-4" aria-hidden="true" />
                      安装 My Progress
                    </Button>
                    <p className="text-[11.5px] leading-relaxed text-ink-faint">
                      点击后按浏览器提示确认即可，之后可以直接从桌面打开。
                    </p>
                  </div>
                ) : pwa.isIos ? (
                  <div className="rounded-2xl bg-[#f8f6f1] px-4 py-3.5 text-[12px] leading-relaxed text-ink-soft">
                    <p className="flex items-start gap-2">
                      <Share className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                      在 Safari 中点击底部「分享」按钮，然后选择「添加到主屏幕」。
                    </p>
                    <p className="mt-2 pl-[22px] text-[11.5px] text-ink-faint">
                      需要 iOS Safari；微信等内置浏览器里请先选择「在 Safari 中打开」。
                    </p>
                  </div>
                ) : (
                  <div className="flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-3 text-[12px] leading-relaxed text-ink-soft">
                    <Share
                      className="mt-0.5 size-3.5 shrink-0 text-ink-faint"
                      aria-hidden="true"
                    />
                    <span>
                      在浏览器菜单或地址栏右侧选择「安装应用 / 添加到主屏幕」。安装入口在 HTTPS 环境下可用（部署到 Vercel 后自动满足）；安装后在桌面找到 My Progress 图标即可。
                    </span>
                  </div>
                )}
              </div>

              {!pwa.isStandalone ? (
                <p className="mt-3.5 flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-faint">
                  <FileJson className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  安装后仍与当前浏览器共用同一个本地数据源；如果换了浏览器或设备，请用 JSON 备份迁移数据。
                </p>
              ) : null}
            </section>

            {/* Profile summary */}
            <section
              aria-labelledby="profile-summary-heading"
              className="paper-card rounded-card p-5 sm:p-6"
            >
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-[16px] bg-accent text-primary"
                >
                  <Leaf className="size-[19px]" strokeWidth={1.85} />
                </span>
                <div className="min-w-0">
                  <h2
                    id="profile-summary-heading"
                    className="text-[17px] leading-tight font-semibold tracking-[-0.015em] text-foreground"
                  >
                    当前基础资料
                  </h2>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                    这些初始资料用于首页、教资、健身与营养的默认安排；导入备份时也会一并更新。
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl bg-[#f8f6f1] p-4 sm:grid-cols-3">
                <div>
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    身高 / 起始体重
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground tabular">
                    {profile.heightCm} cm · {profile.startingWeightKg.toFixed(1)} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    增肌目标
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground tabular">
                    {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    健身基础
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground">
                    {profile.trainingExperience} ·{" "}
                    {profile.gymEquipment.join("、")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    教资学段
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground">
                    {profile.examStage}
                    {profile.examDate
                      ? ` · 考试 ${formatShortDate(profile.examDate)}`
                      : " · 考试日期待设置"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    报考科目
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground">
                    科目一 · {profile.examSubjects.subjectOne}；科目二 ·{" "}
                    {profile.examSubjects.subjectTwo}
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    日常作息
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground tabular">
                    {profile.chronotype.sleepStart}–{profile.chronotype.sleepEnd}{" "}
                    入睡 · {profile.chronotype.wakeStart}–
                    {profile.chronotype.wakeEnd} 起床
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[10.5px] leading-none font-medium text-ink-faint">
                    计划起始日
                  </dt>
                  <dd className="mt-2 text-[13px] leading-snug font-medium text-foreground">
                    {formatLongDate(profile.programStartDate)}
                  </dd>
                </div>
              </dl>

              <p className="mt-3.5 flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-faint">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                基础资料与每日时间偏好的编辑界面将在后续版本开放；当前如需恢复已有资料，可以通过 JSON 导入更新。
              </p>
            </section>
          </div>
        </div>
      </main>

      <AlertDialog
        open={pendingImport !== null}
        onOpenChange={(open) => {
          if (!open && !importing) setPendingImport(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <span
              aria-hidden="true"
              className="mb-1 flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive"
            >
              <Upload className="size-[18px]" strokeWidth={1.85} />
            </span>
            <AlertDialogTitle>导入并覆盖当前数据？</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingImport ? (
                <>
                  这个备份包含 {pendingDays} 天记录、{pendingWeights} 条体重、
                  {pendingMeals} 条饮食记录、{pendingJobs} 个岗位以及学习与训练数据。
                  确认后，这台设备上的全部本地数据会被替换，且无法撤销。建议先导出当前备份。
                </>
              ) : (
                ""
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={importing}>取消</AlertDialogCancel>
            <AlertDialogAction
              disabled={importing}
              data-testid="confirm-import-button"
              onClick={() => {
                void confirmImport();
              }}
              className="bg-destructive text-destructive-foreground shadow-none hover:bg-[#9d594d]"
            >
              {importing ? "正在恢复…" : "确认导入"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
