"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  Dumbbell,
  Home,
  User,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "今日", icon: Home },
  { href: "/study", label: "备考", icon: BookOpen },
  { href: "/career", label: "求职", icon: Briefcase },
  { href: "/fitness", label: "健身", icon: Dumbbell },
  { href: "/me", label: "我的", icon: User },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="主导航"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(10px,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto mx-auto flex h-[66px] w-full max-w-[460px] items-center gap-0.5 rounded-[26px] border border-border/80 bg-card/95 px-2 shadow-float backdrop-blur-xl">
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[22px] outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/35",
                active
                  ? "text-primary"
                  : "text-ink-faint hover:text-ink-soft",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-11 items-center justify-center rounded-full transition-all duration-200",
                  active ? "bg-accent" : "bg-transparent",
                )}
              >
                <Icon
                  className="size-[19px]"
                  strokeWidth={active ? 2.15 : 1.75}
                  aria-hidden="true"
                />
              </span>
              <span
                className={cn(
                  "text-[10.5px] leading-none tracking-[0.02em]",
                  active ? "font-semibold" : "font-medium",
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
