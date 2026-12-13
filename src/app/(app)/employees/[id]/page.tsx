import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { differenceInMonths, differenceInYears } from "date-fns";
import { db } from "@/db";
import {
  attendance,
  departments,
  employeeSalaries,
  employees,
  leaveBalances,
  leaveTypes,
  onboarding,
  salaryStructures,
} from "@/db/schema";
import { requireHr } from "@/lib/auth";
import {
  formatDate,
  formatINR,
  formatTime,
  minutesToHours,
  monthStartISO,
  pct,
  statusLabel,
  todayISO,
} from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Alert } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { KeyValue } from "@/components/ui/stat-card";
import {
  TableEmpty,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Employee profile" };

export default async function EmployeeProfilePage(
  props: PageProps<"/employees/[id]">,
) {
  await requireHr();
  const params = await props.params;
  const search = await props.searchParams;
  const id = Number(params.id);
  if (!Number.isFinite(id)) notFound();

  const rows = await db
    .select({
      employee: employees,
      department: departments.name,
      managerFirst: sql<string | null>`(SELECT first_name FROM employees m WHERE m.id = ${employees.managerId})`,
      managerLast: sql<string | null>`(SELECT last_name FROM employees m WHERE m.id = ${employees.managerId})`,
      managerId: employees.managerId,
      managerTitle: sql<string | null>`(SELECT job_title FROM employees m WHERE m.id = ${employees.managerId})`,
    })
    .from(employees)
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(eq(employees.id, id))
    .limit(1);

  const record = rows[0];
  if (!record) notFound();
  const person = record.employee;

  const [attendanceSummary, monthAttendance, recentAttendance, balances, salaryRows, onboardingRows] =
    await Promise.all([
      db
        .select({ status: attendance.status, value: count() })
        .from(attendance)
        .where(eq(attendance.employeeId, id))
        .groupBy(attendance.status),
      db
        .select({ status: attendance.status, value: count() })
        .from(attendance)
        .where(and(eq(attendance.employeeId, id), gte(attendance.date, monthStartISO())))
        .groupBy(attendance.status),
      db
        .select({
          id: attendance.id,
          date: attendance.date,
          clockIn: attendance.clockIn,
          clockOut: attendance.clockOut,
          status: attendance.status,
          workMinutes: attendance.workMinutes,
        })
        .from(attendance)
        .where(eq(attendance.employeeId, id))
        .orderBy(desc(attendance.date))
        .limit(6),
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
        .where(and(eq(leaveBalances.employeeId, id), eq(leaveBalances.year, new Date().getFullYear()))),
      db
        .select({
          baseSalary: employeeSalaries.baseSalary,
          effectiveFrom: employeeSalaries.effectiveFrom,
          structure: salaryStructures.name,
        })
        .from(employeeSalaries)
        .innerJoin(salaryStructures, eq(employeeSalaries.structureId, salaryStructures.id))
        .where(eq(employeeSalaries.employeeId, id))
        .limit(1),
      db
        .select({
          id: onboarding.id,
          status: onboarding.status,
          startDate: onboarding.startDate,
          tasks: onboarding.tasks,
        })
        .from(onboarding)
        .where(eq(onboarding.employeeId, id))
        .limit(1),
    ]);

  const totalDays = attendanceSummary.reduce((acc, row) => acc + Number(row.value), 0);
  const presentDays = attendanceSummary
    .filter((row) => ["present", "late", "wfh"].includes(row.status))
    .reduce((acc, row) => acc + Number(row.value), 0);
  const monthPresent = monthAttendance
    .filter((row) => ["present", "late", "wfh"].includes(row.status))
    .reduce((acc, row) => acc + Number(row.value), 0);
  const monthTotal = monthAttendance.reduce((acc, row) => acc + Number(row.value), 0);
  const totalRemaining = balances.reduce(
    (acc, row) => acc + Math.max(0, row.allocated - row.used - row.pending),
    0,
  );
  const salary = salaryRows[0];
  const tenureMonths = differenceInMonths(new Date(), new Date(`${person.joinedOn}T12:00:00Z`));
  const tenureYears = differenceInYears(new Date(), new Date(`${person.joinedOn}T12:00:00Z`));
  const onboardingInfo = onboardingRows[0];
  const doneTasks = onboardingInfo?.tasks.filter((task) => task.done).length ?? 0;

  const showCreated = search.created === "1";
  const showUpdated = search.updated === "1";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
        <Link href="/employees" className="hover:text-primary">Employees</Link>
        <Icon name="chevron_right" className="!text-[16px]" />
        <span className="text-on-surface">{person.firstName} {person.lastName}</span>
      </div>

      {showCreated ? (
        <Alert tone="success" title="Employee created">
          {person.firstName} can now sign in with {person.email}.
        </Alert>
      ) : null}
      {showUpdated ? (
        <Alert tone="success" title="Profile updated">
          The latest details are now live across FreelancersBix.
        </Alert>
      ) : null}

      <section className="overflow-hidden rounded-lg border border-outline-variant/15 bg-surface-container-lowest soft-shadow">
        <div className="relative h-24 bg-primary-fixed/40">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#c8e8d0_0%,transparent_45%),radial-gradient(circle_at_80%_10%,#f8e0a8_0%,transparent_50%)] opacity-70" />
        </div>
        <div className="flex flex-col gap-5 px-6 pb-6">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <Avatar
                firstName={person.firstName}
                lastName={person.lastName}
                color={person.avatarColor}
                size="xl"
                ring
              />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-headline text-2xl font-bold text-on-surface">
                    {person.firstName} {person.lastName}
                  </h1>
                  <StatusBadge status={person.status} />
                </div>
                <p className="text-sm text-on-surface-variant">
                  {person.jobTitle} · {record.department ?? "Unassigned"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/employees/${person.id}/edit`} className={buttonClass("secondary", "md")}>
                <Icon name="edit" className="!text-[18px]" />
                Edit profile
              </Link>
              <Link href={`/payroll/salaries/${person.id}`} className={buttonClass("ghost", "md")}>
                <Icon name="payments" className="!text-[18px]" />
                Salary
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-outline-variant/20 pt-5 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Employee ID</p>
              <p className="mt-0.5 text-sm font-bold text-on-surface">{person.code}</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Tenure</p>
              <p className="mt-0.5 text-sm font-bold text-on-surface">
                {tenureYears > 0 ? `${tenureYears}y ` : ""}{tenureMonths % 12}m
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Attendance</p>
              <p className="mt-0.5 text-sm font-bold text-on-surface">{pct(presentDays, Math.max(totalDays, 1))}%</p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Leave remaining</p>
              <p className="mt-0.5 text-sm font-bold text-on-surface">{totalRemaining} days</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Contact" icon={<Icon name="contact_page" />} />
            <div className="space-y-4 p-6 pt-4">
              {[
                { icon: "mail", label: "Email", value: person.email.toLowerCase() },
                { icon: "call", label: "Phone", value: person.phone ?? "Not provided" },
                { icon: "location_on", label: "Base location", value: person.location ?? "—" },
                { icon: "work_history", label: "Work mode", value: statusLabel(person.workMode) },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-container text-on-surface-variant">
                    <Icon name={item.icon} className="!text-[17px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">{item.label}</p>
                    <p className="break-words text-sm font-semibold text-on-surface">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Employment" icon={<Icon name="badge" />} />
            <div className="p-6 pt-4">
              <KeyValue
                items={[
                  { label: "Department", value: record.department ?? "Unassigned" },
                  { label: "Employment", value: person.employmentType.replace("_", " ") },
                  { label: "Joined", value: formatDate(person.joinedOn) },
                  { label: "Date of birth", value: formatDate(person.dateOfBirth) },
                  {
                    label: "Manager",
                    value: record.managerId ? (
                      <Link href={`/employees/${record.managerId}`} className="text-primary hover:underline">
                        {record.managerFirst} {record.managerLast}
                      </Link>
                    ) : "—",
                  },
                  { label: "Access", value: person.role === "hr_admin" ? "HR Admin" : "Employee" },
                ]}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader
              title="About"
              subtitle={person.bio ?? "No bio added yet."}
              icon={<Icon name="person" />}
              action={<Badge tone="info">{formatDate(person.joinedOn)}</Badge>}
            />
            <div className="grid grid-cols-1 gap-4 p-6 pt-4 sm:grid-cols-3">
              <div className="rounded-[12px] bg-surface-container-low p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">This month</p>
                <p className="mt-1 font-headline text-2xl font-bold text-on-surface">
                  {monthPresent}<span className="text-sm font-semibold text-on-surface-variant">/{monthTotal} days</span>
                </p>
                <p className="text-[11px] text-on-surface-variant">present or remote</p>
              </div>
              <div className="rounded-[12px] bg-surface-container-low p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Leave remaining</p>
                <p className="mt-1 font-headline text-2xl font-bold text-on-surface">{totalRemaining}</p>
                <p className="text-[11px] text-on-surface-variant">across {balances.length} policies</p>
              </div>
              <div className="rounded-[12px] bg-surface-container-low p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Monthly base</p>
                <p className="mt-1 font-headline text-2xl font-bold text-on-surface">
                  {salary ? formatINR(salary.baseSalary, true) : "—"}
                </p>
                <Link href={`/payroll/salaries/${person.id}`} className="text-[11px] font-bold text-primary hover:underline">
                  View salary details
                </Link>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Leave balance"
                subtitle={`${new Date().getFullYear()} allocation`}
                action={<Link href="/leave/requests" className="text-xs font-bold text-primary hover:underline">Requests</Link>}
              />
              <div className="space-y-4 p-6 pt-4">
                {balances.map((balance) => {
                  const remaining = Math.max(0, balance.allocated - balance.used - balance.pending);
                  return (
                    <div key={balance.id}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-semibold text-on-surface">{balance.name}</span>
                        <span className="tabular text-on-surface-variant">
                          {remaining} / {balance.allocated} left
                        </span>
                      </div>
                      <Progress
                        value={pct(remaining, Math.max(balance.allocated, 1))}
                        className="h-1.5"
                        barClassName="bg-primary"
                      />
                    </div>
                  );
                })}
                {balances.length === 0 ? (
                  <p className="text-sm text-on-surface-variant">No leave allocations yet.</p>
                ) : null}
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Onboarding"
                subtitle={onboardingInfo ? `${doneTasks} of ${onboardingInfo.tasks.length} tasks complete` : "Not currently onboarding"}
                action={onboardingInfo ? <StatusBadge status={onboardingInfo.status} /> : undefined}
              />
              <div className="p-6 pt-4">
                {onboardingInfo ? (
                  <>
                    <Progress
                      value={pct(doneTasks, Math.max(onboardingInfo.tasks.length, 1))}
                      barClassName="bg-primary"
                    />
                    <div className="mt-4 space-y-2">
                      {onboardingInfo.tasks.slice(0, 4).map((task) => (
                        <div key={task.id} className="flex items-center gap-2 text-xs">
                          <Icon
                            name={task.done ? "check_circle" : "radio_button_unchecked"}
                            className={task.done ? "!text-[16px] text-primary" : "!text-[16px] text-outline"}
                            filled={task.done}
                          />
                          <span className={task.done ? "text-on-surface-variant line-through" : "text-on-surface"}>
                            {task.label}
                          </span>
                        </div>
                      ))}
                    </div>
                    <Link
                      href={`/onboarding/${onboardingInfo.id}`}
                      className={buttonClass("secondary", "sm", "mt-4")}
                    >
                      Open checklist
                      <Icon name="arrow_forward" className="!text-[16px]" />
                    </Link>
                  </>
                ) : (
                  <div className="rounded-[12px] bg-surface-container-low p-4 text-sm text-on-surface-variant">
                    {person.firstName} is a settled team member — no active onboarding checklist.
                  </div>
                )}
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Recent attendance"
              subtitle="Last six recorded working days"
              action={<Link href={`/attendance/${person.id}`} className="text-xs font-bold text-primary hover:underline">Full history</Link>}
            />
            <TableWrap className="mt-3">
              <THead>
                <TH>Date</TH>
                <TH>Clock in</TH>
                <TH>Clock out</TH>
                <TH>Hours</TH>
                <TH>Status</TH>
              </THead>
              <TBody>
                {recentAttendance.length === 0 ? (
                  <TableEmpty colSpan={5}>No attendance records yet.</TableEmpty>
                ) : (
                  recentAttendance.map((row) => (
                    <TR key={row.id}>
                      <TD className="whitespace-nowrap text-xs font-semibold">{formatDate(row.date)}</TD>
                      <TD className="text-xs">{formatTime(row.clockIn)}</TD>
                      <TD className="text-xs">{formatTime(row.clockOut)}</TD>
                      <TD className="tabular text-xs">{minutesToHours(row.workMinutes)}</TD>
                      <TD><StatusBadge status={row.status} /></TD>
                    </TR>
                  ))
                )}
              </TBody>
            </TableWrap>
          </Card>
        </div>
      </div>
    </div>
  );
}
