import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  departments,
  employees,
  payslips,
} from "@/db/schema";
import { requireHr } from "@/lib/auth";
import {
  formatDate,
  formatINR,
  monthName,
  pct,
  relativeTime,
  todayISO,
} from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/ui/empty-state";
import {
  TableEmpty,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/table";
import { listPayrollRuns } from "@/components/payroll/queries";
import {
  daysUntil,
  monthShortLabel,
  payPeriodLabel,
  payrollMonthLabel,
  scheduledRunDate,
} from "@/components/payroll/utils";
import { createPayrollRunAction } from "@/lib/actions/payroll";

export const metadata: Metadata = { title: "Payroll overview" };

export default async function PayrollDashboardPage() {
  await requireHr();
  const today = todayISO();

  const runs = await listPayrollRuns();

  const activeRun =
    runs.find((run) => run.status === "draft" || run.status === "in_review") ?? null;
  const latestPaid = runs.find((run) => run.status === "paid") ?? null;
  const latestWithPayslips = runs.find((run) => run.employeeCount > 0) ?? null;
  const costRun =
    activeRun && activeRun.totalGross > 0 ? activeRun : latestWithPayslips;
  const breakdownRunId =
    activeRun && activeRun.employeeCount > 0 ? activeRun.id : latestWithPayslips?.id ?? null;

  const currentSlipRows = activeRun
    ? await db
        .select({ status: payslips.status, value: count() })
        .from(payslips)
        .where(eq(payslips.runId, activeRun.id))
        .groupBy(payslips.status)
    : [];

  const [departmentRows, activityRows] = await Promise.all([
    breakdownRunId
      ? db
          .select({
            department: departments.name,
            color: departments.color,
            headcount: count(payslips.id),
            gross: sum(payslips.gross),
            net: sum(payslips.net),
          })
          .from(payslips)
          .innerJoin(employees, eq(payslips.employeeId, employees.id))
          .leftJoin(departments, eq(employees.departmentId, departments.id))
          .where(eq(payslips.runId, breakdownRunId))
          .groupBy(departments.id, departments.name, departments.color)
      : Promise.resolve([]),
    db
      .select({
        id: activities.id,
        message: activities.message,
        createdAt: activities.createdAt,
      })
      .from(activities)
      .where(eq(activities.type, "payroll"))
      .orderBy(desc(activities.createdAt))
      .limit(5),
  ]);

  const pendingRuns = runs.filter((run) => run.status === "in_review");
  const pendingEmployees = pendingRuns.reduce(
    (total, run) => total + run.employeeCount,
    0,
  );
  const generatedCount = currentSlipRows
    .filter((row) => row.status === "generated")
    .reduce((total, row) => total + Number(row.value), 0);
  const paidSlipCount = currentSlipRows
    .filter((row) => row.status === "paid")
    .reduce((total, row) => total + Number(row.value), 0);
  const currentSlipCount = generatedCount + paidSlipCount;

  const nextRunDate = scheduledRunDate(
    activeRun?.month ?? runs[0]?.month ?? `${today.slice(0, 7)}-01`,
    today,
  );
  const daysToNextRun = daysUntil(nextRunDate, today);

  const trend = runs
    .filter((run) => run.totalGross > 0)
    .slice(0, 6)
    .reverse();
  const maxTrend = Math.max(...trend.map((run) => run.totalGross), 1);

  const departmentTotal = departmentRows.reduce(
    (total, row) => total + Number(row.net ?? 0),
    0,
  );
  const sortedDepartments = [...departmentRows].sort(
    (a, b) => Number(b.net ?? 0) - Number(a.net ?? 0),
  );

  const statusCounts = [
    { status: "draft", label: "Draft", tone: "info" as const },
    { status: "in_review", label: "In review", tone: "warning" as const },
    { status: "approved", label: "Approved", tone: "success" as const },
    { status: "paid", label: "Paid", tone: "neutral" as const },
  ].map((entry) => ({
    ...entry,
    value: runs.filter((run) => run.status === entry.status).length,
  }));

  const recentRuns = runs.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Payroll · ${monthName(today)}`}
        title="Payroll overview"
        description="A calm view of the current cycle, monthly commitments and the runs that still need a human decision."
        actions={
          <>
            <Link href="/payroll/history" className={buttonClass("ghost", "md")}>
              <Icon name="history" className="!text-[18px]" />
              History
            </Link>
            <Link href="/payroll/salaries" className={buttonClass("secondary", "md")}>
              <Icon name="account_balance_wallet" className="!text-[18px]" />
              Salary records
            </Link>
            <Link href="/payroll/processing" className={buttonClass("primary", "md")}>
              <Icon name="play_circle" className="!text-[18px]" />
              Process payroll
            </Link>
          </>
        }
      />

      <section className="rounded-lg bg-surface-container-low p-4 soft-shadow sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-fixed/50 text-primary">
              <Icon name="bolt" filled />
            </span>
            <h2 className="font-headline text-lg font-bold text-on-surface">Quick actions</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/payroll/processing" className={buttonClass("primary", "sm")}>
              <Icon name="calculate" className="!text-[17px]" />
              Process run
            </Link>
            <Link href="/payroll/review" className={buttonClass("secondary", "sm")}>
              <Icon name="fact_check" className="!text-[17px]" />
              Review approvals
            </Link>
            <Link href="/payroll/history" className={buttonClass("secondary", "sm")}>
              <Icon name="history" className="!text-[17px]" />
              Payroll history
            </Link>
            <Link href="/payroll/payslips" className={buttonClass("secondary", "sm")}>
              <Icon name="receipt_long" className="!text-[17px]" />
              Payslips
            </Link>
            <Link href="/payroll/salaries" className={buttonClass("secondary", "sm")}>
              <Icon name="badge" className="!text-[17px]" />
              Salaries
            </Link>
            <Link href="/payroll/structures" className={buttonClass("ghost", "sm")}>
              <Icon name="tune" className="!text-[17px]" />
              Structures
            </Link>
          </div>
        </div>
      </section>

      {runs.length === 0 ? (
        <Card>
          <EmptyState
            icon="payments"
            title="No payroll runs yet"
            description="Create the first monthly run to start generating payslips from salary records."
            action={
              <form action={createPayrollRunAction}>
                <button type="submit" className={buttonClass("primary", "md")}>
                  <Icon name="add_circle" className="!text-[18px]" />
                  Create payroll run
                </button>
              </form>
            }
          />
        </Card>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <div className="flex flex-col gap-5 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Current cycle
                    </p>
                    <h2 className="mt-1 font-headline text-2xl font-bold text-on-surface">
                      {activeRun ? payrollMonthLabel(activeRun.month) : "All cycles settled"}
                    </h2>
                    <p className="mt-0.5 text-sm text-on-surface-variant">
                      {activeRun
                        ? `${payPeriodLabel(activeRun.month)} · ${activeRun.name}`
                        : "There is no draft or in-review run right now."}
                    </p>
                  </div>
                  {activeRun ? (
                    <StatusBadge status={activeRun.status} />
                  ) : (
                    <Badge tone="success" dot>
                      Up to date
                    </Badge>
                  )}
                </div>

                {activeRun ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-[12px] bg-surface-container-low p-4">
                        <p className="text-[11px] font-semibold text-on-surface-variant">
                          Employees
                        </p>
                        <p className="mt-1 font-headline text-2xl font-bold text-on-surface">
                          {activeRun.employeeCount}
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          {activeRun.status === "draft" ? "In this draft run" : "Submitted for review"}
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-surface-container-low p-4">
                        <p className="text-[11px] font-semibold text-on-surface-variant">
                          Gross payroll
                        </p>
                        <p className="mt-1 font-headline text-2xl font-bold text-on-surface">
                          {formatINR(activeRun.totalGross)}
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          {formatINR(activeRun.totalDeductions)} deductions
                        </p>
                      </div>
                      <div className="rounded-[12px] bg-primary-fixed/40 p-4">
                        <p className="text-[11px] font-semibold text-on-primary-fixed-variant">
                          Net payable
                        </p>
                        <p className="mt-1 font-headline text-2xl font-bold text-primary">
                          {formatINR(activeRun.totalNet)}
                        </p>
                        <p className="text-[11px] text-on-surface-variant">
                          {activeRun.employeeCount
                            ? `${pct(activeRun.totalDeductions, activeRun.totalGross)}% deductions`
                            : "Awaiting payslips"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-on-surface-variant">
                          Payslips generated
                        </span>
                        <span className="font-bold text-primary">
                          {currentSlipCount} / {activeRun.employeeCount || "—"}
                        </span>
                      </div>
                      <Progress
                        value={pct(currentSlipCount, activeRun.employeeCount || currentSlipCount || 1)}
                        className="h-2.5"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {activeRun.status === "draft" ? (
                        <>
                          <Link
                            href={`/payroll/processing?run=${activeRun.id}`}
                            className={buttonClass("primary", "md")}
                          >
                            <Icon name="calculate" className="!text-[18px]" />
                            {currentSlipCount > 0 ? "Continue processing" : "Generate payslips"}
                          </Link>
                          <Link
                            href={`/payroll/payslips?run=${activeRun.id}`}
                            className={buttonClass("secondary", "md")}
                          >
                            <Icon name="receipt_long" className="!text-[18px]" />
                            Preview payslips
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link href="/payroll/review" className={buttonClass("primary", "md")}>
                            <Icon name="fact_check" className="!text-[18px]" />
                            Review &amp; approve
                          </Link>
                          <Link
                            href={`/payroll/payslips?run=${activeRun.id}`}
                            className={buttonClass("secondary", "md")}
                          >
                            <Icon name="receipt_long" className="!text-[18px]" />
                            View payslips
                          </Link>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-4 rounded-[12px] bg-surface-container-low p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-headline text-base font-bold text-on-surface">
                        Start the next monthly cycle
                      </p>
                      <p className="mt-0.5 text-xs text-on-surface-variant">
                        The next draft is created from the latest run month and validated
                        against duplicates.
                      </p>
                    </div>
                    <form action={createPayrollRunAction}>
                      <button type="submit" className={buttonClass("primary", "md")}>
                        <Icon name="add_circle" className="!text-[18px]" />
                        Create next run
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </Card>

            <Card className="bg-surface-container-low">
              <div className="flex h-full flex-col justify-between gap-5 p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-tertiary">
                      Next run date
                    </p>
                    <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-tertiary-fixed text-on-tertiary-fixed-variant">
                      <Icon name="event" className="!text-[19px]" />
                    </span>
                  </div>
                  <h2 className="mt-3 font-headline text-2xl font-bold text-on-surface">
                    {formatDate(nextRunDate)}
                  </h2>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-tertiary-fixed/70 px-3 py-1 text-xs font-bold text-on-tertiary-fixed-variant">
                    <Icon name="schedule" className="!text-[15px]" />
                    {daysToNextRun === 0
                      ? "Scheduled today"
                      : `${daysToNextRun} ${daysToNextRun === 1 ? "day" : "days"} remaining`}
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">
                    {activeRun
                      ? `${activeRun.name} is ${activeRun.status === "draft" ? "still a draft" : "awaiting approval"}. Complete the checks before the payout date.`
                      : "No active cycle. Create the next run when salary records are ready."}
                  </p>
                </div>
                <div className="space-y-2.5 border-t border-outline-variant/30 pt-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Latest paid cycle</span>
                    <span className="font-bold text-on-surface">
                      {latestPaid ? payrollMonthLabel(latestPaid.month) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Runs on record</span>
                    <span className="font-bold text-on-surface">{runs.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-on-surface-variant">Awaiting approval</span>
                    <span className="font-bold text-tertiary">
                      {pendingRuns.length} {pendingRuns.length === 1 ? "run" : "runs"}
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total payroll cost"
              value={formatINR(costRun?.totalGross ?? 0)}
              icon="payments"
              caption={costRun ? payrollMonthLabel(costRun.month) : "No processed run yet"}
              trend={costRun ? `${formatINR(costRun.totalNet)} net` : undefined}
              trendTone="flat"
            />
            <StatCard
              label="Employees paid"
              value={latestPaid?.employeeCount ?? 0}
              icon="verified"
              caption={latestPaid ? `Latest: ${payrollMonthLabel(latestPaid.month)}` : "No paid cycle yet"}
              trend={latestPaid ? "Disbursed" : undefined}
            />
            <StatCard
              label="Pending approval"
              value={pendingRuns.length}
              icon="fact_check"
              tone="amber"
              caption={
                pendingRuns.length
                  ? `${pendingEmployees} employees awaiting sign-off`
                  : "Nothing waiting on you"
              }
              trend={pendingRuns.length ? "Action needed" : "Clear"}
              trendTone={pendingRuns.length ? "down" : "up"}
            />
            <StatCard
              label="Next run date"
              value={formatDate(nextRunDate)}
              icon="event"
              tone="cream"
              caption={activeRun ? payrollMonthLabel(activeRun.month) : "Next cycle"}
              trend={
                daysToNextRun === 0
                  ? "Today"
                  : `${daysToNextRun} ${daysToNextRun === 1 ? "day" : "days"}`
              }
              trendTone="flat"
            />
          </section>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader
                title="Monthly payroll trend"
                subtitle="Gross disbursement across recent processed cycles"
                action={
                  <Badge tone="neutral">
                    {trend.length} {trend.length === 1 ? "cycle" : "cycles"}
                  </Badge>
                }
              />
              <div className="p-6">
                {trend.length === 0 ? (
                  <p className="py-8 text-center text-sm text-on-surface-variant">
                    No processed cycles with totals yet.
                  </p>
                ) : (
                  <>
                    <div className="flex h-48 items-end gap-3 border-b border-outline-variant/30 px-1 pb-2 sm:gap-5">
                      {trend.map((run) => {
                        const height = Math.max(
                          6,
                          Math.round((run.totalGross / maxTrend) * 100),
                        );
                        const isLatest = run.id === trend[trend.length - 1]?.id;
                        return (
                          <div
                            key={run.id}
                            className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                          >
                            <span className="text-[10px] font-semibold text-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100">
                              {formatINR(run.totalGross, true)}
                            </span>
                            <div
                              className={
                                isLatest
                                  ? "w-full max-w-12 rounded-t-lg bg-primary shadow-sm"
                                  : "w-full max-w-12 rounded-t-lg bg-primary-fixed transition-colors group-hover:bg-primary-container"
                              }
                              style={{ height: `${height}%` }}
                            />
                            <span
                              className={
                                isLatest
                                  ? "text-xs font-bold text-primary"
                                  : "text-xs font-medium text-on-surface-variant"
                              }
                            >
                              {monthShortLabel(run.month)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-on-surface-variant">
                      <span>
                        Latest net:{" "}
                        <strong className="text-on-surface">
                          {formatINR(trend[trend.length - 1]?.totalNet ?? 0)}
                        </strong>
                      </span>
                      <span className="font-semibold text-primary">
                        {trend.length > 1
                          ? `${trend[trend.length - 1].totalGross >= trend[trend.length - 2].totalGross ? "+" : ""}${pct(
                              trend[trend.length - 1].totalGross - trend[trend.length - 2].totalGross,
                              trend[trend.length - 2].totalGross,
                            )}% vs previous`
                          : "First processed cycle"}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Run status"
                subtitle="Every payroll run on record"
                action={
                  <Link href="/payroll/history" className="text-xs font-bold text-primary hover:underline">
                    View all
                  </Link>
                }
              />
              <div className="space-y-3 p-6">
                {statusCounts.map((entry) => (
                  <div
                    key={entry.status}
                    className="flex items-center justify-between rounded-[10px] bg-surface-container-low p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Badge tone={entry.tone}>{entry.label}</Badge>
                      <span className="text-xs text-on-surface-variant">
                        {entry.status === "draft"
                          ? "Salary sheet in progress"
                          : entry.status === "in_review"
                            ? "Pending finance sign-off"
                            : entry.status === "approved"
                              ? "Ready for bank transfer"
                              : "Disbursed and settled"}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-on-surface">{entry.value}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Recent payroll runs"
              subtitle="The latest cycles and where each one stands"
              action={
                <Link href="/payroll/history" className={buttonClass("secondary", "sm")}>
                  Full history
                  <Icon name="arrow_forward" className="!text-[16px]" />
                </Link>
              }
            />
            <TableWrap className="mt-4">
              <THead>
                <TH>Month</TH>
                <TH>Employees</TH>
                <TH>Gross</TH>
                <TH>Deductions</TH>
                <TH>Net</TH>
                <TH>Status</TH>
                <TH>Processed by</TH>
                <TH aria-label="Actions" />
              </THead>
              <TBody>
                {recentRuns.length === 0 ? (
                  <TableEmpty colSpan={8}>No payroll runs yet.</TableEmpty>
                ) : (
                  recentRuns.map((run) => (
                    <TR key={run.id}>
                      <TD>
                        <Link
                          href={`/payroll/history?run=${run.id}`}
                          className="text-sm font-bold text-on-surface hover:text-primary"
                        >
                          {payrollMonthLabel(run.month)}
                        </Link>
                        <span className="block text-[11px] text-on-surface-variant">
                          {run.runDate ? `Run ${formatDate(run.runDate)}` : "Not processed yet"}
                        </span>
                      </TD>
                      <TD className="text-sm text-on-surface">{run.employeeCount}</TD>
                      <TD className="tabular text-sm text-on-surface">{formatINR(run.totalGross)}</TD>
                      <TD className="tabular text-sm text-on-surface-variant">
                        {formatINR(run.totalDeductions)}
                      </TD>
                      <TD className="tabular text-sm font-bold text-on-surface">
                        {formatINR(run.totalNet)}
                      </TD>
                      <TD>
                        <StatusBadge status={run.status} />
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-on-surface-variant">
                        {run.processedByFirst
                          ? `${run.processedByFirst} ${run.processedByLast ?? ""}`.trim()
                          : "—"}
                      </TD>
                      <TD>
                        {run.status === "draft" ? (
                          <Link
                            href={`/payroll/processing?run=${run.id}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                          >
                            Process
                            <Icon name="arrow_forward" className="!text-[15px]" />
                          </Link>
                        ) : run.status === "in_review" ? (
                          <Link
                            href="/payroll/review"
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                          >
                            Review
                            <Icon name="arrow_forward" className="!text-[15px]" />
                          </Link>
                        ) : (
                          <Link
                            href={`/payroll/payslips?run=${run.id}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                          >
                            Payslips
                            <Icon name="arrow_forward" className="!text-[15px]" />
                          </Link>
                        )}
                      </TD>
                    </TR>
                  ))
                )}
              </TBody>
            </TableWrap>
          </Card>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Card>
              <CardHeader
                title="Department cost breakdown"
                subtitle={
                  breakdownRunId
                    ? `Net pay by team · ${payrollMonthLabel(
                        runs.find((run) => run.id === breakdownRunId)?.month ?? "",
                      )}`
                    : "Net pay by team"
                }
                action={<Badge tone="neutral">{formatINR(departmentTotal)}</Badge>}
              />
              <div className="space-y-4 p-6">
                {sortedDepartments.length === 0 ? (
                  <p className="py-6 text-center text-sm text-on-surface-variant">
                    Generate payslips to see the department split.
                  </p>
                ) : (
                  sortedDepartments.map((row) => {
                    const net = Number(row.net ?? 0);
                    return (
                      <div key={row.department ?? "unassigned"}>
                        <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                          <span className="flex items-center gap-1.5 font-semibold text-on-surface">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: row.color ?? "#4a7c59" }}
                            />
                            {row.department ?? "Unassigned"}
                          </span>
                          <span className="text-on-surface-variant">
                            {row.headcount} {row.headcount === 1 ? "person" : "people"} ·{" "}
                            <span className="font-bold text-on-surface">{formatINR(net)}</span>
                          </span>
                        </div>
                        <Progress value={pct(net, departmentTotal)} className="h-1.5" />
                      </div>
                    );
                  })
                )}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Recent payroll activity"
                subtitle="What People & Operations has changed lately"
                action={
                  <span className="text-xs font-semibold text-on-surface-variant">
                    {activityRows.length} updates
                  </span>
                }
              />
              <div className="space-y-1 p-6 pt-4">
                {activityRows.length === 0 ? (
                  <p className="py-6 text-center text-sm text-on-surface-variant">
                    No payroll activity recorded yet.
                  </p>
                ) : (
                  activityRows.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 rounded-[10px] px-2 py-2.5 hover:bg-surface-container-low/60"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                        <Icon name="payments" className="!text-[17px]" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm leading-snug text-on-surface">{item.message}</p>
                        <p className="mt-0.5 text-[11px] text-on-surface-variant">
                          {relativeTime(item.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
