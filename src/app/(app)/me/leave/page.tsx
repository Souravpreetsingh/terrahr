import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { leaveBalances, leaveRequests, leaveTypes } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { formatDate, todayISO } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export default async function MyLeavePage() {
  const user = await requireEmployee();
  const year = Number(todayISO().slice(0, 4));
  const [balances, requests] = await Promise.all([
    db
      .select({
        id: leaveTypes.id,
        name: leaveTypes.name,
        quota: leaveTypes.annualQuota,
        allocated: leaveBalances.allocated,
        used: leaveBalances.used,
        pending: leaveBalances.pending,
      })
      .from(leaveTypes)
      .leftJoin(
        leaveBalances,
        and(
          eq(leaveBalances.leaveTypeId, leaveTypes.id),
          eq(leaveBalances.employeeId, user.employeeId),
          eq(leaveBalances.year, year),
        ),
      ),
    db
      .select({
        id: leaveRequests.id,
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        days: leaveRequests.days,
        status: leaveRequests.status,
        type: leaveTypes.name,
      })
      .from(leaveRequests)
      .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
      .where(eq(leaveRequests.employeeId, user.employeeId))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(8),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self service · Time off"
        title="My leave"
        description="Check your available balance and follow the status of your requests."
        actions={<Link href="/me/leave/apply" className={buttonClass("primary", "md")}>Apply for leave</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {balances.map((balance) => {
          const allocated = balance.allocated ?? balance.quota;
          const used = balance.used ?? 0;
          const pending = balance.pending ?? 0;
          return (
            <Card key={balance.id}>
              <CardBody>
                <p className="text-sm font-bold">{balance.name}</p>
                <p className="mt-2 font-headline text-2xl font-bold text-primary">
                  {balance.quota === 0 ? "Unlimited" : Math.max(0, allocated - used - pending)}
                </p>
                {balance.quota !== 0 ? (
                  <p className="text-xs text-on-surface-variant">of {allocated} days available · {used} used · {pending} pending</p>
                ) : <p className="text-xs text-on-surface-variant">No annual limit</p>}
              </CardBody>
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHeader title="Recent requests" subtitle="Your latest leave applications" />
        <CardBody>
          {requests.length ? (
            <ul className="divide-y divide-outline-variant/20">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold">{request.type} · {request.days} day{request.days === 1 ? "" : "s"}</p>
                    <p className="text-xs text-on-surface-variant">{formatDate(request.startDate)} – {formatDate(request.endDate)}</p>
                  </div>
                  <Badge tone="neutral">{request.status}</Badge>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-on-surface-variant">You have not submitted any leave requests.</p>}
        </CardBody>
      </Card>
    </div>
  );
}
