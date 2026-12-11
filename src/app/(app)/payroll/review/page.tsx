import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/lib/auth";
import { formatINR, monthName } from "@/lib/utils";
import { listPayrollRuns } from "@/components/payroll/queries";
import { approvePayrollAction, returnPayrollAction } from "@/lib/actions/payroll";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Payroll review" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }

export default async function PayrollReviewPage(props: { searchParams: SearchParams }) {
  await requireHr();
  const [runs, search] = await Promise.all([listPayrollRuns(), props.searchParams]);
  const reviewRuns = runs.filter((run) => run.status === "in_review");
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payroll · Approval" title="Payroll review" description="Verify submitted totals and either approve the run or return it to draft for corrections." actions={<Link href="/payroll" className={buttonClass("ghost", "md")}>Back to overview</Link>} />
      {one(search.approved) ? <Alert tone="success" title="Payroll approved">The approved run is ready for payout.</Alert> : null}
      {one(search.returned) ? <Alert tone="success" title="Run returned">The run is back in draft for updates.</Alert> : null}
      {one(search.error) ? <Alert tone="danger" title="Could not update payroll">The requested review action could not be completed. Refresh and check the run status.</Alert> : null}
      {!reviewRuns.length ? (
        <Card><EmptyState icon="fact_check" title="Nothing awaiting approval" description="Submitted payroll runs will appear here with their totals and payslip counts." action={<Link href="/payroll/processing" className={buttonClass("secondary", "md")}>Go to processing</Link>} /></Card>
      ) : reviewRuns.map((run) => (
        <Card key={run.id}>
          <CardHeader title={run.name} subtitle={`${monthName(run.month)} · ${run.employeeCount} employees`} action={<StatusBadge status={run.status} />} />
          <CardBody className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              {[["Employees", String(run.employeeCount)], ["Gross", formatINR(run.totalGross)], ["Deductions", formatINR(run.totalDeductions)], ["Net payable", formatINR(run.totalNet)]].map(([label, value]) => <div key={label} className="rounded-[12px] bg-surface-container-low p-4"><p className="text-xs text-on-surface-variant">{label}</p><p className="mt-1 font-headline text-lg font-bold">{value}</p></div>)}
            </div>
            <p className="text-sm text-on-surface-variant">Submitted by {run.processedByFirst ? `${run.processedByFirst} ${run.processedByLast ?? ""}`.trim() : "HR"}{run.runDate ? ` · run date ${run.runDate}` : ""}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/payroll/payslips?run=${run.id}`} className={buttonClass("secondary", "md")}><Icon name="receipt_long" />Review payslips</Link>
              <form action={approvePayrollAction.bind(null, run.id)}><Button type="submit"><Icon name="check_circle" />Approve run</Button></form>
              <form action={returnPayrollAction.bind(null, run.id)}><Button type="submit" variant="danger"><Icon name="undo" />Return to draft</Button></form>
            </div>
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
