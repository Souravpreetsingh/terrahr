import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  attendance,
  expenseClaims,
  leaveBalances,
  leaveRequests,
  leaveTypes,
  payslips,
  payrollRuns,
  shiftAssignments,
  shifts,
  supportTickets,
  wfhRequests,
} from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { loadLiveFeed } from "@/lib/live-feed-data";
import { LiveFeed } from "@/components/realtime/live-feed";
import {
  formatDate,
  formatDateLong,
  formatINR,
  formatTime,
  minutesToHours,
  monthName,
  pct,
  relativeTime,
  statusTone,
  todayISO,
} from "@/lib/utils";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";

export const metadata: Metadata = { title: "My workspace" };

function shiftTime(value?: string | null) {
  if (!value) return "—";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date()),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

type TimelineItem = {
  id: string;
  title: string;
  meta: string;
  icon: string;
  tone: string;
  when: Date;
  href: string;
};

export default async function EmployeeDashboardPage() {
  const user = await requireUser();
  const today = todayISO();
  const year = new Date().getFullYear();

  const [
    shiftRows,
    todayRows,
    balances,
    recentLeave,
    recentWfh,
    recentExpenses,
    recentTickets,
    payslipRows,
  ] = await Promise.all([
    db
      .select({
        name: shifts.name,
        startTime: shifts.startTime,
        endTime: shifts.endTime,
        days: shifts.days,
        location: shifts.location,
        color: shifts.color,
      })
      .from(shiftAssignments)
      .innerJoin(shifts, eq(shiftAssignments.shiftId, shifts.id))
      .where(eq(shiftAssignments.employeeId, user.employeeId))
      .limit(1),
    db
      .select({
        id: attendance.id,
        clockIn: attendance.clockIn,
        clockOut: attendance.clockOut,
        status: attendance.status,
        workMinutes: attendance.workMinutes,
      })
      .from(attendance)
      .where(
        and(
          eq(attendance.employeeId, user.employeeId),
          eq(attendance.date, today),
        ),
      )
      .limit(1),
    db
      .select({
        id: leaveBalances.id,
        name: leaveTypes.name,
        color: leaveTypes.color,
        allocated: leaveBalances.allocated,
        used: leaveBalances.used,
        pending: leaveBalances.pending,
      })
      .from(leaveBalances)
      .innerJoin(leaveTypes, eq(leaveBalances.leaveTypeId, leaveTypes.id))
      .where(
        and(
          eq(leaveBalances.employeeId, user.employeeId),
          eq(leaveBalances.year, year),
        ),
      )
      .orderBy(leaveTypes.id),
    db
      .select({
        id: leaveRequests.id,
        type: leaveTypes.name,
        color: leaveTypes.color,
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        days: leaveRequests.days,
        status: leaveRequests.status,
        createdAt: leaveRequests.createdAt,
      })
      .from(leaveRequests)
      .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
      .where(eq(leaveRequests.employeeId, user.employeeId))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(4),
    db
      .select({
        id: wfhRequests.id,
        startDate: wfhRequests.startDate,
        endDate: wfhRequests.endDate,
        days: wfhRequests.days,
        status: wfhRequests.status,
        createdAt: wfhRequests.createdAt,
      })
      .from(wfhRequests)
      .where(eq(wfhRequests.employeeId, user.employeeId))
      .orderBy(desc(wfhRequests.createdAt))
      .limit(3),
    db
      .select({
        id: expenseClaims.id,
        title: expenseClaims.title,
        amount: expenseClaims.amount,
        status: expenseClaims.status,
        createdAt: expenseClaims.createdAt,
      })
      .from(expenseClaims)
      .where(eq(expenseClaims.employeeId, user.employeeId))
      .orderBy(desc(expenseClaims.createdAt))
      .limit(3),
    db
      .select({
        id: supportTickets.id,
        subject: supportTickets.subject,
        status: supportTickets.status,
        updatedAt: supportTickets.updatedAt,
        createdAt: supportTickets.createdAt,
      })
      .from(supportTickets)
      .where(eq(supportTickets.employeeId, user.employeeId))
      .orderBy(desc(supportTickets.updatedAt))
      .limit(3),
    db
      .select({
        id: payslips.id,
        net: payslips.net,
        gross: payslips.gross,
        deductions: payslips.deductions,
        status: payslips.status,
        paidOn: payslips.paidOn,
        month: payrollRuns.month,
        runName: payrollRuns.name,
      })
      .from(payslips)
      .innerJoin(payrollRuns, eq(payslips.runId, payrollRuns.id))
      .where(eq(payslips.employeeId, user.employeeId))
      .orderBy(desc(payrollRuns.month))
      .limit(1),
  ]);

  const liveFeed = await loadLiveFeed();

  const shift = shiftRows[0];
  const todayRecord = todayRows[0];
  const latestPayslip = payslipRows[0];
  const annual =
    balances.find((row) => row.name.toLowerCase().startsWith("annual")) ??
    balances[0];
  const sick = balances.find((row) => row.name.toLowerCase().startsWith("sick"));
  const casual = balances.find((row) => row.name.toLowerCase().startsWith("casual"));
  const usedDays = balances.reduce((total, row) => total + row.used, 0);
  const pendingDays = balances.reduce((total, row) => total + row.pending, 0);
  const remaining = (row?: (typeof balances)[number]) =>
    row ? Math.max(0, row.allocated - row.used - row.pending) : 0;

  const requests = [
    ...recentLeave.map((row) => ({
      key: `leave-${row.id}`,
      icon: "event_available",
      title: `${row.type} request`,
      meta: `${formatDate(row.startDate)} – ${formatDate(row.endDate)} · ${row.days} ${row.days === 1 ? "day" : "days"}`,
      status: row.status,
      href: `/me/leave/requests`,
      sort: row.createdAt.getTime(),
    })),
    ...recentWfh.map((row) => ({
      key: `wfh-${row.id}`,
      icon: "home_work",
      title: "Work from home",
      meta: `${formatDate(row.startDate)} – ${formatDate(row.endDate)} · ${row.days} ${row.days === 1 ? "day" : "days"}`,
      status: row.status,
      href: `/me/wfh/requests`,
      sort: row.createdAt.getTime(),
    })),
    ...recentExpenses.map((row) => ({
      key: `expense-${row.id}`,
      icon: "receipt_long",
      title: row.title,
      meta: `Expense claim · ${formatINR(row.amount)}`,
      status: row.status,
      href: `/me/expenses/claims`,
      sort: row.createdAt.getTime(),
    })),
    ...recentTickets.map((row) => ({
      key: `ticket-${row.id}`,
      icon: "support_agent",
      title: row.subject,
      meta: `Support ticket #TH-${String(row.id).padStart(4, "0")}`,
      status: row.status,
      href: `/me/support/tickets/${row.id}`,
      sort: row.updatedAt.getTime(),
    })),
  ]
    .sort((a, b) => b.sort - a.sort)
    .slice(0, 5);

  const timeline: TimelineItem[] = [];
  if (todayRecord?.clockIn) {
    timeline.push({
      id: "clock-in",
      title: "Clocked in",
      meta: `${shift?.location ?? "Office"} · ${shift?.name ?? "General"} shift`,
      icon: "schedule",
      tone: "success",
      when: todayRecord.clockIn,
      href: "/me/attendance",
    });
  }
  for (const row of recentLeave.slice(0, 2)) {
    timeline.push({
      id: `leave-${row.id}`,
      title: `${row.type} ${row.status === "pending" ? "requested" : row.status}`,
      meta: `${formatDate(row.startDate)} – ${formatDate(row.endDate)} · ${row.days} ${row.days === 1 ? "day" : "days"}`,
      icon: "event_available",
      tone: statusTone(row.status),
      when: row.createdAt,
      href: "/me/leave/requests",
    });
  }
  for (const row of recentWfh.slice(0, 1)) {
    timeline.push({
      id: `wfh-${row.id}`,
      title: `WFH ${row.status === "pending" ? "requested" : row.status}`,
      meta: `${formatDate(row.startDate)} · ${row.days} ${row.days === 1 ? "day" : "days"}`,
      icon: "home_work",
      tone: statusTone(row.status),
      when: row.createdAt,
      href: "/me/wfh/requests",
    });
  }
  for (const row of recentExpenses.slice(0, 1)) {
    timeline.push({
      id: `expense-${row.id}`,
      title: `Expense claim ${row.status}`,
      meta: `${row.title} · ${formatINR(row.amount)}`,
      icon: "receipt_long",
      tone: statusTone(row.status),
      when: row.createdAt,
      href: "/me/expenses/claims",
    });
  }
  if (latestPayslip) {
    timeline.push({
      id: `payslip-${latestPayslip.id}`,
      title: `${monthName(latestPayslip.month)} payslip`,
      meta: `Net pay ${formatINR(latestPayslip.net)}`,
      icon: "payments",
      tone: statusTone(latestPayslip.status),
      when: latestPayslip.paidOn
        ? new Date(`${latestPayslip.paidOn}T12:00:00Z`)
        : new Date(),
      href: `/me/payroll/payslips/${latestPayslip.id}`,
    });
  }
  timeline.sort((a, b) => b.when.getTime() - a.when.getTime());

  const clockedIn = Boolean(todayRecord?.clockIn);
  const clockedOut = Boolean(todayRecord?.clockOut);
  const onShift = clockedIn && !clockedOut;
  const workedMinutes = todayRecord
    ? todayRecord.clockOut && todayRecord.clockIn
      ? todayRecord.workMinutes
      : 0
    : 0;

  const quickActions = [
    {
      label: "Apply Leave",
      href: "/me/leave/apply",
      icon: "event_available",
      primary: true,
    },
    { label: "Apply WFH", href: "/me/wfh/apply", icon: "home_work" },
    {
      label: "View Payslip",
      href: latestPayslip
        ? `/me/payroll/payslips/${latestPayslip.id}`
        : "/me/payroll",
      icon: "receipt_long",
    },
    { label: "Raise Ticket", href: "/me/support/tickets/new", icon: "support_agent" },
    { label: "Raise Expense", href: "/me/expenses/new", icon: "payments" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatDateLong(today)}
        title={`${greeting()}, ${user.firstName}`}
        description={`${user.jobTitle} · ${user.department ?? "People & Operations"}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {quickActions.map((action) => (
              <Link
                key={action.label}
                href={action.href}
                className={buttonClass(
                  action.primary ? "primary" : "secondary",
                  "md",
                )}
              >
                <Icon name={action.icon} className="!text-[18px]" />
                {action.label}
              </Link>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-4">
          <CardHeader
            title="Today's attendance"
            subtitle={shift ? `${shift.name} shift · ${shift.location}` : "No shift assigned"}
            action={
              <Badge tone={onShift ? "success" : todayRecord ? "warning" : "neutral"} dot>
                {onShift
                  ? "On shift"
                  : clockedOut
                    ? "Day complete"
                    : todayRecord
                      ? "Clocked in"
                      : "Not started"}
              </Badge>
            }
          />
          <div className="space-y-4 p-6 pt-4">
            <div className="rounded-[12px] bg-surface-container-low p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-on-surface-variant">Shift hours</span>
                <span className="font-bold text-on-surface">
                  {shift ? `${shiftTime(shift.startTime)} – ${shiftTime(shift.endTime)}` : "Flexible"}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-outline-variant/20 pt-3 text-center">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
                    Clock in
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-on-surface">
                    {formatTime(todayRecord?.clockIn)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
                    Clock out
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-on-surface">
                    {formatTime(todayRecord?.clockOut)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
                    Total
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-primary">
                    {minutesToHours(workedMinutes)}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <span>{shift?.days ?? "Mon – Fri"}</span>
              <StatusBadge status={todayRecord?.status ?? "not_started"} />
            </div>

            <Link
              href="/me/attendance"
              className={buttonClass(
                onShift ? "primary" : "secondary",
                "lg",
                "w-full",
              )}
            >
              <Icon name={onShift ? "logout" : "schedule"} className="!text-[18px]" />
              {onShift ? "Clock out" : clockedOut ? "View today's record" : "Clock in"}
            </Link>
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Leave overview"
            subtitle={`${year} balance · ${usedDays} days used`}
            action={
              <Link href="/me/leave" className="text-xs font-bold text-primary hover:underline">
                View all
              </Link>
            }
          />
          <div className="space-y-4 p-6 pt-4">
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: "Annual", row: annual },
                { label: "Sick", row: sick },
                { label: "Casual", row: casual },
              ].map((item) => (
                <div key={item.label} className="rounded-[12px] bg-surface-container-low p-3 text-center">
                  <p className="font-headline text-2xl font-bold text-primary">
                    {remaining(item.row)}
                  </p>
                  <p className="text-[10px] font-semibold leading-tight text-on-surface-variant">
                    {item.label} leave
                  </p>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-on-surface">Annual leave used</span>
                <span className="text-on-surface-variant">
                  {annual ? `${annual.used} of ${annual.allocated} days` : "No allocation"}
                </span>
              </div>
              <Progress
                value={annual ? pct(annual.used, Math.max(annual.allocated, 1)) : 0}
                className="h-1.5"
              />
            </div>

            <div className="flex items-center justify-between rounded-[10px] bg-secondary-container/60 px-3 py-2 text-xs">
              <span className="font-semibold text-on-secondary-container">
                {pendingDays} pending approval
              </span>
              <Link
                href="/me/leave/requests"
                className="font-bold text-primary hover:underline"
              >
                Track
              </Link>
            </div>

            <div className="space-y-2">
              {recentLeave.slice(0, 2).map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-2 rounded-[10px] bg-surface-container-low px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-on-surface">{row.type}</p>
                    <p className="truncate text-[11px] text-on-surface-variant">
                      {formatDate(row.startDate)} – {formatDate(row.endDate)}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
              ))}
              {recentLeave.length === 0 ? (
                <p className="py-2 text-center text-xs text-on-surface-variant">
                  No leave requests yet.
                </p>
              ) : null}
            </div>
          </div>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader
            title="Recent payslip"
            subtitle={latestPayslip ? monthName(latestPayslip.month) : "No payslips yet"}
            action={latestPayslip ? <StatusBadge status={latestPayslip.status} /> : undefined}
          />
          <div className="space-y-4 p-6 pt-4">
            {latestPayslip ? (
              <>
                <div className="rounded-[12px] bg-primary-fixed/30 p-5 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-primary-fixed-variant/80">
                    Net salary
                  </p>
                  <p className="mt-1 font-headline text-4xl font-bold text-primary">
                    {formatINR(latestPayslip.net)}
                  </p>
                  <p className="mt-1 text-xs text-on-surface-variant">
                    {monthName(latestPayslip.month)} payroll period
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[10px] bg-surface-container-low p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
                      Gross
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-on-surface">
                      {formatINR(latestPayslip.gross)}
                    </p>
                  </div>
                  <div className="rounded-[10px] bg-surface-container-low p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-on-surface-variant">
                      Deductions
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-error">
                      −{formatINR(latestPayslip.deductions)}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-on-surface-variant">
                  {latestPayslip.paidOn
                    ? `Credited on ${formatDate(latestPayslip.paidOn)}`
                    : "Awaiting payroll approval and credit."}
                </p>
                <Link
                  href={`/me/payroll/payslips/${latestPayslip.id}`}
                  className={buttonClass("secondary", "md", "w-full")}
                >
                  <Icon name="visibility" className="!text-[18px]" />
                  View payslip
                </Link>
              </>
            ) : (
              <div className="rounded-[12px] bg-surface-container-low p-8 text-center text-sm text-on-surface-variant">
                Your first payslip will appear here after payroll runs.
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title="My requests"
            subtitle="Latest leave, WFH, expenses and support tickets"
            action={
              <Link href="/me/leave/requests" className="text-xs font-bold text-primary hover:underline">
                View all
              </Link>
            }
          />
          <div className="space-y-2 p-6 pt-4">
            {requests.map((request) => (
              <Link
                key={request.key}
                href={request.href}
                className="flex items-center gap-3 rounded-[12px] bg-surface-container-low px-4 py-3 transition-colors hover:bg-surface-container"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-surface-container-lowest text-primary">
                  <Icon name={request.icon} className="!text-[18px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-on-surface">{request.title}</p>
                  <p className="truncate text-[11px] text-on-surface-variant">{request.meta}</p>
                </div>
                <StatusBadge status={request.status} />
                <Icon name="chevron_right" className="!text-[18px] text-on-surface-variant" />
              </Link>
            ))}
            {requests.length === 0 ? (
              <div className="py-8 text-center text-sm text-on-surface-variant">
                Nothing in flight. Use a quick action above to get started.
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader
            title="Recent activity"
            subtitle="Attendance and account timeline"
            icon={<Icon name="history" />}
          />
          <div className="p-6 pt-4">
            <ol className="relative space-y-4 border-l border-outline-variant/40 pl-5">
              {timeline.slice(0, 6).map((item) => (
                <li key={item.id} className="relative">
                  <span
                    className={`absolute -left-[27px] top-1 flex h-3 w-3 rounded-full ring-4 ring-surface-container-lowest ${
                      item.tone === "success"
                        ? "bg-primary"
                        : item.tone === "danger"
                          ? "bg-error"
                          : item.tone === "warning"
                            ? "bg-tertiary-container"
                            : "bg-secondary"
                    }`}
                  />
                  <Link href={item.href} className="group block">
                    <p className="text-sm font-semibold text-on-surface group-hover:text-primary">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-on-surface-variant">
                      {item.meta} ·{" "}
                      {relativeTime(item.when)}
                    </p>
                  </Link>
                </li>
              ))}
              {timeline.length === 0 ? (
                <li className="text-sm text-on-surface-variant">
                  Your activity will appear here as you use FreelancersBix.
                </li>
              ) : null}
            </ol>
          </div>
        </Card>
      </div>

      <LiveFeed
        initialRows={liveFeed.initialRows}
        sealedQuery={liveFeed.sealedQuery}
        realtimeUrl={liveFeed.realtimeUrl}
        userId={user.userId}
        userName={user.name}
      />
    </div>
  );
}
