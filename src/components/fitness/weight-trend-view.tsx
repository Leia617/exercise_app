"use client";

import { useState } from "react";
import {
  Info,
  Pencil,
  Plus,
  Scale,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
import { formatHeaderDate, formatShortDate } from "@/lib/date";
import { getWeeklyWeightSeries } from "@/lib/domain/nutrition";
import type { UserProfile, WeightLog } from "@/lib/domain/types";

import { FitnessWeightSheet } from "./fitness-weight-sheet";

interface WeightTrendViewProps {
  todayKey: string;
  profile: UserProfile;
  weights: WeightLog[];
  onSaveWeight: (dateKey: string, weightKg: number) => Promise<boolean>;
  onDeleteWeight: (dateKey: string) => Promise<boolean>;
}

function formatDelta(delta: number): string {
  if (Math.abs(delta) < 0.05) return "与起始持平";
  const sign = delta > 0 ? "+" : "";
  return `较起始 ${sign}${delta.toFixed(1)} kg`;
}

export function WeightTrendView({
  todayKey,
  profile,
  weights,
  onSaveWeight,
  onDeleteWeight,
}: WeightTrendViewProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDate, setSheetDate] = useState(todayKey);
  const [weightToDelete, setWeightToDelete] = useState<WeightLog | null>(null);

  const sortedAsc = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sortedAsc.length > 0 ? sortedAsc[sortedAsc.length - 1] : null;
  const weeklySeries = getWeeklyWeightSeries(sortedAsc);

  const yValues = [
    ...weeklySeries.map((point) => point.averageKg),
    profile.targetWeightMinKg,
    profile.targetWeightMaxKg,
  ];
  const yMin = Math.floor(Math.min(...yValues) - 1);
  const yMax = Math.ceil(Math.max(...yValues) + 1);
  const ySpan = Math.max(1, yMax - yMin);
  const yStep = ySpan <= 9 ? 1 : Math.ceil(ySpan / 5);
  const yTicks: number[] = [];
  for (let value = yMin; value <= yMax; value += yStep) {
    yTicks.push(value);
  }
  if (yTicks[yTicks.length - 1] !== yMax) {
    yTicks.push(yMax);
  }

  const openAdd = () => {
    setSheetDate(todayKey);
    setSheetOpen(true);
  };

  const openEdit = (log: WeightLog) => {
    setSheetDate(log.date);
    setSheetOpen(true);
  };

  const confirmDelete = () => {
    const log = weightToDelete;
    setWeightToDelete(null);
    if (log) {
      void onDeleteWeight(log.date);
    }
  };

  const recordsDesc = [...sortedAsc].reverse();

  return (
    <div className="space-y-7">
      <section aria-labelledby="weight-trend-heading">
        <SectionHeading
          id="weight-trend-heading"
          title="每周体重趋势"
          meta={
            weeklySeries.length > 0
              ? `${weeklySeries.length} 周 · ${weights.length} 条记录`
              : "还没有体重记录"
          }
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="add-weight-button"
              onClick={openAdd}
              className="h-9 gap-1 rounded-full border-border bg-card px-3.5 text-[12.5px] text-ink-soft shadow-none hover:bg-secondary/60"
            >
              <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
              记录体重
            </Button>
          }
        />

        <div className="paper-card rounded-card p-4 sm:p-6">
          {!latest ? (
            <div className="flex flex-col items-center px-4 py-9 text-center">
              <span
                aria-hidden="true"
                className="flex size-12 items-center justify-center rounded-full bg-accent text-primary"
              >
                <TrendingUp className="size-5" strokeWidth={1.8} />
              </span>
              <p className="mt-3.5 text-[15px] font-medium text-foreground">
                还没有体重记录
              </p>
              <p className="mt-1.5 max-w-[310px] text-[12.5px] leading-relaxed text-muted-foreground">
                每周记录几次体重，这里会按周计算平均值并画出趋势。只有真实记录，不会生成虚构数据点。
              </p>
              <Button
                type="button"
                variant="soft"
                size="sm"
                onClick={openAdd}
                data-testid="empty-add-weight-button"
                className="mt-4 h-9 px-4 text-[12.5px]"
              >
                <Plus className="size-3.5" strokeWidth={2.1} aria-hidden="true" />
                记录第一次体重
              </Button>
              <p className="mt-4 text-[11.5px] leading-relaxed text-ink-faint">
                起始体重 {profile.startingWeightKg.toFixed(1)} kg · 目标{" "}
                {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg
              </p>
            </div>
          ) : (
            <>
              <div className="px-1">
                <p className="text-[11px] leading-none font-medium text-ink-faint">
                  最新体重
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <p className="flex items-baseline gap-1.5">
                    <span
                      data-testid="weight-latest-value"
                      className="text-[32px] leading-none font-semibold tracking-[-0.035em] text-foreground tabular"
                    >
                      {latest.weightKg.toFixed(1)}
                    </span>
                    <span className="text-[13px] font-medium text-ink-soft">
                      kg
                    </span>
                  </p>
                  <span
                    data-testid="weight-trend-delta"
                    className="inline-flex items-center rounded-full bg-study-wash px-2.5 py-1.5 text-[10.5px] leading-none font-medium text-study tabular"
                  >
                    {formatDelta(
                      Math.round(
                        (latest.weightKg - profile.startingWeightKg) * 10,
                      ) / 10,
                    )}
                  </span>
                </div>
                <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted-foreground">
                  {formatShortDate(latest.date)} 记录 · 起始{" "}
                  {profile.startingWeightKg.toFixed(1)} kg · 目标{" "}
                  {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg ·
                  按周平均看趋势就好
                </p>
              </div>

              <div
                className="mt-5 h-[240px] w-full"
                role="img"
                aria-label={`每周平均体重折线图，共 ${weeklySeries.length} 周数据，目标 ${profile.targetWeightMinKg} 到 ${profile.targetWeightMaxKg} 公斤`}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={weeklySeries}
                    margin={{ top: 10, right: 14, left: -14, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#E7E2D8"
                    />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#6F776F", fontSize: 11 }}
                      tickMargin={10}
                      minTickGap={16}
                    />
                    <YAxis
                      domain={[yMin, yMax]}
                      ticks={yTicks}
                      interval={0}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#6F776F", fontSize: 11 }}
                      width={46}
                      tickFormatter={(value) => `${value}`}
                    />
                    <Tooltip
                      cursor={{ stroke: "#CFC8BA", strokeDasharray: "4 4" }}
                      formatter={(value) => [
                        `${Number(value).toFixed(1)} kg`,
                        "周平均体重",
                      ]}
                      labelFormatter={(label, payload) => {
                        const point = payload?.[0]?.payload as
                          | { rangeLabel?: string; entriesCount?: number }
                          | undefined;
                        if (point?.rangeLabel) {
                          return `${point.rangeLabel}（${point.entriesCount} 次记录）`;
                        }
                        return String(label);
                      }}
                      contentStyle={{
                        borderRadius: 16,
                        border: "1px solid var(--border)",
                        background: "var(--card)",
                        boxShadow: "var(--float-shadow)",
                        fontSize: 12,
                      }}
                      labelStyle={{
                        color: "var(--ink-soft)",
                        marginBottom: 4,
                      }}
                      itemStyle={{ color: "var(--foreground)", padding: 0 }}
                    />
                    <ReferenceLine
                      y={profile.targetWeightMinKg}
                      stroke="#8AA48D"
                      strokeDasharray="4 4"
                      strokeWidth={1.4}
                    />
                    <ReferenceLine
                      y={profile.targetWeightMaxKg}
                      stroke="#8AA48D"
                      strokeDasharray="4 4"
                      strokeWidth={1.4}
                    />
                    <Line
                      type="monotone"
                      dataKey="averageKg"
                      name="周平均体重"
                      stroke="#5F7B64"
                      strokeWidth={2.5}
                      dot={{
                        r: 3.5,
                        fill: "#FFFDF9",
                        stroke: "#5F7B64",
                        strokeWidth: 2,
                      }}
                      activeDot={{
                        r: 5,
                        fill: "#5F7B64",
                        stroke: "#FFFDF9",
                        strokeWidth: 2,
                      }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-[11px] leading-none text-ink-faint">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-[2px] w-4 rounded-full bg-study" />
                  周平均体重
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="w-4 border-t border-dashed border-[#8AA48D]"
                  />
                  目标区间 {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg
                </span>
                <span className="w-full text-[10.5px] leading-relaxed text-ink-faint sm:ml-auto sm:w-auto">
                  只展示有记录的周
                </span>
              </div>

              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-[#f8f6f1] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-soft">
                <Info className="mt-0.5 size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
                每周平均由真实体重记录计算。体重会自然波动，几周的趋势比单日数字更有意义，也不做夸张预测。
              </p>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="weight-records-heading">
        <SectionHeading
          id="weight-records-heading"
          title="体重记录"
          meta={
            recordsDesc.length > 0
              ? `${recordsDesc.length} 条 · 长期保存在本机`
              : "还没有记录"
          }
        />

        <div className="paper-card rounded-card p-2 sm:p-2.5">
          {recordsDesc.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-8 text-center">
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-full bg-secondary text-ink-soft"
              >
                <Scale className="size-[18px]" strokeWidth={1.8} />
              </span>
              <p className="mt-3 text-[13.5px] font-medium text-foreground">
                记录会按日期保存在这里
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
                同一天重复记录会更新原来的数字，不会产生重复条目。
              </p>
            </div>
          ) : (
            <ul aria-label="体重记录列表" className="flex flex-col gap-0.5">
              {recordsDesc.map((log) => {
                const delta =
                  Math.round((log.weightKg - profile.startingWeightKg) * 10) / 10;
                return (
                  <li
                    key={log.date}
                    data-testid="weight-record-row"
                    data-date={log.date}
                    className="flex items-center justify-between gap-2 rounded-[18px] px-2.5 py-3 transition-colors hover:bg-[#faf8f3]"
                  >
                    <button
                      type="button"
                      aria-label={`编辑体重记录：${log.date}`}
                      onClick={() => openEdit(log)}
                      className="min-w-0 flex-1 rounded-xl px-1 py-0.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30"
                    >
                      <p className="text-[13px] leading-snug font-medium text-foreground">
                        {formatHeaderDate(log.date)}
                        {log.date === todayKey ? (
                          <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] leading-none font-medium text-accent-foreground">
                            今天
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-[11px] leading-none text-ink-faint tabular">
                        {formatDelta(delta)}
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <p className="mr-1 text-[16px] leading-none font-semibold tracking-[-0.02em] text-foreground tabular">
                        {log.weightKg.toFixed(1)}
                        <span className="ml-0.5 text-[10.5px] font-medium text-ink-faint">
                          kg
                        </span>
                      </p>
                      <button
                        type="button"
                        aria-label={`修改体重记录：${log.date}`}
                        onClick={() => openEdit(log)}
                        className="flex size-9 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-secondary hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`删除体重记录：${log.date}`}
                        onClick={() => setWeightToDelete(log)}
                        className="flex size-9 items-center justify-center rounded-full text-ink-faint outline-none transition-colors hover:bg-destructive/8 hover:text-destructive focus-visible:ring-[3px] focus-visible:ring-ring/35"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <FitnessWeightSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initialDate={sheetDate}
        todayKey={todayKey}
        startingWeightKg={profile.startingWeightKg}
        weights={weights}
        onSave={onSaveWeight}
      />

      <AlertDialog
        open={weightToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setWeightToDelete(null);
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
            <AlertDialogTitle>删除这条体重记录？</AlertDialogTitle>
            <AlertDialogDescription>
              {weightToDelete
                ? `${formatHeaderDate(weightToDelete.date)} 的 ${weightToDelete.weightKg.toFixed(1)} kg 记录会被移除，每周趋势和首页体重显示也会随之更新。删除后无法恢复。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>保留记录</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="confirm-delete-weight-button"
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
