export const ATTENDANCE_STATUSES = [
  "present",
  "late",
  "absent",
  "half_day",
  "wfh",
  "on_leave",
] as const;

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const PRESENT_STATUSES: AttendanceStatus[] = [
  "present",
  "late",
  "wfh",
  "half_day",
];

export function isPresentStatus(status: string) {
  return (PRESENT_STATUSES as readonly string[]).includes(status);
}

export function statusDotClass(status: string) {
  switch (status) {
    case "present":
      return "bg-primary";
    case "late":
      return "bg-tertiary-container";
    case "wfh":
      return "bg-primary-fixed-dim";
    case "half_day":
      return "bg-tertiary-fixed-dim";
    case "on_leave":
      return "bg-secondary";
    case "absent":
      return "bg-error";
    default:
      return "bg-outline-variant";
  }
}

export function statusTintClass(status: string) {
  switch (status) {
    case "present":
      return "border-primary/20 bg-primary-fixed/40 text-on-primary-fixed-variant";
    case "late":
      return "border-tertiary/20 bg-tertiary-fixed/50 text-on-tertiary-fixed-variant";
    case "wfh":
      return "border-primary/15 bg-primary-fixed/25 text-on-primary-fixed-variant";
    case "half_day":
      return "border-tertiary/15 bg-tertiary-fixed/35 text-on-tertiary-fixed-variant";
    case "on_leave":
      return "border-secondary/15 bg-secondary-container/70 text-on-secondary-container";
    case "absent":
      return "border-error/20 bg-error-container/50 text-error";
    default:
      return "border-outline-variant/20 bg-surface-container-low text-on-surface-variant";
  }
}

export function statusIconName(status: string) {
  switch (status) {
    case "present":
      return "check_circle";
    case "late":
      return "schedule";
    case "wfh":
      return "home_work";
    case "half_day":
      return "timelapse";
    case "on_leave":
      return "beach_access";
    case "absent":
      return "cancel";
    default:
      return "help";
  }
}
