import Link from "next/link";
import { Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

export function BrandLink({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="My Progress 首页"
      className={cn(
        "flex items-center gap-2.5 rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/35",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-[13px] border border-primary/10 bg-accent text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]"
      >
        <Leaf className="size-[17px]" strokeWidth={1.9} />
      </span>
      <span className="flex flex-col">
        <span className="font-brand text-[18px] leading-none font-semibold tracking-[-0.01em] text-foreground">
          My Progress
        </span>
        <span className="mt-1 text-[10px] leading-none font-medium tracking-[0.16em] text-ink-faint">
          按自己的节奏
        </span>
      </span>
    </Link>
  );
}
