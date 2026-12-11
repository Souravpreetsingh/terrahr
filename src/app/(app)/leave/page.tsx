import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { employees, leaveBalances, leaveRequests, leaveTypes } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { todayISO, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Leave management" };

export default async function LeaveDashboardPage() {
  await assertHr();
  const year = Number(todayISO().slice(0, 4));
  const [statuses, pending, balances, recent] = await Promise.all([
    db.select({ status: leaveRequests.status, value: count() }).from(leaveRequests).groupBy(leaveRequests.status),
    db.select({ value: count() }).from(leaveRequests).where(eq(leaveRequests.status, "pending")),
    db
      .select({
        type: leaveTypes.name,
        allocated: sql<number>`coalesce(sum(${leaveBalances.allocated}), 0)`,
        used: sql<number>`coalesce(sum(${leaveBalances.used}), 0)`,
        pending: sql<number>`coalesce(sum(${leaveBalances.pending}), 0)`,
        people: count(leaveBalances.employeeId),
      })
      .from(leaveTypes)
      .leftJoin(leaveBalances, eq(leaveBalances.leaveTypeId, leaveTypes.id))
      .where(sql`${leaveBalances.year} = ${year} or ${leaveBalances.year} is null`)
      .groupBy(leaveTypes.id, leaveTypes.name)
      .orderBy(leaveTypes.name),
    db
      .select({
        id: leaveRequests.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        type: leaveTypes.name,
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        days: leaveRequests.days,
        status: leaveRequests.status,
      })
      .from(leaveRequests)
      .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
      .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(8),
  ]);
  const total = statuses.reduce((sum, row) => sum + Number(row.value), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & leave"
        title="Leave management"
        description="Review employee time-off requests, monitor balances, and manage company leave policies."
        actions={
          <>
            <Link href="/leave/types" className={buttonClass("secondary", "md")}><Icon name="tune" className="!text-[18px]" /> Policies</Link>
            <Link href="/leave/requests?status=pending" className={buttonClass("primary", "md")}><Icon name="pending_actions" className="!text-[18px]" /> Review requests</Link>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["All requests", total, "event_note"],
          ["Awaiting review", Number(pending[0]?.value ?? 0), "pending_actions"],
          ["Approved", Number(statuses.find((row) => row.status === "approved")?.value ?? 0), "check_circle"],
          ["Leave types", balances.length, "category"],
        ].map(([label, value, icon]) => (
          <Card key={String(label)}><CardBody className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed/50 text-primary"><Icon name={String(icon)} /></span>
            <div><p className="text-xs font-semibold text-on-surface-variant">{label}</p><p className="font-headline text-2xl font-bold">{value}</p></div>
          </CardBody></Card>
        ))}
      </div>
      <Card>
        <CardHeader title="Recent requests" subtitle="Latest employee leave applications" action={<Link href="/leave/requests" className={buttonClass("ghost", "sm")}>All requests <Icon name="arrow_forward" className="!text-[16px]" /></Link>} />
        <TableWrap><THead><TH>Employee</TH><TH>Leave type</TH><TH>Dates</TH><TH>Duration</TH><TH>Status</TH><TH /></THead>
          <TBody>{recent.length ? recent.map((request) => (
            <TR key={request.id}>
              <TD>{request.firstName} {request.lastName}</TD><TD>{request.type}</TD>
              <TD>{formatDate(request.startDate)} – {formatDate(request.endDate)}</TD>
              <TD>{request.days} day{request.days === 1 ? "" : "s"}</TD>
              <TD><Badge tone="neutral">{request.status}</Badge></TD>
              <TD><Link href={`/leave/requests/${request.id}`} className="font-semibold text-primary">Review</Link></TD>
            </TR>
          )) : <TableEmpty colSpan={6}>No leave requests have been submitted.</TableEmpty>}</TBody>
        </TableWrap>
      </Card>
      <Card>
        <CardHeader title={`Leave balances · ${year}`} subtitle="Allocated, used, and pending days across employees" />
        <TableWrap><THead><TH>Policy</TH><TH>Employees</TH><TH>Allocated</TH><TH>Used</TH><TH>Pending</TH><TH>Available</TH></THead>
          <TBody>{balances.length ? balances.map((item) => (
            <TR key={item.type}><TD className="font-semibold">{item.type}</TD><TD>{item.people}</TD><TD>{item.allocated}</TD><TD>{item.used}</TD><TD>{item.pending}</TD><TD>{Math.max(0, Number(item.allocated) - Number(item.used) - Number(item.pending))}</TD></TR>
          )) : <TableEmpty colSpan={6}>No leave types configured yet.</TableEmpty>}</TBody>
        </TableWrap>
      </Card>
    </div>
  );
}
