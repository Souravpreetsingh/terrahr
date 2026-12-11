import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, leaveRequests, leaveTypes } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Leave requests" };
const allowedStatuses = ["pending", "approved", "rejected", "cancelled"] as const;

export default async function LeaveRequestsPage(props: PageProps<"/leave/requests">) {
  await assertHr();
  const search = await props.searchParams;
  const status = typeof search.status === "string" && allowedStatuses.includes(search.status as (typeof allowedStatuses)[number]) ? search.status : "";
  const where = status ? eq(leaveRequests.status, status as (typeof allowedStatuses)[number]) : undefined;
  const rows = await db
    .select({
      id: leaveRequests.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      code: employees.code,
      departmentId: employees.departmentId,
      type: leaveTypes.name,
      startDate: leaveRequests.startDate,
      endDate: leaveRequests.endDate,
      days: leaveRequests.days,
      status: leaveRequests.status,
      createdAt: leaveRequests.createdAt,
    })
    .from(leaveRequests)
    .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
    .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
    .where(where)
    .orderBy(desc(leaveRequests.createdAt))
    .limit(200);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & leave" title="Leave requests" description="Filter the review queue and open a request to approve or decline it." actions={<Link href="/leave" className={buttonClass("secondary", "md")}>Leave overview</Link>} />
      <Card>
        <div className="border-b border-outline-variant/20 p-5">
          <form action="/leave/requests" method="get" className="flex flex-wrap items-end gap-3">
            <Field label="Request status" htmlFor="status"><Select id="status" name="status" defaultValue={status}><option value="">All statuses</option>{allowedStatuses.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</Select></Field>
            <button type="submit" className={buttonClass("primary", "md")}>Filter requests</button>
          </form>
        </div>
        <TableWrap><THead><TH>Employee</TH><TH>Leave type</TH><TH>Dates</TH><TH>Days</TH><TH>Submitted</TH><TH>Status</TH><TH /></THead>
          <TBody>{rows.length ? rows.map((row) => <TR key={row.id}>
            <TD>{row.firstName} {row.lastName}<span className="block text-xs text-on-surface-variant">{row.code}</span></TD>
            <TD>{row.type}</TD><TD>{formatDate(row.startDate)} – {formatDate(row.endDate)}</TD><TD>{row.days}</TD>
            <TD>{formatDate(row.createdAt.toISOString().slice(0, 10))}</TD><TD><Badge tone="neutral">{row.status}</Badge></TD>
            <TD><Link href={`/leave/requests/${row.id}`} className="font-semibold text-primary hover:underline">Open</Link></TD>
          </TR>) : <TableEmpty colSpan={7}>No requests match this filter.</TableEmpty>}</TBody>
        </TableWrap>
      </Card>
    </div>
  );
}
