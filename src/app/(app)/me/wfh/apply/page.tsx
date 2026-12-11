import Link from "next/link";
import { and, eq, gte, inArray } from "drizzle-orm";
import { db } from "@/db";
import { wfhRequests } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { ApplyWfhForm } from "@/components/leave/apply-wfh-form";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";

export default async function ApplyForWfhPage() {
  const user = await requireEmployee();
  const rows = await db
    .select({
      id: wfhRequests.id,
      startDate: wfhRequests.startDate,
      endDate: wfhRequests.endDate,
      status: wfhRequests.status,
    })
    .from(wfhRequests)
    .where(
      and(
        eq(wfhRequests.employeeId, user.employeeId),
        inArray(wfhRequests.status, ["pending", "approved"]),
        gte(wfhRequests.endDate, todayISO()),
      ),
    )
    .orderBy(wfhRequests.startDate);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Work from home · New request"
        title="Request work from home"
        description="Pick the dates and tell your approver what they need to know."
        actions={<Link href="/me/wfh" className={buttonClass("ghost", "md")}>Back to WFH</Link>}
      />
      <ApplyWfhForm today={todayISO()} booked={rows} />
    </div>
  );
}
