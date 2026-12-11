import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, payslips, payrollRuns } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatINR, monthName } from "@/lib/utils";
import { listPayrollRuns } from "@/components/payroll/queries";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Payroll payslips" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }

export default async function PayrollPayslipsPage(props: { searchParams: SearchParams }) {
  await requireHr();
  const [runs, search] = await Promise.all([listPayrollRuns(), props.searchParams]);
  const runId = Number(one(search.run));
  const selectedRun = Number.isInteger(runId) && runId > 0 ? runs.find((run) => run.id === runId) : null;
  const slips = selectedRun ? await db.select({
    id: payslips.id, firstName: employees.firstName, lastName: employees.lastName, code: employees.code,
    month: payrollRuns.month, gross: payslips.gross, deductions: payslips.deductions, net: payslips.net, status: payslips.status,
  }).from(payslips).innerJoin(employees, eq(payslips.employeeId, employees.id)).innerJoin(payrollRuns, eq(payslips.runId, payrollRuns.id)).where(eq(payslips.runId, selectedRun.id)).orderBy(employees.firstName, employees.lastName) : await db.select({
    id: payslips.id, firstName: employees.firstName, lastName: employees.lastName, code: employees.code,
    month: payrollRuns.month, gross: payslips.gross, deductions: payslips.deductions, net: payslips.net, status: payslips.status,
  }).from(payslips).innerJoin(employees, eq(payslips.employeeId, employees.id)).innerJoin(payrollRuns, eq(payslips.runId, payrollRuns.id)).orderBy(payrollRuns.month, employees.firstName);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payroll · Payslips" title="Payslip register" description={selectedRun ? `${selectedRun.name} · ${monthName(selectedRun.month)}` : "Employee payslips across all payroll cycles."} actions={<Link href="/payroll/history" className={buttonClass("ghost", "md")}>Payroll history</Link>} />
      <div className="flex flex-wrap gap-2">{runs.map((run) => <Link key={run.id} href={`/payroll/payslips?run=${run.id}`} className={buttonClass(selectedRun?.id === run.id ? "primary" : "secondary", "sm")}>{monthName(run.month)}</Link>)}{selectedRun ? <Link href="/payroll/payslips" className={buttonClass("ghost", "sm")}>All runs</Link> : null}</div>
      <Card>
        {!slips.length ? <EmptyState icon="receipt_long" title="No payslips yet" description="Generated employee statements will be listed here." /> : (
          <TableWrap>
            <THead><TH>Employee</TH><TH>Pay period</TH><TH>Gross</TH><TH>Deductions</TH><TH>Net pay</TH><TH>Status</TH><TH /></THead>
            <TBody>{slips.map((slip) => <TR key={slip.id}><TD><span className="font-semibold">{slip.firstName} {slip.lastName}</span><span className="block text-xs text-on-surface-variant">{slip.code}</span></TD><TD>{monthName(slip.month)}</TD><TD>{formatINR(slip.gross)}</TD><TD>{formatINR(slip.deductions)}</TD><TD className="font-bold">{formatINR(slip.net)}</TD><TD><StatusBadge status={slip.status} /></TD><TD><Link href={`/payroll/payslips/${slip.id}`} className="text-xs font-bold text-primary hover:underline">Open</Link></TD></TR>)}</TBody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
