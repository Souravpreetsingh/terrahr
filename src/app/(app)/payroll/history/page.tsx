import type { Metadata } from "next";
import Link from "next/link";
import { listPayrollRuns } from "@/components/payroll/queries";
import { markPayrollPaidAction } from "@/lib/actions/payroll";
import { requireHr } from "@/lib/auth";
import { formatDate, formatINR, monthName } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Payroll history" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }

export default async function PayrollHistoryPage(props: { searchParams: SearchParams }) {
  await requireHr();
  const [runs, search] = await Promise.all([listPayrollRuns(), props.searchParams]);
  const selected = Number(one(search.run));
  const selectedRun = Number.isInteger(selected) && selected > 0 ? runs.find((run) => run.id === selected) : null;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payroll · Records" title="Payroll history" description="Review every payroll cycle and record payout once the bank transfer has completed." actions={<Link href="/payroll/processing" className={buttonClass("primary", "md")}><Icon name="calculate" />Process a run</Link>} />
      {one(search.paid) ? <Alert tone="success" title="Payout recorded">The run and its payslips have been marked paid.</Alert> : null}
      {one(search.error) ? <Alert tone="danger" title="Could not record payout">Only an approved run can be marked as paid.</Alert> : null}
      {selectedRun ? <Card className="p-5"><p className="text-sm font-bold">{selectedRun.name}</p><p className="mt-1 text-xs text-on-surface-variant">{selectedRun.employeeCount} employees · Net payable {formatINR(selectedRun.totalNet)}</p></Card> : null}
      <Card>
        {!runs.length ? <EmptyState icon="history" title="No payroll history" description="Payroll runs appear here once they have been created." /> : (
          <TableWrap>
            <THead><TH>Pay period</TH><TH>Employees</TH><TH>Gross</TH><TH>Deductions</TH><TH>Net pay</TH><TH>Run date</TH><TH>Status</TH><TH>Actions</TH></THead>
            <TBody>{runs.map((run) => <TR key={run.id}>
              <TD><span className="font-semibold">{monthName(run.month)}</span><span className="block text-xs text-on-surface-variant">{run.name}</span></TD>
              <TD>{run.employeeCount}</TD><TD>{formatINR(run.totalGross)}</TD><TD>{formatINR(run.totalDeductions)}</TD><TD className="font-bold">{formatINR(run.totalNet)}</TD><TD>{run.runDate ? formatDate(run.runDate) : "—"}</TD><TD><StatusBadge status={run.status} /></TD>
              <TD><div className="flex flex-wrap items-center gap-2"><Link className="text-xs font-bold text-primary hover:underline" href={`/payroll/payslips?run=${run.id}`}>Payslips</Link>{run.status === "approved" ? <form action={markPayrollPaidAction.bind(null, run.id)}><Button type="submit" size="sm"><Icon name="payments" />Mark paid</Button></form> : null}</div></TD>
            </TR>)}</TBody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
