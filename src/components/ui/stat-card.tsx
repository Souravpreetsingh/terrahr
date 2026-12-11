import type { ReactNode } from "react";
import { cn, formatINR } from "@/lib/utils";
import { Icon } from "./icon";

export function StatCard({
  label,
  value,
  icon,
  tone = "green",
  caption,
  trend,
  trendTone = "up",
  className,
}: {
  label: string;
  value: ReactNode;
  icon: string;
  tone?: "green" | "red" | "amber" | "cream";
  caption?: ReactNode;
  trend?: ReactNode;
  trendTone?: "up" | "down" | "flat";
  className?: string;
}) {
  const iconTone = {
    green: "bg-primary-fixed/50 text-primary",
    red: "bg-error-container/60 text-error",
    amber: "bg-tertiary-fixed/60 text-tertiary",
    cream: "bg-surface-container text-secondary",
  }[tone];

  const trendClass =
    trendTone === "down"
      ? "bg-error-container/50 text-error"
      : trendTone === "flat"
        ? "bg-surface-container-high text-on-surface-variant"
        : "bg-primary-fixed/40 text-primary";

  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-lg bg-surface-container-lowest p-5 soft-shadow border border-outline-variant/15",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-on-surface-variant">{label}</p>
          <div className="mt-1.5 font-headline text-3xl font-bold leading-tight text-on-surface">
            {value}
          </div>
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]",
            iconTone,
          )}
        >
          <Icon name={icon} />
        </div>
      </div>
      {caption || trend ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/20 pt-3 text-xs">
          {caption ? <span className="text-on-surface-variant">{caption}</span> : <span />}
          {trend ? (
            <span className={cn("rounded-full px-2 py-0.5 font-bold", trendClass)}>
              {trend}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function KeyValue({
  items,
  className,
}: {
  items: { label: ReactNode; value: ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn("grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
      {items.map((item, index) => (
        <div key={index} className="min-w-0">
          <dt className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
            {item.label}
          </dt>
          <dd className="mt-0.5 text-sm font-semibold text-on-surface">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MoneyRow({
  label,
  amount,
  type,
}: {
  label: string;
  amount: number;
  type: "earning" | "deduction";
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-outline-variant/15 py-2.5 text-sm last:border-0">
      <span className="text-on-surface-variant">{label}</span>
      <span
        className={cn(
          "tabular font-semibold",
          type === "deduction" ? "text-error" : "text-on-surface",
        )}
      >
        {type === "deduction" ? "−" : ""}
        {formatINR(amount)}
      </span>
    </div>
  );
}
