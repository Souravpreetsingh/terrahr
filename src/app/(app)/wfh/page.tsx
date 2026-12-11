import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, wfhRequests } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Work From Home" };

export default async function WFHDashboardPage() {
  await assertHr();
  const [statuses, pending, recent] = await Promise.all([
    db.select({ status: wfhRequests.status, value: count() }).from(wfhRequests).groupBy(wfhRequests.status),
    db.select({ value: count() }).from(wfhRequests).where(eq(wfhRequests.status, "pending")),
    db.select({
      id: wfhRequests.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      code: employees.code,
      startDate: wfhRequests.startDate,
      endDate: wfhRequests.endDate,
      days: wfhRequests.days,
      status: wfhRequests.status,
    }).from(wfhRequests)
      .innerJoin(employees, eq(wfhRequests.employeeId, employees.id))
      .orderBy(desc(wfhRequests.createdAt)).limit(8),
  ]);
  const total = statuses.reduce((sum, row) => sum + Number(row.value), 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & leave" title="Work from home" description="Review remote-work requests and see approved or upcoming WFH dates." actions={<><Link href="/wfh/calendar" className={buttonClass("secondary", "md")}><Icon name="calendar_month" className="!text-[18px]" /> Calendar</Link><Link href="/wfh/requests?status=pending" className={buttonClass("primary", "md")}><Icon name="pending_actions" className="!text-[18px]" /> Review requests</Link></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["All requests", total, "home_work"],
          ["Awaiting review", Number(pending[0]?.value ?? 0), "pending_actions"],
          ["Approved", Number(statuses.find((row) => row.status === "approved")?.value ?? 0), "check_circle"],
          ["Rejected", Number(statuses.find((row) => row.status === "rejected")?.value ?? 0), "cancel"],
        ].map(([label, value, icon]) => <Card key={String(label)}><CardBody className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed/50 text-primary"><Icon name={String(icon)} /></span><div><p className="text-xs font-semibold text-on-surface-variant">{label}</p><p className="font-headline text-2xl font-bold">{value}</p></div></CardBody></Card>)}
      </div>
      <Card><CardHeader title="Recent WFH requests" subtitle="Latest remote-work applications" action={<Link href="/wfh/requests" className={buttonClass("ghost", "sm")}>All requests</Link>} />
        <TableWrap><THead><TH>Employee</TH><TH>Dates</TH><TH>Days</TH><TH>Status</TH><TH /></THead>
          <TBody>{recent.length ? recent.map((request) => <TR key={request.id}><TD>{request.firstName} {request.lastName}<span className="block text-xs text-on-surface-variant">{request.code}</span></TD><TD>{formatDate(request.startDate)} – {formatDate(request.endDate)}</TD><TD>{request.days}</TD><TD><Badge tone="neutral">{request.status}</Badge></TD><TD><Link href={`/wfh/requests/${request.id}`} className="font-semibold text-primary">Review</Link></TD></TR>) : <TableEmpty colSpan={5}>No WFH requests have been submitted.</TableEmpty>}</TBody>
        </TableWrap>
      </Card>
      <Card><CardHeader title="WFH policy" subtitle="Company work-from-home guidelines" /><CardBody><p className="text-sm leading-relaxed text-on-surface-variant">Employees may request up to 12 WFH days per year. Requests should be submitted at least 3 business days in advance. Approval is subject to team capacity and role requirements.</p></CardBody></Card>
    </div>
  );
}
