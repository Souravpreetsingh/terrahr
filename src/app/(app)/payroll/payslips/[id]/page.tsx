import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees, payslips, payrollRuns } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { PrintButton } from "@/components/payroll/print-button";
import { PayslipSheet } from "@/components/payroll/payslip-sheet";

export const metadata: Metadata = { title: "Payslip details" };
export default async function PayrollPayslipDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const rows = await db.select({
    baseSalary: payslips.baseSalary, gross: payslips.gross, deductions: payslips.deductions,
    net: payslips.net, breakdown: payslips.breakdown, status: payslips.status, paidOn: payslips.paidOn,
    firstName: employees.firstName, lastName: employees.lastName, code: employees.code, jobTitle: employees.jobTitle,
    department: departments.name, month: payrollRuns.month, name: payrollRuns.name,
  }).from(payslips).innerJoin(employees, eq(payslips.employeeId, employees.id))
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .innerJoin(payrollRuns, eq(payslips.runId, payrollRuns.id))
    .where(eq(payslips.id, id)).limit(1);
  const slip = rows[0];
  if (!slip) notFound();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payroll · Statement" title={`${slip.firstName} ${slip.lastName}`} description="Confidential payroll statement with salary breakdown and payment status." actions={<><Link href="/payroll/payslips" className={buttonClass("ghost", "md")}>Back to payslips</Link><PrintButton /></>} />
      <PayslipSheet payslip={{ baseSalary: slip.baseSalary, gross: slip.gross, deductions: slip.deductions, net: slip.net, breakdown: slip.breakdown, status: slip.status, paidOn: slip.paidOn }} employee={{ firstName: slip.firstName, lastName: slip.lastName, code: slip.code, jobTitle: slip.jobTitle }} department={slip.department} run={{ month: slip.month, name: slip.name }} />
    </div>
  );
}
