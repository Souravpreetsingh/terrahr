import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, supportTickets } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PriorityBadge, SupportCategoryLabel } from "@/components/support/ticket-badges";
import { TICKET_STATUSES, TICKET_PRIORITIES } from "@/components/support/support-constants";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Support tickets" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }

export default async function SupportTicketsPage(props: { searchParams: SearchParams }) {
  await requireHr();
  const search = await props.searchParams;
  const status = one(search.status);
  const priority = one(search.priority);
  const filters = [];
  if ((TICKET_STATUSES as readonly string[]).includes(status)) filters.push(eq(supportTickets.status, status as "open" | "in_progress" | "resolved" | "closed"));
  if ((TICKET_PRIORITIES as readonly string[]).includes(priority)) filters.push(eq(supportTickets.priority, priority as "low" | "medium" | "high" | "urgent"));
  const tickets = await db.select({
    id: supportTickets.id, subject: supportTickets.subject, category: supportTickets.category,
    priority: supportTickets.priority, status: supportTickets.status, updatedAt: supportTickets.updatedAt,
    firstName: employees.firstName, lastName: employees.lastName, code: employees.code,
  }).from(supportTickets).innerJoin(employees, eq(supportTickets.employeeId, employees.id))
    .where(filters.length ? and(...filters) : undefined).orderBy(desc(supportTickets.updatedAt));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Help · Queue" title="Support tickets" description="Triage employee requests, track ownership and continue each conversation." actions={<><Link href="/support" className={buttonClass("ghost", "md")}>Dashboard</Link><Link href="/support/tickets/new" className={buttonClass("primary", "md")}>Raise ticket</Link></>} />
      <div className="flex flex-wrap gap-2">
        <Link href="/support/tickets" className={buttonClass(!status ? "primary" : "secondary", "sm")}>All statuses</Link>
        {TICKET_STATUSES.map((item) => <Link key={item} href={`/support/tickets?status=${item}`} className={buttonClass(status === item ? "primary" : "secondary", "sm")}>{item.replace("_", " ")}</Link>)}
        <Link href="/support/tickets?priority=urgent" className={buttonClass(priority === "urgent" ? "primary" : "ghost", "sm")}>Urgent</Link>
      </div>
      <Card>
        {!tickets.length ? <EmptyState icon="support_agent" title="No tickets match this view" description="Try another status filter or raise a ticket for the team." /> : (
          <TableWrap><THead><TH>Ticket</TH><TH>Requester</TH><TH>Category</TH><TH>Priority</TH><TH>Status</TH><TH>Updated</TH><TH /></THead><TBody>
            {tickets.map((ticket) => <TR key={ticket.id}><TD><span className="font-semibold">{ticket.subject}</span><span className="block text-xs text-on-surface-variant">HR-{String(ticket.id).padStart(4, "0")}</span></TD><TD>{ticket.firstName} {ticket.lastName}<span className="block text-xs text-on-surface-variant">{ticket.code}</span></TD><TD><SupportCategoryLabel category={ticket.category} /></TD><TD><PriorityBadge priority={ticket.priority} /></TD><TD><StatusBadge status={ticket.status} /></TD><TD>{formatDateTime(ticket.updatedAt)}</TD><TD><Link href={`/support/tickets/${ticket.id}`} className="text-xs font-bold text-primary hover:underline">Open</Link></TD></TR>)}
          </TBody></TableWrap>
        )}
      </Card>
    </div>
  );
}
