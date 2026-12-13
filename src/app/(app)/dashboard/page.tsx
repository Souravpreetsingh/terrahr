import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, inArray, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  attendance,
  departments,
  employees,
  expenseClaims,
  leaveRequests,
  leaveTypes,
  onboarding,
  payrollRuns,
  supportTickets,
  wfhRequests,
} from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { loadLiveFeed } from "@/lib/live-feed-data";
import { LiveFeed } from "@/components/realtime/live-feed";
import {
  formatDate,
  formatDateLong,
  formatINR,
  pct,
  relativeTime,
  todayISO,
} from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { buttonClass } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { TBody, TD, TH, THead, TR, TableWrap, TableEmpty } from "@/components/ui/table";

export const metadata: Metadata = { title: "Dashboard" };

const activityIcon: Record<string, string> = {
  joined: "person_add",
  leave: "event_available",
  wfh: "home_work",
  expense: "receipt_long",
  attendance: "schedule",
  hiring: "work",
  payroll: "payments",
  ticket: "support_agent",
  info: "notifications",
};

function presentFrom(rows: { status: string; total: number }[]) {
  return rows
    .filter((row) => ["present", "late", "wfh"].includes(row.status))
    .reduce((total, row) => total + Number(row.total), 0);
}

export default async function HrDashboardPage() {
  const user = await requireHr();
  const today = todayISO();
  const yesterday = new Date(`${today}T12:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayISO = yesterday.toISOString().slice(0, 10);

  const [
    totalEmployees,
    joinedRecently,
    todayAttendance,
    yesterdayAttendance,
    pendingLeaves,
    pendingWfh,
    pendingExpenses,
    openTickets,
    deptAttendance,
    upcomingJoins,
    latestActivity,
    activeRun,
    leaveToday,
  ] = await Promise.all([
    db
      .select({ value: count() })
      .from(employees)
      .where(inArray(employees.status, ["active", "probation"])),
    db
      .select({ value: count() })
      .from(employees)
      .where(gte(employees.joinedOn, sql`current_date - interval '90 days'`)),
    db
      .select({ status: attendance.status, total: count() })
      .from(attendance)
      .where(eq(attendance.date, today))
      .groupBy(attendance.status),
    db
      .select({ status: attendance.status, total: count() })
      .from(attendance)
      .where(eq(attendance.date, yesterdayISO))
      .groupBy(attendance.status),
    db
      .select({ value: count(), total: sum(leaveRequests.days) })
      .from(leaveRequests)
      .where(eq(leaveRequests.status, "pending")),
    db
      .select({ value: count() })
      .from(wfhRequests)
      .where(eq(wfhRequests.status, "pending")),
    db
      .select({ value: count(), total: sum(expenseClaims.amount) })
      .from(expenseClaims)
      .where(eq(expenseClaims.status, "pending")),
    db
      .select({ value: count() })
      .from(supportTickets)
      .where(inArray(supportTickets.status, ["open", "in_progress"])),
    db
      .select({
        name: departments.name,
        color: departments.color,
        total: count(employees.id),
        present: count(attendance.id),
      })
      .from(departments)
      .leftJoin(
        employees,
        and(
          eq(employees.departmentId, departments.id),
          inArray(employees.status, ["active", "probation"]),
        ),
      )
      .leftJoin(
        attendance,
        and(
          eq(attendance.employeeId, employees.id),
          eq(attendance.date, today),
          inArray(attendance.status, ["present", "late", "wfh"]),
        ),
      )
      .groupBy(departments.id, departments.name, departments.color)
      .orderBy(departments.name),
    db
      .select({
        id: onboarding.id,
        status: onboarding.status,
        startDate: onboarding.startDate,
        firstName: employees.firstName,
        lastName: employees.lastName,
        avatarColor: employees.avatarColor,
        jobTitle: employees.jobTitle,
        department: departments.name,
      })
      .from(onboarding)
      .innerJoin(employees, eq(onboarding.employeeId, employees.id))
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .where(inArray(onboarding.status, ["scheduled", "in_progress"]))
      .orderBy(onboarding.startDate)
      .limit(4),
    db
      .select({
        id: activities.id,
        type: activities.type,
        message: activities.message,
        createdAt: activities.createdAt,
      })
      .from(activities)
      .orderBy(desc(activities.createdAt))
      .limit(5),
    db
      .select({
        id: payrollRuns.id,
        month: payrollRuns.month,
        name: payrollRuns.name,
        status: payrollRuns.status,
      })
      .from(payrollRuns)
      .where(inArray(payrollRuns.status, ["draft", "in_review"]))
      .orderBy(desc(payrollRuns.month))
      .limit(6),
    db
      .select({
        type: leaveTypes.name,
        color: leaveTypes.color,
        total: count(leaveRequests.id),
      })
      .from(leaveRequests)
      .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
      .where(
        and(
          eq(leaveRequests.status, "approved"),
          sql`${leaveRequests.startDate} <= ${today}`,
          sql`${leaveRequests.endDate} >= ${today}`,
        ),
      )
      .groupBy(leaveTypes.name, leaveTypes.color),
  ]);

  const liveFeed = await loadLiveFeed();
  const total = Number(totalEmployees[0]?.value ?? 0);
  const present = presentFrom(todayAttendance);
  const absent =
    Number(todayAttendance.find((r) => r.status === "absent")?.total ?? 0);
  const late = Number(todayAttendance.find((r) => r.status === "late")?.total ?? 0);
  const onLeave = Number(
    todayAttendance.find((r) => r.status === "on_leave")?.total ?? 0,
  );
  const wfh = Number(todayAttendance.find((r) => r.status === "wfh")?.total ?? 0);
  const presentRate = pct(present, total);
  const yesterdayPresent = presentFrom(yesterdayAttendance);
  const yesterdayRate = pct(yesterdayPresent, total);
  const delta = presentRate - yesterdayRate;

  const run =
    activeRun.find((item) => item.status === "in_review") ?? activeRun[0];
  const runMonth = run
    ? new Date(`${run.month}T12:00:00Z`)
    : new Date(`${today}T12:00:00Z`);
  const cycleLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(runMonth);
  const cycleEnd = new Date(runMonth);
  cycleEnd.setUTCMonth(cycleEnd.getUTCMonth() + 1);
  cycleEnd.setUTCDate(0);
  const cycleEndLabel = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(cycleEnd);

  const leaveText = leaveToday.length
    ? leaveToday.map((item) => `${item.total} ${item.type.replace(" Leave", "")}`).join(" · ")
    : "No approved leave today";

  const pendingActions = [
    {
      title: "Pending leave requests",
      subtitle: `${Number(pendingLeaves[0]?.value ?? 0)} requests · ${Number(pendingLeaves[0]?.total ?? 0)} days requested`,
      icon: "event_available",
      href: "/leave/requests?status=pending",
      count: Number(pendingLeaves[0]?.value ?? 0),
      action: "Review",
    },
    {
      title: "Pending WFH requests",
      subtitle: `${pendingWfh[0]?.value ?? 0} remote work requests`,
      icon: "home_work",
      href: "/wfh/requests?status=pending",
      count: Number(pendingWfh[0]?.value ?? 0),
      action: "Review",
    },
    {
      title: "Pending expense claims",
      subtitle: `${pendingExpenses[0]?.value ?? 0} claims totalling ${formatINR(Number(pendingExpenses[0]?.total ?? 0))}`,
      icon: "receipt_long",
      href: "/expenses/claims?status=pending",
      count: Number(pendingExpenses[0]?.value ?? 0),
      action: "Review",
    },
    {
      title: "Open support tickets",
      subtitle: `${openTickets[0]?.value ?? 0} HR helpdesk inquiries`,
      icon: "support_agent",
      href: "/support/tickets",
      count: Number(openTickets[0]?.value ?? 0),
      action: "View",
    },
  ];
  const actionTotal = pendingActions.reduce((total, action) => total + action.count, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatDateLong(today)}
        title={`Welcome back, ${user.firstName}`}
        description="Here's what's happening across your people & culture operations today."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full bg-primary-fixed/50 px-3.5 py-1.5 text-xs font-bold text-on-primary-fixed-variant">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Payroll cycle: {cycleLabel} – {cycleEndLabel}
          </span>
        }
      />

      <section aria-label="Workforce overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total employees"
          value={total}
          icon="groups"
          caption="Active workforce"
          trend={`+${Number(joinedRecently[0]?.value ?? 0)} in 90 days`}
        />
        <StatCard
          label="Present today"
          value={present}
          icon="check_circle"
          caption={`${presentRate}% attendance rate`}
          trend={`${delta >= 0 ? "+" : ""}${delta}% vs yesterday`}
          trendTone={delta >= 0 ? "up" : "down"}
        />
        <StatCard
          label="Absent today"
          value={absent}
          icon="person_off"
          tone="red"
          caption={`${pct(absent, total)}% of workforce`}
          trend={`${late} late · ${wfh} remote`}
          trendTone="flat"
        />
        <StatCard
          label="Employees on leave"
          value={onLeave}
          icon="beach_access"
          tone="amber"
          caption={
            onLeave > 0
              ? leaveToday.length
                ? leaveText
                : `${onLeave} approved ${onLeave === 1 ? "leave" : "leaves"} today`
              : "Everyone is in today"
          }
          trend={onLeave > 0 ? "Approved leave" : "Full attendance"}
          trendTone="flat"
        />
      </section>

      <section aria-label="Quick actions" className="rounded-lg bg-surface-container-low p-4 soft-shadow sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-fixed/50 text-primary">
              <Icon name="bolt" filled />
            </span>
            <h2 className="font-headline text-lg font-bold text-on-surface">Quick actions</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/employees/new" className={buttonClass("primary", "md")}>
              <Icon name="person_add" className="!text-[18px]" />
              Add employee
            </Link>
            <Link href="/attendance" className={buttonClass("secondary", "md")}>
              <Icon name="schedule" className="!text-[18px]" />
              Mark attendance
            </Link>
            <Link href="/payroll/processing" className={buttonClass("secondary", "md")}>
              <Icon name="payments" className="!text-[18px]" />
              Process payroll
            </Link>
            <Link href="/leave/requests?status=pending" className={buttonClass("secondary", "md")}>
              <Icon name="event_available" className="!text-[18px]" />
              Review leave
            </Link>
            <Link href="/hiring/jobs/new" className={buttonClass("ghost", "md")}>
              <Icon name="add_box" className="!text-[18px]" />
              Add job opening
            </Link>
          </div>
        </div>
      </section>

      <LiveFeed
        initialRows={liveFeed.initialRows}
        sealedQuery={liveFeed.sealedQuery}
        realtimeUrl={liveFeed.realtimeUrl}
        userId={user.userId}
        userName={user.name}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Pending actions"
            subtitle="Items requiring your immediate review"
            action={<Badge tone="warning">{actionTotal} total</Badge>}
          />
          <div className="space-y-3 p-6">
            {pendingActions.map((action) => (
              <div
                key={action.title}
                className="flex flex-wrap items-center gap-3 rounded-[12px] bg-surface-container-low px-4 py-3"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-surface-container-lowest text-primary">
                  <Icon name={action.icon} className="!text-[19px]" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-on-surface">{action.title}</p>
                  <p className="truncate text-xs text-on-surface-variant">{action.subtitle}</p>
                </div>
                <Badge tone="neutral">{action.count}</Badge>
                <Link href={action.href} className={buttonClass("primary", "sm")}>
                  {action.action}
                </Link>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Attendance overview"
            subtitle="Real-time workforce presence across all studios"
            action={
              <Link href="/attendance" className={buttonClass("secondary", "sm")}>
                {formatDate(today)}
                <Icon name="expand_more" className="!text-[16px]" />
              </Link>
            }
          />
          <div className="space-y-5 p-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-on-surface-variant">
                Total workforce: <span className="text-on-surface">{total}</span>
              </span>
              <span className="font-bold text-primary">{presentRate}% present</span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-container-high">
              <div className="h-full bg-primary" style={{ width: `${presentRate}%` }} />
              <div
                className="h-full bg-tertiary-container"
                style={{ width: `${pct(onLeave, total)}%` }}
              />
              <div className="h-full bg-error" style={{ width: `${pct(absent, total)}%` }} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Present", value: present - late - wfh, color: "bg-primary" },
                { label: "Remote", value: wfh, color: "bg-primary/60" },
                { label: "Late arrivals", value: late, color: "bg-tertiary-container" },
                { label: "On leave", value: onLeave, color: "bg-tertiary-fixed-dim" },
              ].map((item) => (
                <div key={item.label} className="rounded-[12px] bg-surface-container-low p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-on-surface-variant">
                    <span className={`h-1.5 w-1.5 rounded-full ${item.color}`} />
                    {item.label}
                  </div>
                  <p className="mt-1 font-headline text-2xl font-bold text-on-surface">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-outline-variant/20 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                Attendance by department
              </p>
              {deptAttendance.map((dept) => {
                const rate = pct(Number(dept.present), Number(dept.total));
                return (
                  <div key={dept.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-on-surface">{dept.name}</span>
                      <span className="font-bold text-on-surface-variant">{rate}%</span>
                    </div>
                    <Progress
                      value={rate}
                      barClassName="bg-primary"
                      className="h-1.5"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Employee activity"
            subtitle="Latest updates across your organisation"
            action={
              <Link href="/employees" className="text-xs font-bold text-primary hover:underline">
                View all
              </Link>
            }
          />
          <div className="space-y-1 p-6 pt-4">
            {latestActivity.map((item) => (
              <div key={item.id} className="flex items-start gap-3 rounded-[10px] px-2 py-2.5 hover:bg-surface-container-low/60">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                  <Icon name={activityIcon[item.type] ?? "notifications"} className="!text-[17px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm leading-snug text-on-surface">{item.message}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {relativeTime(item.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Upcoming joining"
            subtitle="Recently hired employees and onboarding progress"
            action={
              <Link href="/onboarding" className="text-xs font-bold text-primary hover:underline">
                Manage onboarding
              </Link>
            }
          />
          <TableWrap className="mt-3 [&>table]:min-w-full">
            <THead>
              <TH>Employee</TH>
              <TH>Role</TH>
              <TH>Joining</TH>
              <TH>Status</TH>
            </THead>
            <TBody>
              {upcomingJoins.length === 0 ? (
                <TableEmpty colSpan={4}>No upcoming joiners right now.</TableEmpty>
              ) : (
                upcomingJoins.map((person) => (
                  <TR key={person.id}>
                    <TD>
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          firstName={person.firstName}
                          lastName={person.lastName}
                          color={person.avatarColor}
                          size="sm"
                        />
                        <span>
                          <span className="block text-sm font-bold text-on-surface">
                            {person.firstName} {person.lastName}
                          </span>
                          <span className="block text-[11px] text-on-surface-variant">
                            {person.department ?? "People & Operations"}
                          </span>
                        </span>
                      </div>
                    </TD>
                    <TD className="text-xs text-on-surface-variant">{person.jobTitle}</TD>
                    <TD className="whitespace-nowrap text-xs text-on-surface-variant">
                      {formatDate(person.startDate)}
                    </TD>
                    <TD className="whitespace-nowrap">
                      <StatusBadge status={person.status} />
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </TableWrap>
        </Card>
      </div>

      <p className="text-center text-[11px] text-on-surface-variant">
        FreelancersBix · Updated {relativeTime(new Date())} · Signed in as {user.name}
      </p>
    </div>
  );
}
