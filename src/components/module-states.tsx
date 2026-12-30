"use client";

import { AlertCircle, RotateCcw } from "lucide-react";

import { PageTopBar } from "@/components/page-topbar";
import { Button } from "@/components/ui/button";

const BAR_KEYS = ["a", "b", "c"];

export function ModuleLoadingState({
  label = "正在准备模块",
}: {
  label?: string;
}) {
  return (
    <main
      aria-busy="true"
      aria-label={label}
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

        <div className="mt-8 space-y-3">
          <div className="h-3 w-24 rounded-full bg-[#e6e2d8]" />
          <div className="h-8 w-[190px] max-w-full rounded-full bg-[#e1ddd3]" />
          <div className="h-3.5 w-64 max-w-full rounded-full bg-[#ebe7de]" />
        </div>

        <div className="mt-7 h-[54px] rounded-[22px] bg-[#e9e5dc]" />

        <div className="mt-5 grid gap-4 lg:grid-cols-12">
          <div className="paper-card h-[380px] rounded-card lg:col-span-8" />
          <div className="paper-card h-[260px] rounded-card lg:col-span-4" />
        </div>

        <div className="mt-5 space-y-3">
          {BAR_KEYS.map((key) => (
            <div key={key} className="paper-card h-[84px] rounded-[22px]" />
          ))}
        </div>
      </div>
    </main>
  );
}

export function ModuleErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <main className="mx-auto w-full max-w-[820px] px-5 pt-6 pb-[calc(112px+env(safe-area-inset-bottom))] sm:px-8 sm:pt-10">
      <PageTopBar />
      <div className="paper-card mt-10 rounded-card p-6 text-center">
        <span
          aria-hidden="true"
          className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"
        >
          <AlertCircle className="size-5" strokeWidth={1.8} />
        </span>
        <h1 className="mt-4 text-[19px] font-semibold tracking-[-0.015em] text-foreground">
          这个模块暂时没有打开
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          {message}
        </p>
        <p className="mt-3 rounded-2xl bg-[#f8f6f1] px-4 py-3 text-left text-[12px] leading-relaxed text-ink-soft">
          数据保存在浏览器本地的 IndexedDB 中。如果正在使用无痕窗口，或浏览器禁用了站点存储，请换回普通窗口后重试。
        </p>
        <Button type="button" onClick={onRetry} className="mt-5 h-11 px-5">
          <RotateCcw className="size-4" aria-hidden="true" />
          再试一次
        </Button>
      </div>
    </main>
  );
}
