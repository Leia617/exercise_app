import Link from "next/link";
import { Home } from "lucide-react";
import type { ReactNode } from "react";

import { BrandLink } from "@/components/brand-link";

export function PageTopBar({ right }: { right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <BrandLink />
      {right ?? (
        <Link
          href="/"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[12px] font-medium text-ink-soft outline-none transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/35 active:scale-[0.97]"
        >
          <Home className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
          回到今日
        </Link>
      )}
    </div>
  );
}
