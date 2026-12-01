"use client";

import type { ReactNode } from "react";
import {
  AlertTriangle,
  Inbox,
  Info,
  PlugZap,
  RotateCw,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { ApiError } from "@/services/api/client";
import { Button } from "./button";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skel", className)} aria-hidden />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)} aria-hidden>
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className="skel h-3"
          style={{ width: index === lines - 1 ? "62%" : `${92 - index * 6}%` }}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("card flex flex-col gap-3 p-4", className)} aria-hidden>
      <Skeleton className="h-32 w-full rounded-[10px]" />
      <Skeleton className="h-4 w-2/3" />
      <SkeletonText lines={2} />
      <div className="flex gap-2 pt-1">
        <Skeleton className="h-7 w-20 rounded-[4px]" />
        <Skeleton className="h-7 w-16 rounded-[4px]" />
      </div>
    </div>
  );
}

export function LoadingRegion({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  footer,
  compact,
  className,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[14px] border border-dashed border-line-strong bg-surface/60 text-center",
        compact ? "px-5 py-8" : "px-6 py-14",
        className,
      )}
    >
      <div className="mb-3 flex size-10 items-center justify-center rounded-[11px] border border-line bg-surface text-ink-mute">
        {icon ?? <Inbox className="size-[18px]" aria-hidden />}
      </div>
      <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-ink-soft">{description}</p>
      {action && <div className="mt-4">{action}</div>}
      {footer && <div className="mt-4 w-full border-t border-line pt-3 text-[11.5px] text-ink-mute">{footer}</div>}
    </div>
  );
}

export function ErrorNotice({
  error,
  title,
  onRetry,
  compact,
  className,
}: {
  error: ApiError;
  title?: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
}) {
  const unreachable = error.isUnreachable;
  const heading =
    title ??
    (unreachable
      ? "Planner API is not reachable"
      : error.isAuthError
        ? "Sign in to load this"
        : "The backend returned an error");

  return (
    <div
      role="alert"
      className={cn(
        "rounded-[12px] border border-danger/25 bg-danger-wash/70 px-4 py-3",
        compact ? "text-[12.5px]" : "text-[13px]",
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[7px] bg-danger/10 text-danger">
          {unreachable ? (
            <PlugZap className="size-3.5" aria-hidden />
          ) : (
            <AlertTriangle className="size-3.5" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-danger">{heading}</p>
          <p className="mt-0.5 break-words leading-relaxed text-danger/90">
            {error.reason}
          </p>
          {error.status > 0 && (
            <p className="num mt-1 text-[11px] text-danger/70">
              HTTP {error.status} · {error.url}
            </p>
          )}
        </div>
        {onRetry && (
          <Button
            size="sm"
            variant="secondary"
            onClick={onRetry}
            icon={<RotateCw className="size-3.5" aria-hidden />}
            className="shrink-0 border-danger/25 bg-surface/80 text-danger hover:bg-surface"
          >
            Retry
          </Button>
        )}
      </div>
    </div>
  );
}

type CalloutTone = "info" | "warn" | "danger" | "brand";

const calloutTones: Record<CalloutTone, { wrap: string; icon: string; Icon: typeof Info }> = {
  info: { wrap: "border-line bg-surface-sunk/60 text-ink-soft", icon: "text-brand-deep", Icon: Info },
  brand: { wrap: "border-brand-wash-deep bg-brand-wash text-brand-ink", icon: "text-brand-deep", Icon: Info },
  warn: { wrap: "border-warn/25 bg-warn-wash text-warn", icon: "text-warn", Icon: AlertTriangle },
  danger: { wrap: "border-danger/25 bg-danger-wash text-danger", icon: "text-danger", Icon: ShieldAlert },
};

export function Callout({
  tone = "info",
  title,
  children,
  action,
  className,
}: {
  tone?: CalloutTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const { wrap, icon, Icon } = calloutTones[tone];
  return (
    <div className={cn("rounded-[12px] border px-4 py-3 text-[12.5px] leading-relaxed", wrap, className)}>
      <div className="flex items-start gap-2.5">
        <Icon className={cn("mt-[1px] size-4 shrink-0", icon)} aria-hidden />
        <div className="min-w-0 flex-1">
          {title && <p className="font-semibold">{title}</p>}
          <div className={title ? "mt-0.5" : undefined}>{children}</div>
        </div>
        {action}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 4, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="flex flex-col gap-2" aria-hidden>
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {Array.from({ length: cols }).map((__, col) => (
            <Skeleton key={col} className={cn("h-4", col === 0 && "w-4/5")} />
          ))}
        </div>
      ))}
    </div>
  );
}
