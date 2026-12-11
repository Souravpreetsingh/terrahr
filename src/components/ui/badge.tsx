import type { ReactNode } from "react";
import { cn, statusLabel, statusTone, type Tone } from "@/lib/utils";

const tones: Record<Tone, string> = {
  success: "bg-primary-fixed/50 text-on-primary-fixed-variant",
  warning: "bg-tertiary-fixed/60 text-on-tertiary-fixed-variant",
  danger: "bg-error-container/70 text-error",
  neutral: "bg-surface-container-high text-on-surface-variant",
  info: "bg-secondary-container text-on-secondary-container",
  accent: "bg-primary-fixed/30 text-primary",
};

const dots: Record<Tone, string> = {
  success: "bg-primary",
  warning: "bg-tertiary-container",
  danger: "bg-error",
  neutral: "bg-outline",
  info: "bg-secondary",
  accent: "bg-primary/70",
};

export function Badge({
  children,
  tone = "neutral",
  dot,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none",
        tones[tone],
        className,
      )}
    >
      {dot ? (
        <span className={cn("h-1.5 w-1.5 rounded-full", dots[tone])} />
      ) : null}
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  return (
    <Badge tone={statusTone(status)} dot className={className}>
      {statusLabel(status)}
    </Badge>
  );
}
