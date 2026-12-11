import { cn } from "@/lib/utils";
import { ATTENDANCE_STATUSES, statusDotClass } from "./status";

const labels: Record<string, string> = {
  present: "Present",
  late: "Late",
  wfh: "WFH",
  half_day: "Half day",
  on_leave: "On leave",
  absent: "Absent",
};

export function StatusLegend({
  items,
  className,
}: {
  items?: { label: string; className: string }[];
  className?: string;
}) {
  const entries =
    items ??
    ATTENDANCE_STATUSES.map((status) => ({
      label: labels[status] ?? status,
      className: statusDotClass(status),
    }));

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-on-surface-variant",
        className,
      )}
    >
      {entries.map((entry) => (
        <span key={entry.label} className="inline-flex items-center gap-1.5">
          <span className={cn("h-1.5 w-1.5 rounded-full", entry.className)} />
          {entry.label}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-outline-variant/60" />
        Weekend
      </span>
    </div>
  );
}
