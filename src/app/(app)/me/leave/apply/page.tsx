import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { leaveBalances, leaveTypes } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { ApplyLeaveForm, type LeaveTypeOption } from "@/components/leave/apply-leave-form";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";

export default async function ApplyForLeavePage() {
  const user = await requireEmployee();
  const year = Number(todayISO().slice(0, 4));
  const rows = await db
    .select({
      id: leaveTypes.id,
      name: leaveTypes.name,
      code: leaveTypes.code,
      color: leaveTypes.color,
      paid: leaveTypes.paid,
      annualQuota: leaveTypes.annualQuota,
      requiresApproval: leaveTypes.requiresApproval,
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
    );
  const types: LeaveTypeOption[] = rows.map((row) => ({
    ...row,
    allocated: row.allocated ?? (row.annualQuota === 0 ? 12 : row.annualQuota),
    used: row.used ?? 0,
    pending: row.pending ?? 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My leave · New request"
        title="Apply for leave"
        description="Choose a leave type and date range. Your available balance is checked before submission."
        actions={<Link href="/me/leave" className={buttonClass("ghost", "md")}>Back to leave</Link>}
      />
      <ApplyLeaveForm types={types} today={todayISO()} />
    </div>
  );
}
