import type { Metadata } from "next";
import Link from "next/link";
import { listEmployeeSalaries } from "@/components/payroll/queries";
import { requireHr } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClass } from "@/components/ui/button";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Salary records" };
export default async function PayrollSalariesPage() {
  await requireHr();
  const salaries = await listEmployeeSalaries();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payroll · Salaries" title="Salary records" description="Active employee base salaries, assigned structures and effective dates." actions={<Link href="/payroll/structures" className={buttonClass("secondary", "md")}>Salary structures</Link>} />
      <Card>
        {!salaries.length ? <EmptyState icon="account_balance_wallet" title="No active salary records" description="Assign a salary structure and base salary to an active employee before running payroll." /> : (
          <TableWrap><THead><TH>Employee</TH><TH>Department</TH><TH>Structure</TH><TH>Base salary</TH><TH>Effective from</TH><TH>Status</TH><TH /></THead><TBody>
            {salaries.map((salary) => <TR key={salary.employeeId}><TD><span className="font-semibold">{salary.firstName} {salary.lastName}</span><span className="block text-xs text-on-surface-variant">{salary.code} · {salary.jobTitle}</span></TD><TD>{salary.department ?? "Unassigned"}</TD><TD>{salary.structureName}</TD><TD className="font-bold">{formatINR(salary.baseSalary)}</TD><TD>{formatDate(salary.effectiveFrom)}</TD><TD>{salary.status}</TD><TD><Link href={`/payroll/salaries/${salary.employeeId}`} className="text-xs font-bold text-primary hover:underline">Edit</Link></TD></TR>)}
          </TBody></TableWrap>
        )}
      </Card>
    </div>
  );
}
