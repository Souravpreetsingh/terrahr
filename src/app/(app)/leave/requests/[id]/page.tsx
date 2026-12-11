import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, leaveRequests, leaveTypes } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { decideLeaveAction } from "@/lib/actions/leave";
import { DecisionForm } from "@/components/leave/decision-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Leave request review" };

export default async function LeaveRequestDetailPage({ params, searchParams }: PageProps<"/leave/requests/[id]">) {
  await assertHr();
  const [{ id: rawId }, search] = await Promise.all([params, searchParams]);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const rows = await db
    .select({
      id: leaveRequests.id,
      employeeId: leaveRequests.employeeId,
      firstName: employees.firstName,
      lastName: employees.lastName,
      code: employees.code,
      jobTitle: employees.jobTitle,
      type: leaveTypes.name,
      startDate: leaveRequests.startDate,
      endDate: leaveRequests.endDate,
      days: leaveRequests.days,
      reason: leaveRequests.reason,
      status: leaveRequests.status,
      decisionNote: leaveRequests.decisionNote,
      decidedAt: leaveRequests.decidedAt,
    })
    .from(leaveRequests)
    .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
    .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
    .where(eq(leaveRequests.id, id))
    .limit(1);
  const request = rows[0];
  if (!request) notFound();
  const action = decideLeaveAction.bind(null, id);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Leave review" title={`${request.firstName} ${request.lastName}`} description={`${request.code} · ${request.jobTitle}`} actions={<Link href="/leave/requests" className={buttonClass("secondary", "md")}>Back to requests</Link>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader title={`${request.type} · ${request.days} day${request.days === 1 ? "" : "s"}`} subtitle={`${formatDate(request.startDate)} – ${formatDate(request.endDate)}`} />
          <CardBody className="space-y-4">
            <div className="flex items-center gap-2"><span className="text-sm font-semibold">Status</span><Badge tone="neutral">{request.status}</Badge></div>
            <div><h2 className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Employee reason</h2><p className="mt-1 whitespace-pre-wrap text-sm">{request.reason}</p></div>
            {request.decisionNote ? <div><h2 className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">Decision note</h2><p className="mt-1 whitespace-pre-wrap text-sm">{request.decisionNote}</p></div> : null}
            {request.decidedAt ? <p className="text-xs text-on-surface-variant">Decision recorded {request.decidedAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p> : null}
          </CardBody>
        </Card>
        <Card><CardBody>
          {request.status === "pending"
            ? <DecisionForm action={action} redirectTo={`/leave/requests/${id}`} error={typeof search.error === "string" ? search.error : undefined} />
            : <p className="text-sm text-on-surface-variant">This request has already been decided and cannot be changed here.</p>}
        </CardBody></Card>
      </div>
    </div>
  );
}
