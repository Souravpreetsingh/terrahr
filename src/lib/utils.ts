import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ----------------------------- formatting ----------------------------- */

export function formatINR(value: number, compact = false) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN").format(value);
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateLong(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date =
    typeof value === "string" ? new Date(`${value}T00:00:00`) : value;
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function relativeTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  const diff = date.getTime() - Date.now();
  const abs = Math.abs(diff);
  const minutes = Math.round(abs / 60000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 1) return "just now";
  if (minutes < 60) return rtf.format(Math.round(diff / 60000), "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(Math.round(diff / 3600000), "hour");
  const days = Math.round(hours / 24);
  if (days < 30) return rtf.format(Math.round(diff / 86400000), "day");
  return formatDate(date);
}

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function monthStartISO(offset = 0) {
  const d = new Date(`${todayISO()}T12:00:00Z`);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return d.toISOString().slice(0, 10);
}

export function monthName(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date =
    typeof value === "string" ? new Date(`${value}T12:00:00Z`) : value;
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function addDaysISO(value: string, days: number) {
  const d = new Date(`${value}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetweenISO(start: string, end: string) {
  const a = new Date(`${start}T12:00:00Z`).getTime();
  const b = new Date(`${end}T12:00:00Z`).getTime();
  return Math.max(1, Math.round((b - a) / 86400000) + 1);
}

export function minutesToHours(minutes: number) {
  if (!minutes) return "0h 00m";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

/* ----------------------------- people ----------------------------- */

export function initials(first?: string | null, last?: string | null) {
  return `${(first ?? "").charAt(0)}${(last ?? "").charAt(0)}`.toUpperCase() || "TH";
}

export function fullName(person?: {
  firstName?: string | null;
  lastName?: string | null;
} | null) {
  if (!person) return "—";
  return `${person.firstName ?? ""} ${person.lastName ?? ""}`.trim();
}

/* ----------------------------- status ----------------------------- */

export type Tone =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "info"
  | "accent";

export function statusTone(status?: string | null): Tone {
  const s = (status ?? "").toLowerCase().replace(/[\s-]/g, "_");
  if (
    [
      "present",
      "approved",
      "paid",
      "reimbursed",
      "completed",
      "active",
      "hired",
      "resolved",
      "open",
      "success",
    ].includes(s)
  )
    return "success";
  if (
    [
      "pending",
      "in_review",
      "in_progress",
      "probation",
      "screening",
      "interview",
      "scheduled",
      "on_hold",
      "late",
      "half_day",
    ].includes(s)
  )
    return "warning";
  if (
    [
      "rejected",
      "absent",
      "terminated",
      "urgent",
      "high",
      "cancelled",
      "closed",
      "error",
    ].includes(s)
  )
    return "danger";
  if (["offer", "draft", "wfh", "remote", "generated"].includes(s))
    return "info";
  if (["on_leave", "leave"].includes(s)) return "accent";
  return "neutral";
}

export function statusLabel(status?: string | null) {
  if (!status) return "—";
  return status
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/* ----------------------------- misc ----------------------------- */

export function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function avatarStyle(color?: string | null) {
  const base = color || "#4a7c59";
  return { backgroundColor: `${base}1f`, color: base };
}

export function parseNumber(value: FormDataEntryValue | null, fallback = 0) {
  const n = Number(value ?? "");
  return Number.isFinite(n) ? n : fallback;
}

export function parseId(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}
