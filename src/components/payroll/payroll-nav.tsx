"use client";

import { usePathname } from "next/navigation";
import { Tabs } from "@/components/ui/tabs";

const hrItems = [
  { label: "Overview", href: "/payroll", value: "/payroll" },
  { label: "Processing", href: "/payroll/processing", value: "/payroll/processing" },
  { label: "Review", href: "/payroll/review", value: "/payroll/review" },
  { label: "History", href: "/payroll/history", value: "/payroll/history" },
  { label: "Payslips", href: "/payroll/payslips", value: "/payroll/payslips" },
  { label: "Salaries", href: "/payroll/salaries", value: "/payroll/salaries" },
  { label: "Structures", href: "/payroll/structures", value: "/payroll/structures" },
];

const meItems = [
  { label: "Overview", href: "/me/payroll", value: "/me/payroll" },
  { label: "My payslips", href: "/me/payroll/payslips", value: "/me/payroll/payslips" },
  { label: "Salary information", href: "/me/payroll/salary", value: "/me/payroll/salary" },
];

export function PayrollNav({ scope = "hr" }: { scope?: "hr" | "me" }) {
  const pathname = usePathname();
  const items = scope === "hr" ? hrItems : meItems;

  if (scope === "hr" && /^\/payroll\/(payslips|salaries|structures)\/[^/]+$/.test(pathname)) {
    return null;
  }
  if (scope === "me" && /^\/me\/payroll\/payslips\/[^/]+$/.test(pathname)) {
    return null;
  }

  const active =
    [...items]
      .sort((a, b) => b.href.length - a.href.length)
      .find(
        (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
      )?.value ?? items[0].value;

  return <Tabs items={items} active={active} />;
}
