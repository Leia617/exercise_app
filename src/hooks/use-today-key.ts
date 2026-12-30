"use client";

import { useEffect, useState } from "react";

import { getDateKey } from "@/lib/date";

/**
 * Returns the local YYYY-MM-DD key after mount, and keeps it in sync if the
 * app stays open past midnight. Returns null during SSR / first render.
 */
export function useTodayKey(): string | null {
  const [todayKey, setTodayKey] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      const nextKey = getDateKey();
      setTodayKey((previous) => (previous === nextKey ? previous : nextKey));
    };

    sync();
    const interval = window.setInterval(sync, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  return todayKey;
}
