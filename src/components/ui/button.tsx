import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "gem";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[7px] font-medium " +
  "transition-[background-color,border-color,color,transform] duration-150 " +
  "disabled:pointer-events-none disabled:opacity-45 select-none";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-deep text-white hover:bg-brand-ink active:translate-y-px",
  secondary:
    "bg-surface text-ink border border-line-strong hover:border-forest/50 hover:bg-brand-wash/50",
  ghost: "text-ink-soft hover:bg-brand-wash hover:text-brand-ink",
  danger: "bg-danger text-white hover:bg-[#64223f]",
  gem: "bg-gem text-gem-ink hover:bg-[#b49bd4]",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-[13.5px]",
  lg: "h-11 px-5 text-[15px]",
};

export function buttonStyles(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  extra?: string,
) {
  return cn(base, variants[variant], sizes[size], extra);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: "default" | "brand" | "danger" | "gem";
  active?: boolean;
  size?: "sm" | "md";
}

const iconTones = {
  default: "text-ink-mute hover:text-ink hover:bg-surface-sunk",
  brand: "text-brand-deep hover:bg-brand-wash",
  danger: "text-ink-mute hover:text-danger hover:bg-danger-wash",
  gem: "text-gem-ink hover:bg-gem-wash",
};

export function IconButton({
  label,
  tone = "default",
  active,
  size = "md",
  className,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center justify-center rounded-[9px] border border-transparent transition-colors duration-150 disabled:opacity-45",
        size === "md" ? "size-9" : "size-8",
        iconTones[tone],
        active && "bg-brand-wash text-brand-ink border-brand-wash-deep",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
