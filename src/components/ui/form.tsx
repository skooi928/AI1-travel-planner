"use client";

import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const controlClass =
  "w-full rounded-[10px] border bg-surface text-[13.5px] text-ink transition-colors duration-150 " +
  "placeholder:text-ink-mute hover:border-ink-mute/60 focus:border-brand " +
  "disabled:cursor-not-allowed disabled:bg-surface-sunk disabled:text-ink-mute";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
  optional,
}: {
  label: string;
  hint?: ReactNode;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
  optional?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={htmlFor}
          className="text-[12.5px] font-medium leading-none text-ink-soft"
        >
          {label}
          {optional && <span className="ml-1.5 font-normal text-ink-mute">optional</span>}
        </label>
        {hint && <span className="text-[11.5px] leading-none text-ink-mute">{hint}</span>}
      </div>
      {children}
      {error && (
        <p role="alert" className="text-[11.5px] leading-snug text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({
  className,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      className={cn(controlClass, "h-10 px-3", invalid && "border-danger", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn(controlClass, "min-h-[84px] resize-y px-3 py-2.5 leading-relaxed", invalid && "border-danger", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  invalid,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select
        className={cn(
          controlClass,
          "h-10 appearance-none pl-3 pr-9",
          invalid && "border-danger",
          className,
        )}
        aria-invalid={invalid || undefined}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-mute"
        aria-hidden
      />
    </div>
  );
}

export function Checkbox({
  label,
  description,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: string }) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <input
        id={props.id ?? id}
        type="checkbox"
        className="mt-[3px] size-4 shrink-0 cursor-pointer rounded-[4px] border-line-strong accent-[var(--color-brand-deep)]"
        {...props}
      />
      <div className="flex flex-col gap-0.5">
        <label htmlFor={props.id ?? id} className="cursor-pointer text-[13px] leading-snug text-ink">
          {label}
        </label>
        {description && (
          <p className="text-[12px] leading-snug text-ink-mute">{description}</p>
        )}
      </div>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] leading-snug text-ink">{label}</span>
        {description && <p className="text-[12px] leading-snug text-ink-mute">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === "string" ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-[22px] w-[38px] shrink-0 rounded-full border transition-colors duration-150",
          checked
            ? "border-brand-deep bg-brand-deep"
            : "border-line-strong bg-surface-sunk",
          disabled && "opacity-45",
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] size-4 rounded-full bg-white transition-[left] duration-150",
            checked ? "left-[18px]" : "left-[2px]",
            !checked && "bg-ink-mute",
          )}
        />
      </button>
    </div>
  );
}

export function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[12.5px] font-medium text-ink-soft">
          {label}
        </label>
        <span className="num rounded-[6px] border border-line bg-paper px-2 py-0.5 text-[12px] font-semibold text-ink">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line-strong accent-[var(--color-brand-deep)]"
      />
      {hint && (
        <p id={`${id}-hint`} className="text-[11.5px] text-ink-mute">
          {hint}
        </p>
      )}
    </div>
  );
}
