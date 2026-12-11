import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { wfhRequests } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export default async function MyWfhPage() {
  const user = await requireEmployee();
  const requests = await db
    .select()
    .from(wfhRequests)
    .where(eq(wfhRequests.employeeId, user.employeeId))
    .orderBy(desc(wfhRequests.createdAt))
    .limit(12);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self service · Time off"
        title="Work from home"
        description="Submit remote-work requests and see your approval history."
        actions={<Link href="/me/wfh/apply" className={buttonClass("primary", "md")}>Request WFH</Link>}
      />
      <Card>
        <CardHeader title="My requests" subtitle="Pending and decided work-from-home requests" />
        <CardBody>
          {requests.length ? (
            <ul className="divide-y divide-outline-variant/20">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold">{request.days} remote day{request.days === 1 ? "" : "s"}</p>
                    <p className="text-xs text-on-surface-variant">{formatDate(request.startDate)} – {formatDate(request.endDate)}</p>
                    <p className="mt-1 text-xs text-on-surface-variant">{request.reason}</p>
                  </div>
                  <Badge tone="neutral">{request.status}</Badge>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-on-surface-variant">You have not submitted any WFH requests.</p>}
        </CardBody>
      </Card>
    </div>
  );
}
