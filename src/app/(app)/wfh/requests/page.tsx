import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, wfhRequests } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "WFH requests" };
const allowedStatuses = ["pending", "approved", "rejected", "cancelled"] as const;

export default async function WfhRequestsPage(props: PageProps<"/wfh/requests">) {
  await assertHr();
  const search = await props.searchParams;
  const status = typeof search.status === "string" && allowedStatuses.includes(search.status as (typeof allowedStatuses)[number]) ? search.status : "";
  const rows = await db.select({
    id: wfhRequests.id,
    firstName: employees.firstName,
    lastName: employees.lastName,
    code: employees.code,
    startDate: wfhRequests.startDate,
    endDate: wfhRequests.endDate,
    days: wfhRequests.days,
    reason: wfhRequests.reason,
    status: wfhRequests.status,
    createdAt: wfhRequests.createdAt,
  }).from(wfhRequests)
    .innerJoin(employees, eq(wfhRequests.employeeId, employees.id))
    .where(status ? eq(wfhRequests.status, status as (typeof allowedStatuses)[number]) : undefined)
    .orderBy(desc(wfhRequests.createdAt)).limit(200);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & leave" title="WFH requests" description="Review employees’ remote-work schedules and record an approval decision." actions={<Link href="/wfh" className={buttonClass("secondary", "md")}>WFH overview</Link>} />
      <Card>
        <div className="border-b border-outline-variant/20 p-5"><form action="/wfh/requests" method="get" className="flex flex-wrap items-end gap-3"><Field label="Status" htmlFor="status"><Select id="status" name="status" defaultValue={status}><option value="">All statuses</option>{allowedStatuses.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</Select></Field><button className={buttonClass("primary", "md")} type="submit">Filter requests</button></form></div>
        <TableWrap><THead><TH>Employee</TH><TH>Dates</TH><TH>Days</TH><TH>Reason</TH><TH>Submitted</TH><TH>Status</TH><TH /></THead>
          <TBody>{rows.length ? rows.map((row) => <TR key={row.id}><TD>{row.firstName} {row.lastName}<span className="block text-xs text-on-surface-variant">{row.code}</span></TD><TD>{formatDate(row.startDate)} – {formatDate(row.endDate)}</TD><TD>{row.days}</TD><TD className="max-w-xs truncate">{row.reason}</TD><TD>{formatDate(row.createdAt.toISOString().slice(0, 10))}</TD><TD><Badge tone="neutral">{row.status}</Badge></TD><TD><Link href={`/wfh/requests/${row.id}`} className="font-semibold text-primary">Open</Link></TD></TR>) : <TableEmpty colSpan={7}>No requests match this filter.</TableEmpty>}</TBody>
        </TableWrap>
      </Card>
    </div>
  );
}
