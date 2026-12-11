import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { employees, leaveRequests, leaveTypes } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate, todayISO } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Leave calendar" };

function getMonth(value: unknown) {
  const fallback = todayISO().slice(0, 7);
  const month = typeof value === "string" && /^\d{4}-\d{2}$/.test(value) ? value : fallback;
  const parsed = new Date(`${month}-01T12:00:00Z`);
  const safe = !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 7) === month ? month : fallback;
  const [year, monthNumber] = safe.split("-").map(Number);
  return { month: safe, from: `${safe}-01`, to: new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10) };
}

export default async function LeaveCalendarPage(props: PageProps<"/leave/calendar">) {
  await assertHr();
  const search = await props.searchParams;
  const range = getMonth(search.month);
  const rows = await db.select({
    id: leaveRequests.id,
    employee: employees.firstName,
    lastName: employees.lastName,
    type: leaveTypes.name,
    startDate: leaveRequests.startDate,
    endDate: leaveRequests.endDate,
    days: leaveRequests.days,
    status: leaveRequests.status,
  }).from(leaveRequests)
    .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
    .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
    .where(and(eq(leaveRequests.status, "approved"), lte(leaveRequests.startDate, range.to), gte(leaveRequests.endDate, range.from)))
    .orderBy(leaveRequests.startDate);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & leave" title="Leave calendar" description="Approved absences that overlap the selected month." actions={<Link href="/leave" className={buttonClass("secondary", "md")}>Leave overview</Link>} />
      <Card><div className="p-5">
        <form action="/leave/calendar" method="get" className="flex flex-wrap items-end gap-3">
          <Field label="Month" htmlFor="month"><Input id="month" name="month" type="month" defaultValue={range.month} /></Field>
          <button type="submit" className={buttonClass("primary", "md")}>View month</button>
        </form>
      </div></Card>
      <Card><TableWrap><THead><TH>Employee</TH><TH>Leave type</TH><TH>Dates</TH><TH>Days</TH><TH>Status</TH><TH /></THead>
        <TBody>{rows.length ? rows.map((row) => <TR key={row.id}>
          <TD>{row.employee} {row.lastName}</TD><TD>{row.type}</TD><TD>{formatDate(row.startDate)} – {formatDate(row.endDate)}</TD><TD>{row.days}</TD><TD><Badge tone="success">{row.status}</Badge></TD><TD><Link href={`/leave/requests/${row.id}`} className="text-primary">Details</Link></TD>
        </TR>) : <TableEmpty colSpan={6}>No approved leave overlaps this month.</TableEmpty>}</TBody>
      </TableWrap></Card>
    </div>
  );
}
