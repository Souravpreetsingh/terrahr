import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { employeeSalaries, employees, payslips } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatINR, monthName } from "@/lib/utils";
import { getPayrollRun, listPayrollRuns } from "@/components/payroll/queries";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { generatePayslipsAction, submitPayrollAction, createPayrollRunAction } from "@/lib/actions/payroll";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Process payroll" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

const errorMessages: Record<string, string> = {
  "duplicate-month": "A payroll run already exists for that month.",
  "not-found": "That payroll run could not be found.",
  locked: "This run is no longer a draft and cannot be changed here.",
  "no-salaries": "No active employee salary records are ready for this run.",
  "no-payslips": "Generate payslips before submitting the run for review.",
};

export default async function PayrollProcessingPage(props: { searchParams: SearchParams }) {
  await requireHr();
  const search = await props.searchParams;
  const runs = await listPayrollRuns();
  const requestedId = Number(one(search.run));
  const selectedRun = Number.isInteger(requestedId) && requestedId > 0
    ? await getPayrollRun(requestedId)
    : null;
  const run = selectedRun ?? runs.find((item) => item.status === "draft") ?? null;
  const slipRows = run
    ? await db
        .select({
          id: payslips.id,
          employeeId: payslips.employeeId,
          firstName: employees.firstName,
          lastName: employees.lastName,
          code: employees.code,
          baseSalary: payslips.baseSalary,
          gross: payslips.gross,
          deductions: payslips.deductions,
          net: payslips.net,
          status: payslips.status,
        })
        .from(payslips)
        .innerJoin(employees, eq(payslips.employeeId, employees.id))
        .where(eq(payslips.runId, run.id))
        .orderBy(employees.firstName, employees.lastName)
    : [];
  const salaryCount = await db
    .select({ value: count() })
    .from(employeeSalaries)
    .innerJoin(employees, eq(employeeSalaries.employeeId, employees.id))
    .where(
      and(
        eq(employeeSalaries.isActive, true),
        inArray(employees.status, ["active", "probation"]),
      ),
    );
  const isDraft = run?.status === "draft";
  const error = one(search.error);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Payroll · Processing"
        title="Process payroll"
        description="Generate a monthly salary sheet, inspect every payslip and submit the checked run for approval."
        actions={<Link href="/payroll" className={buttonClass("ghost", "md")}>Back to overview</Link>}
      />
      {errorMessages[error] ? <Alert tone="danger" title="Payroll action needs attention">{errorMessages[error]}</Alert> : null}
      {one(search.created) ? <Alert tone="success" title="Payroll run created">The monthly draft is ready to process.</Alert> : null}
      {one(search.generated) ? <Alert tone="success" title="Payslips generated">Review the totals below before submitting for approval.</Alert> : null}

      {!run ? (
        <Card>
          <EmptyState
            icon="calculate"
            title="No draft payroll run"
            description="Create the next monthly run to calculate payslips from active salary records."
            action={<form action={createPayrollRunAction}><Button type="submit"><Icon name="add_circle" />Create payroll run</Button></form>}
          />
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader
              title={run.name}
              subtitle={`${monthName(run.month)} · ${run.employeeCount} employees`}
              action={<StatusBadge status={run.status} />}
            />
            <CardBody className="space-y-5">
              {!isDraft ? (
                <Alert tone="info" title="This run is locked">
                  It has been submitted for review or finalized. You can inspect its payslips, but cannot regenerate them.
                </Alert>
              ) : null}
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  ["Active employees", String(salaryCount[0]?.value ?? 0)],
                  ["Gross", formatINR(run.totalGross)],
                  ["Deductions", formatINR(run.totalDeductions)],
                  ["Net payable", formatINR(run.totalNet)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-[12px] bg-surface-container-low p-4">
                    <p className="text-xs text-on-surface-variant">{label}</p>
                    <p className="mt-1 font-headline text-lg font-bold text-on-surface">{value}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {isDraft ? (
                  <>
                    <form action={generatePayslipsAction.bind(null, run.id)}>
                      <Button type="submit" variant="secondary">
                        <Icon name="refresh" />
                        {slipRows.length ? "Regenerate payslips" : "Generate payslips"}
                      </Button>
                    </form>
                    {slipRows.length ? (
                      <form action={submitPayrollAction.bind(null, run.id)}>
                        <Button type="submit"><Icon name="send" />Submit for review</Button>
                      </form>
                    ) : null}
                  </>
                ) : null}
                {slipRows.length ? <Link href={`/payroll/payslips?run=${run.id}`} className={buttonClass("ghost", "md")}>Open payslip register</Link> : null}
                {run.status === "in_review" ? <Link href="/payroll/review" className={buttonClass("primary", "md")}>Open approval queue</Link> : null}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Payslip preview" subtitle="Individual amounts included in this run" action={<Badge tone="neutral">{slipRows.length} payslips</Badge>} />
            <TableWrap>
              <THead><TH>Employee</TH><TH>Base salary</TH><TH>Gross</TH><TH>Deductions</TH><TH>Net pay</TH><TH>Status</TH></THead>
              <TBody>
                {!slipRows.length ? <TableEmpty colSpan={6}>Generate payslips to preview this payroll run.</TableEmpty> : slipRows.map((slip) => (
                  <TR key={slip.id}>
                    <TD><Link className="font-semibold text-primary hover:underline" href={`/payroll/payslips/${slip.id}`}>{slip.firstName} {slip.lastName}</Link><span className="block text-xs text-on-surface-variant">{slip.code}</span></TD>
                    <TD>{formatINR(slip.baseSalary)}</TD><TD>{formatINR(slip.gross)}</TD><TD>{formatINR(slip.deductions)}</TD><TD className="font-bold">{formatINR(slip.net)}</TD><TD><StatusBadge status={slip.status} /></TD>
                  </TR>
                ))}
              </TBody>
            </TableWrap>
          </Card>
        </>
      )}
    </div>
  );
}
