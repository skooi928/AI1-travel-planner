"use client";

import { cn } from "@/lib/cn";

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

export function Tabs({
  items,
  value,
  onChange,
  className,
  ariaLabel,
  size = "md",
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
  ariaLabel: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex items-center gap-1 overflow-x-auto border-b border-line", className)}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative shrink-0 whitespace-nowrap rounded-t-[8px] font-medium transition-colors duration-150",
              size === "md" ? "px-3.5 py-2.5 text-[14px]" : "px-3 py-2 text-[13.5px]",
              active ? "text-ink" : "text-ink-mute hover:text-ink-soft",
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  "num ml-1.5 rounded-[3px] px-1.5 py-0.5 text-[11.5px] font-semibold",
                  active ? "bg-brand-wash text-brand-ink" : "bg-surface-sunk text-ink-mute",
                )}
              >
                {item.count}
              </span>
            )}
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-2 -bottom-px h-[2px] rounded-full transition-colors",
                active ? "bg-brand-deep" : "bg-transparent",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

export function PillGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap items-center gap-1.5">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-[4px] border px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-150",
              active
                ? "border-brand-deep bg-brand-deep text-white"
                : "border-line-strong bg-surface text-ink-soft hover:border-ink-mute/50 hover:text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
