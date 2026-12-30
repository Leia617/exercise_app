import { AlertCircle, Leaf, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

const GOAL_PLACEHOLDERS = ["a", "b", "c"];
const TASK_PLACEHOLDERS = ["a", "b", "c", "d"];
const TIMELINE_PLACEHOLDERS = ["a", "b", "c", "d", "e", "f"];

export function HomeSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="正在准备今天的看板"
      className="mx-auto w-full max-w-[1120px] px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10 lg:px-10"
    >
      <div className="animate-pulse">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-[13px] bg-[#e6e2d8]" />
            <div className="space-y-2">
              <div className="h-3.5 w-28 rounded-full bg-[#e1ddd3]" />
              <div className="h-2 w-16 rounded-full bg-[#eae6dd]" />
            </div>
          </div>
          <div className="h-9 w-24 rounded-full bg-[#e6e2d8]" />
        </div>

        <div className="mt-10 space-y-3">
          <div className="h-3 w-32 rounded-full bg-[#e6e2d8]" />
          <div className="h-8 w-[230px] max-w-full rounded-full bg-[#e1ddd3] sm:h-9 sm:w-[290px]" />
          <div className="h-3.5 w-56 max-w-full rounded-full bg-[#ebe7de]" />
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-x-8 xl:gap-x-10">
          <div className="space-y-8 lg:col-span-7">
            <div>
              <div className="mb-3.5 flex items-center justify-between px-1">
                <div className="h-5 w-28 rounded-full bg-[#e1ddd3]" />
                <div className="h-3 w-24 rounded-full bg-[#ebe7de]" />
              </div>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                {GOAL_PLACEHOLDERS.map((key) => (
                  <div
                    key={key}
                    className="h-[136px] rounded-[22px] border border-white/70 bg-[#efebe3] sm:h-[148px] sm:rounded-[24px]"
                  />
                ))}
              </div>
              <div className="mt-4 h-3 w-3/4 rounded-full bg-[#ebe7de]" />
            </div>

            <div>
              <div className="mb-3.5 flex items-center justify-between px-1">
                <div className="h-5 w-20 rounded-full bg-[#e1ddd3]" />
                <div className="h-9 w-[68px] rounded-full bg-[#e6e2d8]" />
              </div>
              <div className="paper-card rounded-card p-2.5">
                <div className="space-y-1">
                  {TASK_PLACEHOLDERS.map((key) => (
                    <div key={key} className="flex gap-3 rounded-[18px] px-3 py-4">
                      <div className="size-6 shrink-0 rounded-[9px] bg-[#e6e2d8]" />
                      <div className="flex-1 space-y-2.5">
                        <div className="h-2.5 w-24 rounded-full bg-[#ebe7de]" />
                        <div className="h-4 w-2/3 rounded-full bg-[#e1ddd3]" />
                        <div className="h-2.5 w-full rounded-full bg-[#efebe3]" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div>
              <div className="mb-3.5 flex items-center justify-between px-1">
                <div className="h-5 w-28 rounded-full bg-[#e1ddd3]" />
                <div className="h-3 w-16 rounded-full bg-[#ebe7de]" />
              </div>
              <div className="paper-card rounded-card p-3">
                <div className="space-y-1">
                  {TIMELINE_PLACEHOLDERS.map((key) => (
                    <div key={key} className="flex items-center gap-3 px-2 py-2.5">
                      <div className="h-2.5 w-14 rounded-full bg-[#ebe7de]" />
                      <div className="size-4 rounded-full bg-[#e6e2d8]" />
                      <div className="h-4 flex-1 rounded-full bg-[#e6e2d8]" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="paper-card h-[196px] rounded-card" />
            <div className="paper-card h-[260px] rounded-card" />
          </div>
        </div>
      </div>
    </main>
  );
}

interface HomeErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function HomeErrorState({ message, onRetry }: HomeErrorStateProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-[13px] border border-primary/10 bg-accent text-primary"
        >
          <Leaf className="size-[17px]" strokeWidth={1.9} />
        </span>
        <span className="font-brand text-[18px] leading-none font-semibold tracking-[-0.01em] text-foreground">
          My Progress
        </span>
      </div>

      <div className="paper-card mt-10 rounded-card p-6 text-center">
        <span
          aria-hidden="true"
          className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
        >
          <AlertCircle className="size-5" strokeWidth={1.8} />
        </span>
        <h1 className="mt-4 text-[19px] font-semibold tracking-[-0.015em] text-foreground">
          今天的看板暂时没有打开
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          {message}
        </p>
        <p className="mt-3 rounded-2xl bg-[#f8f6f1] px-4 py-3 text-left text-[12px] leading-relaxed text-ink-soft">
          数据保存在浏览器本地的 IndexedDB 中。如果正在使用无痕窗口，或浏览器禁用了站点存储，请换回普通窗口后重试。
        </p>
        <Button
          type="button"
          onClick={onRetry}
          className="mt-5 h-11 px-5"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          再试一次
        </Button>
      </div>
    </main>
  );
}
