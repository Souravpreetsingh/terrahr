import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { supportTickets } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export default async function MySupportPage() {
  const user = await requireEmployee();
  const tickets = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.employeeId, user.employeeId))
    .orderBy(desc(supportTickets.updatedAt))
    .limit(15);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self service · Help"
        title="My support tickets"
        description="Get help from People & Operations and follow your open conversations."
        actions={<Link href="/me/support/tickets/new" className={buttonClass("primary", "md")}>Raise a ticket</Link>}
      />
      <Card>
        <CardHeader title="Recent tickets" subtitle="Your support history" />
        <CardBody>
          {tickets.length ? (
            <ul className="divide-y divide-outline-variant/20">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold">{ticket.subject}</p>
                    <p className="text-xs text-on-surface-variant">{ticket.category} · Updated {formatDateTime(ticket.updatedAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone="neutral">{ticket.status.replace("_", " ")}</Badge>
                    <Link href={`/me/support/tickets/${ticket.id}`} className="text-sm font-semibold text-primary hover:underline">Open</Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-on-surface-variant">You have not raised any support tickets.</p>}
        </CardBody>
      </Card>
    </div>
  );
}
