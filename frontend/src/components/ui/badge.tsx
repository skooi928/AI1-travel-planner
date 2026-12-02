import type { ReactNode } from "react";
import { Gem, CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import type { AlertSeverity, POICategory, SolverStatus } from "@/types/travel";

type Tone = "neutral" | "brand" | "gem" | "danger" | "warn" | "ok";

const tones: Record<Tone, string> = {
  neutral: "border-line-strong bg-surface text-ink-soft",
  brand: "border-brand-wash-deep bg-brand-wash text-brand-ink",
  gem: "border-transparent bg-gem text-gem-ink",
  danger: "border-transparent bg-danger-wash text-danger",
  warn: "border-transparent bg-warn-wash text-warn",
  ok: "border-transparent bg-ok-wash text-ok",
};

export function Badge({
  children,
  tone = "neutral",
  icon,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[4px] border px-1.5 py-[3px] text-[11.5px] font-semibold leading-none uppercase tracking-[0.04em]",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function HiddenGemBadge({ className }: { className?: string }) {
  return (
    <Badge
      tone="gem"
      className={cn("pl-1 font-bold tracking-[0.06em]", className)}
      icon={<Gem className="size-3" aria-hidden />}
    >
      Hidden gem
    </Badge>
  );
}

const categoryTone: Record<POICategory, string> = {
  Heritage: "bg-[#f5eefb] text-[#402d59]",
  "F&B": "bg-[#ede1f7] text-[#4d4d9e]",
  Nature: "bg-ok-wash text-ok",
  Attraction: "bg-brand-wash text-brand-ink",
  Accommodation: "bg-surface-sunk text-ink-soft",
};

export function CategoryTag({
  category,
  className,
}: {
  category: POICategory;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[4px] px-1.5 py-[3px] text-[11.5px] font-semibold uppercase leading-none tracking-[0.05em]",
        categoryTone[category],
        className,
      )}
    >
      {category}
    </span>
  );
}

export function SolverBadge({ status }: { status: SolverStatus }) {
  if (status === "OPTIMAL")
    return (
      <Badge tone="ok" icon={<CircleCheck className="size-3" aria-hidden />}>
        Optimal
      </Badge>
    );
  if (status === "FEASIBLE")
    return (
      <Badge tone="warn" icon={<TriangleAlert className="size-3" aria-hidden />}>
        Feasible — tight
      </Badge>
    );
  return (
    <Badge tone="danger" icon={<CircleAlert className="size-3" aria-hidden />}>
      Conflict
    </Badge>
  );
}

const severityStyles: Record<AlertSeverity, { tone: Tone; label: string }> = {
  Low: { tone: "neutral", label: "Low" },
  Moderate: { tone: "warn", label: "Moderate" },
  High: { tone: "danger", label: "High" },
  Critical: { tone: "danger", label: "Critical" },
};

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const style = severityStyles[severity];
  return (
    <Badge tone={style.tone} className={severity === "Critical" ? "uppercase tracking-wide" : undefined}>
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          severity === "Low" && "bg-ink-mute",
          severity === "Moderate" && "bg-warn",
          (severity === "High" || severity === "Critical") && "bg-danger",
        )}
      />
      {style.label}
    </Badge>
  );
}
