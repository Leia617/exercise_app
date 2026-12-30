import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
  id?: string;
  className?: string;
  metaTestId?: string;
}

export function SectionHeading({
  title,
  meta,
  action,
  id,
  className,
  metaTestId,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-3.5 flex min-h-9 items-center justify-between gap-3 px-1",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <h2
          id={id}
          className="text-[17px] leading-tight font-semibold tracking-[-0.015em] text-foreground"
        >
          {title}
        </h2>
        {meta ? (
          <span
            data-testid={metaTestId}
            aria-live="polite"
            className="text-[12px] leading-tight text-muted-foreground tabular"
          >
            {meta}
          </span>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
