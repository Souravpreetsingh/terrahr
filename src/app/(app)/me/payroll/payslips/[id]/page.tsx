import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { departments, employees, payrollRuns, payslips } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { PrintButton } from "@/components/payroll/print-button";
import { PayslipSheet } from "@/components/payroll/payslip-sheet";

export default async function MyPayslipDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireEmployee();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const rows = await db
    .select({
      baseSalary: payslips.baseSalary,
      gross: payslips.gross,
      deductions: payslips.deductions,
      net: payslips.net,
      breakdown: payslips.breakdown,
      status: payslips.status,
      paidOn: payslips.paidOn,
      runMonth: payrollRuns.month,
      runName: payrollRuns.name,
      firstName: employees.firstName,
      lastName: employees.lastName,
      code: employees.code,
      jobTitle: employees.jobTitle,
      department: departments.name,
    })
    .from(payslips)
    .innerJoin(payrollRuns, eq(payslips.runId, payrollRuns.id))
    .innerJoin(employees, eq(payslips.employeeId, employees.id))
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(and(eq(payslips.id, id), eq(payslips.employeeId, user.employeeId)))
    .limit(1);
  const slip = rows[0];
  if (!slip) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My payroll · Payslip"
        title="Payslip"
        description="A confidential statement of your pay for this period."
        actions={
          <>
            <Link href="/me/payroll" className={buttonClass("ghost", "md")}>Back to payroll</Link>
            <PrintButton />
          </>
        }
      />
      <PayslipSheet
        payslip={{
          baseSalary: slip.baseSalary,
          gross: slip.gross,
          deductions: slip.deductions,
          net: slip.net,
          breakdown: slip.breakdown,
          status: slip.status,
          paidOn: slip.paidOn,
        }}
        employee={{
          firstName: slip.firstName,
          lastName: slip.lastName,
          code: slip.code,
          jobTitle: slip.jobTitle,
        }}
        department={slip.department}
        run={{ month: slip.runMonth, name: slip.runName }}
      />
    </div>
  );
}
