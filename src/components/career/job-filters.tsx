"use client";

import { Check, ChevronDown, X } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ALL_FILTER,
  JOB_STATUS_META,
  JOB_STATUS_ORDER,
  countActiveFilterGroups,
  hasActiveJobFilters,
  type JobFilters,
} from "@/lib/domain/career";
import { COMPANY_TYPES } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

interface FilterOption {
  value: string;
  label: string;
}

interface FilterMenuProps {
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
  testId: string;
}

function FilterMenu({
  label,
  value,
  options,
  onChange,
  testId,
}: FilterMenuProps) {
  const active = value !== ALL_FILTER;
  const selectedLabel =
    options.find((option) => option.value === value)?.label ?? options[0].label;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-testid={testId}
          aria-label={`${label}筛选，当前${selectedLabel}`}
          className={cn(
            "inline-flex h-9 max-w-full items-center gap-1 rounded-full border px-3 text-[12px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/35 data-[state=open]:bg-secondary/70",
            active
              ? "border-transparent bg-accent text-accent-foreground"
              : "border-border bg-card text-ink-soft hover:bg-secondary/50",
          )}
        >
          <span className="truncate">
            {label}
            {active ? ` · ${selectedLabel}` : ""}
          </span>
          <ChevronDown
            className="size-3.5 shrink-0 opacity-60"
            strokeWidth={2}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-[320px] w-[210px]">
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => onChange(option.value)}
          >
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {option.value === value ? (
              <Check
                className="size-3.5 shrink-0 text-primary"
                strokeWidth={2.3}
                aria-hidden="true"
              />
            ) : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface JobFilterMenusProps {
  filters: JobFilters;
  locations: string[];
  onChange: (patch: Partial<JobFilters>) => void;
  onReset: () => void;
}

export function JobFilterMenus({
  filters,
  locations,
  onChange,
  onReset,
}: JobFilterMenusProps) {
  const activeGroups = countActiveFilterGroups(filters);
  const anyActive = hasActiveJobFilters(filters);

  // Keep a previously selected location visible even if its last job was deleted.
  const locationOptions = [
    ...(filters.location !== ALL_FILTER &&
    !locations.includes(filters.location)
      ? [filters.location]
      : []),
    ...locations,
  ];

  return (
    <div
      role="group"
      aria-label="岗位筛选"
      className="flex flex-wrap items-center gap-1.5"
    >
      <FilterMenu
        label="企业性质"
        value={filters.companyType}
        testId="filter-company-type"
        options={[
          { value: ALL_FILTER, label: "全部性质" },
          ...COMPANY_TYPES.map((type) => ({ value: type, label: type })),
        ]}
        onChange={(value) =>
          onChange({
            companyType: value as JobFilters["companyType"],
          })
        }
      />

      <FilterMenu
        label="工作地点"
        value={filters.location}
        testId="filter-location"
        options={[
          { value: ALL_FILTER, label: "全部地点" },
          ...locationOptions.map((location) => ({
            value: location,
            label: location,
          })),
        ]}
        onChange={(value) => onChange({ location: value })}
      />

      <FilterMenu
        label="投递状态"
        value={filters.status}
        testId="filter-status"
        options={[
          { value: ALL_FILTER, label: "全部状态" },
          ...JOB_STATUS_ORDER.map((status) => ({
            value: status,
            label: JOB_STATUS_META[status].label,
          })),
        ]}
        onChange={(value) => onChange({ status: value as JobFilters["status"] })}
      />

      {anyActive ? (
        <button
          type="button"
          data-testid="reset-job-filters"
          onClick={onReset}
          className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium text-ink-faint outline-none transition-colors hover:bg-secondary/60 hover:text-ink-soft focus-visible:ring-[3px] focus-visible:ring-ring/35"
        >
          <X className="size-3.5" aria-hidden="true" />
          重置
          {activeGroups > 0 ? (
            <span className="tabular">({activeGroups})</span>
          ) : null}
        </button>
      ) : null}
    </div>
  );
}
