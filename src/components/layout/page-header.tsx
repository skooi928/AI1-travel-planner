import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function PageHeader({
  title,
  description,
  actions,
  meta,
  className,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="min-w-0">
        <h1 className="display text-[30px] leading-[1.02] tracking-[-0.01em] text-ink sm:text-[36px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-[65ch] text-[13.5px] leading-relaxed text-ink-soft">
            {description}
          </p>
        )}
        {meta && <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-ink-mute">{meta}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  actions,
  className,
  as: Tag = "h2",
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        <Tag
          className={cn(
            "font-semibold tracking-[-0.015em] text-ink",
            Tag === "h2" ? "text-[15px]" : "text-[13.5px]",
          )}
        >
          {title}
        </Tag>
        {description && <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-mute">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8", className)}>
      {children}
    </div>
  );
}
