import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payslips, payrollRuns } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { formatINR, monthName } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function MyPayrollPage() {
  const user = await requireEmployee();
  const slips = await db
    .select({
      id: payslips.id,
      month: payrollRuns.month,
      name: payrollRuns.name,
      gross: payslips.gross,
      deductions: payslips.deductions,
      net: payslips.net,
      status: payslips.status,
    })
    .from(payslips)
    .innerJoin(payrollRuns, eq(payslips.runId, payrollRuns.id))
    .where(eq(payslips.employeeId, user.employeeId))
    .orderBy(desc(payrollRuns.month))
    .limit(12);
  const latest = slips[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self service · Money"
        title="My payroll"
        description="Review your recent payslips and take-home pay."
      />
      {latest ? (
        <Card>
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-on-surface-variant">Latest pay period</p>
              <p className="mt-1 text-sm font-bold">{monthName(latest.month)}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Net pay</p>
              <p className="mt-1 font-headline text-2xl font-bold text-primary">{formatINR(latest.net)}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Payslip status</p>
              <div className="mt-1"><Badge tone="neutral">{latest.status}</Badge></div>
            </div>
          </CardBody>
        </Card>
      ) : null}
      <Card>
        <CardHeader title="Payslips" subtitle="Your latest payroll statements" />
        <CardBody>
          {slips.length ? (
            <ul className="divide-y divide-outline-variant/20">
              {slips.map((slip) => (
                <li key={slip.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold">{monthName(slip.month)}</p>
                    <p className="text-xs text-on-surface-variant">Gross {formatINR(slip.gross)} · Deductions {formatINR(slip.deductions)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold">{formatINR(slip.net)}</span>
                    <Badge tone="neutral">{slip.status}</Badge>
                    <Link href={`/me/payroll/payslips/${slip.id}`} className="text-sm font-semibold text-primary hover:underline">View</Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-on-surface-variant">Payslips will appear here after payroll is processed.</p>}
        </CardBody>
      </Card>
    </div>
  );
}
