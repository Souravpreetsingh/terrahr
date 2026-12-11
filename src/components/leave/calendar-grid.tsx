import Link from "next/link";
import { addDaysISO, cn } from "@/lib/utils";

export type CalendarLeave = {
  id: number;
  employeeId: number;
  firstName: string;
  lastName: string;
  avatarColor: string;
  department: string | null;
  typeName: string;
  typeColor: string;
  status: string;
  startDate: string;
  endDate: string;
  days: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarGrid({
  month,
  startWeekday,
  daysInMonth,
  byDay,
  selectedDay,
  today,
}: {
  month: string;
  startWeekday: number;
  daysInMonth: number;
  byDay: Map<string, CalendarLeave[]>;
  selectedDay: string;
  today: string;
}) {
  return (
    <div>
      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          <div className="grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="pb-1 text-center text-[10px] font-bold uppercase tracking-wider text-on-surface-variant"
              >
                {day}
              </div>
            ))}
            {Array.from({ length: startWeekday }).map((_, index) => (
              <div
                key={`pad-${index}`}
                className="min-h-[104px] rounded-[10px] border border-dashed border-outline-variant/10 bg-surface-container-low/30"
              />
            ))}
            {Array.from({ length: daysInMonth }).map((_, index) => {
              const date = `${month}-${String(index + 1).padStart(2, "0")}`;
              const items = byDay.get(date) ?? [];
              const selected = date === selectedDay;
              const isToday = date === today;
              const nextDate = addDaysISO(date, 1);
              return (
                <div
                  key={date}
                  className={cn(
                    "min-h-[104px] rounded-[10px] border p-1.5 transition-colors",
                    selected
                      ? "border-primary/40 bg-primary-fixed/15"
                      : "border-outline-variant/15 bg-surface-container-lowest hover:border-outline-variant/40",
                    isToday && !selected && "ring-2 ring-primary/25",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <Link
                      href={`/leave/calendar?month=${month}&day=${date}`}
                      aria-label={`View leave on ${date}`}
                      className={cn(
                        "flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[11px] font-bold",
                        selected
                          ? "bg-primary text-on-primary"
                          : isToday
                            ? "bg-primary-fixed/60 text-on-primary-fixed-variant"
                            : "text-on-surface-variant hover:bg-surface-container",
                      )}
                    >
                      {index + 1}
                    </Link>
                    {items.length ? (
                      <span className="pr-0.5 text-[9px] font-bold text-on-surface-variant/70">
                        {items.length}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-1 space-y-1">
                    {items.slice(0, 3).map((item) => (
                      <span
                        key={`${date}-${item.id}`}
                        title={`${item.firstName} ${item.lastName} · ${item.typeName} · ${item.status}`}
                        className={cn(
                          "block truncate rounded-[5px] px-1.5 py-1 text-[9.5px] font-semibold leading-tight",
                          item.status === "pending" && "border border-dashed",
                        )}
                        style={{
                          backgroundColor: `${item.typeColor}1f`,
                          color: item.typeColor,
                          borderColor:
                            item.status === "pending"
                              ? item.typeColor
                              : undefined,
                        }}
                      >
                        {item.firstName} {item.lastName.charAt(0)}.
                      </span>
                    ))}
                    {items.length > 3 ? (
                      <span className="block pl-1 text-[9.5px] font-bold text-on-surface-variant">
                        +{items.length - 3} more
                      </span>
                    ) : null}
                  </div>
                  <span className="sr-only">
                    {items.length
                      ? `${items.length} people on leave`
                      : "No leave"}
                    {nextDate ? "" : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-outline-variant/20 pt-3 text-[11px] text-on-surface-variant">
        <span className="font-bold uppercase tracking-wider">Status</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-6 rounded-full bg-primary/25" />
          Approved
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-6 rounded-full border border-dashed border-primary/60 bg-transparent" />
          Pending
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
          Today
        </span>
      </div>
    </div>
  );
}
