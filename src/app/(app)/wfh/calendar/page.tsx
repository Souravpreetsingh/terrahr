import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { employees, wfhRequests } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate, todayISO } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "WFH calendar" };

function getMonth(value: unknown) {
  const fallback = todayISO().slice(0, 7);
  const month = typeof value === "string" && /^\d{4}-\d{2}$/.test(value) ? value : fallback;
  const parsed = new Date(`${month}-01T12:00:00Z`);
  const safe = !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 7) === month ? month : fallback;
  const [year, monthNumber] = safe.split("-").map(Number);
  return { month: safe, from: `${safe}-01`, to: new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10) };
}

export default async function WfhCalendarPage(props: PageProps<"/wfh/calendar">) {
  await assertHr();
  const search = await props.searchParams;
  const range = getMonth(search.month);
  const rows = await db.select({
    id: wfhRequests.id,
    firstName: employees.firstName,
    lastName: employees.lastName,
    startDate: wfhRequests.startDate,
    endDate: wfhRequests.endDate,
    days: wfhRequests.days,
    status: wfhRequests.status,
  }).from(wfhRequests).innerJoin(employees, eq(wfhRequests.employeeId, employees.id))
    .where(and(eq(wfhRequests.status, "approved"), lte(wfhRequests.startDate, range.to), gte(wfhRequests.endDate, range.from)))
    .orderBy(wfhRequests.startDate);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & leave" title="WFH calendar" description="Approved remote-work days overlapping the selected month." actions={<Link href="/wfh" className={buttonClass("secondary", "md")}>WFH overview</Link>} />
      <Card><div className="p-5"><form action="/wfh/calendar" method="get" className="flex flex-wrap items-end gap-3"><Field label="Month" htmlFor="month"><Input id="month" name="month" type="month" defaultValue={range.month} /></Field><button type="submit" className={buttonClass("primary", "md")}>View month</button></form></div></Card>
      <Card><TableWrap><THead><TH>Employee</TH><TH>Dates</TH><TH>Days</TH><TH>Status</TH><TH /></THead><TBody>{rows.length ? rows.map((row) => <TR key={row.id}><TD>{row.firstName} {row.lastName}</TD><TD>{formatDate(row.startDate)} – {formatDate(row.endDate)}</TD><TD>{row.days}</TD><TD><Badge tone="success">{row.status}</Badge></TD><TD><Link href={`/wfh/requests/${row.id}`} className="text-primary">Details</Link></TD></TR>) : <TableEmpty colSpan={5}>No approved WFH overlaps this month.</TableEmpty>}</TBody></TableWrap></Card>
    </div>
  );
}
