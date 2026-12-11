import { monthName, todayISO } from "@/lib/utils";

export type SalaryComponentLike = {
  name: string;
  type: "earning" | "deduction";
  calcType: "fixed" | "percent";
  amount: number;
};

export type BreakdownItem = {
  name: string;
  type: "earning" | "deduction";
  amount: number;
};

export type ComputedPay = {
  gross: number;
  deductions: number;
  net: number;
  breakdown: BreakdownItem[];
};

/**
 * Salary structures describe how the monthly gross is split. Percentage
 * components are shares of `baseSalary`; fixed components are flat rupees.
 * The sum of earning components is the payslip gross. When a structure has
 * no earning rows we fall back to the base salary so payroll never emits a
 * zero-gross payslip.
 */
export function computePay(
  baseSalary: number,
  components: SalaryComponentLike[],
): ComputedPay {
  const base = Math.max(0, Math.round(baseSalary));
  const breakdown: BreakdownItem[] = [];
  let gross = 0;
  let deductions = 0;

  for (const component of components) {
    const amount =
      component.calcType === "percent"
        ? Math.round((base * component.amount) / 100)
        : Math.round(component.amount);
    breakdown.push({ name: component.name, type: component.type, amount });
    if (component.type === "earning") gross += amount;
    else deductions += amount;
  }

  if (gross === 0 && base > 0) {
    breakdown.unshift({ name: "Basic salary", type: "earning", amount: base });
    gross = base;
  }

  return { gross, deductions, net: gross - deductions, breakdown };
}

export function normalizeDate(value: string | Date | null | undefined) {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value.slice(0, 10);
}

export function monthEndISO(month: string) {
  const start = normalizeDate(month);
  const date = new Date(`${start}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

export function nextMonthStartISO(month: string) {
  const start = normalizeDate(month);
  const date = new Date(`${start}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(1);
  return date.toISOString().slice(0, 10);
}

export function payPeriodLabel(month: string) {
  const start = normalizeDate(month);
  if (!start) return "—";
  const formatter = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${formatter.format(new Date(`${start}T12:00:00Z`))} – ${formatter.format(
    new Date(`${monthEndISO(start)}T12:00:00Z`),
  )}`;
}

export function monthShortLabel(month: string) {
  const start = normalizeDate(month);
  if (!start) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${start}T12:00:00Z`));
}

export function payrollMonthLabel(month: string) {
  return monthName(normalizeDate(month));
}

/**
 * Payroll is conventionally released on the 28th. If that date has already
 * passed, roll forward to the next month.
 */
export function scheduledRunDate(month: string, from = todayISO()) {
  const normalized = normalizeDate(month) || `${from.slice(0, 7)}-01`;
  const baseMonth =
    normalized.slice(0, 7) >= from.slice(0, 7)
      ? normalized
      : `${from.slice(0, 7)}-01`;
  const candidate = `${baseMonth.slice(0, 7)}-28`;
  if (candidate >= from) return candidate;
  return `${nextMonthStartISO(baseMonth).slice(0, 7)}-28`;
}

export function daysUntil(date: string, from = todayISO()) {
  const target = new Date(`${normalizeDate(date)}T12:00:00Z`).getTime();
  const start = new Date(`${from}T12:00:00Z`).getTime();
  return Math.max(0, Math.round((target - start) / 86400000));
}

export function groupByStructure<T extends { structureId: number }>(rows: T[]) {
  const map = new Map<number, T[]>();
  for (const row of rows) {
    const list = map.get(row.structureId) ?? [];
    list.push(row);
    map.set(row.structureId, list);
  }
  return map;
}

export function aggregateBreakdown(lists: BreakdownItem[][]) {
  const map = new Map<string, BreakdownItem>();
  for (const list of lists) {
    for (const item of list) {
      const key = `${item.type}:${item.name}`;
      const existing = map.get(key);
      if (existing) existing.amount += item.amount;
      else map.set(key, { ...item });
    }
  }
  return [...map.values()];
}

export function componentRule(calcType: string, amount: number) {
  return calcType === "percent" ? `${amount}% of base` : "Fixed monthly";
}

export function queryString(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

export function queryPage(value: string | string[] | undefined) {
  const page = Number(queryString(value));
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}

const ones = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const tens = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function belowThousand(value: number): string {
  if (value <= 0) return "";
  if (value < 20) return ones[value];
  if (value < 100) {
    const remainder = value % 10;
    return `${tens[Math.floor(value / 10)]}${remainder ? ` ${ones[remainder]}` : ""}`;
  }
  const remainder = value % 100;
  return `${ones[Math.floor(value / 100)]} Hundred${remainder ? ` ${belowThousand(remainder)}` : ""}`;
}

export function amountInWords(value: number) {
  let amount = Math.round(Math.abs(value));
  if (!amount) return "Rupees Zero Only";

  const parts: string[] = [];
  const crore = Math.floor(amount / 10000000);
  amount %= 10000000;
  const lakh = Math.floor(amount / 100000);
  amount %= 100000;
  const thousand = Math.floor(amount / 1000);
  amount %= 1000;

  if (crore) parts.push(`${belowThousand(crore)} Crore`);
  if (lakh) parts.push(`${belowThousand(lakh)} Lakh`);
  if (thousand) parts.push(`${belowThousand(thousand)} Thousand`);
  if (amount) parts.push(belowThousand(amount));

  return `Rupees ${parts.join(" ")} Only`;
}
