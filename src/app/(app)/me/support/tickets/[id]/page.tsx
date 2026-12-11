import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { employees, supportTickets, ticketMessages } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { replyTicketAction } from "@/lib/actions/support";
import { TicketThread, type ThreadMessage } from "@/components/support/ticket-thread";
import { ReplyForm } from "@/components/support/reply-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export default async function MySupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireEmployee();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [ticketRows, messages] = await Promise.all([
    db
      .select({
        id: supportTickets.id,
        subject: supportTickets.subject,
        category: supportTickets.category,
        priority: supportTickets.priority,
        status: supportTickets.status,
        description: supportTickets.description,
        createdAt: supportTickets.createdAt,
        firstName: employees.firstName,
        lastName: employees.lastName,
        avatarColor: employees.avatarColor,
      })
      .from(supportTickets)
      .innerJoin(employees, eq(supportTickets.employeeId, employees.id))
      .where(and(eq(supportTickets.id, id), eq(supportTickets.employeeId, user.employeeId)))
      .limit(1),
    db
      .select({
        id: ticketMessages.id,
        body: ticketMessages.body,
        createdAt: ticketMessages.createdAt,
        firstName: employees.firstName,
        lastName: employees.lastName,
        avatarColor: employees.avatarColor,
        role: employees.role,
      })
      .from(ticketMessages)
      .innerJoin(employees, eq(ticketMessages.senderId, employees.id))
      .where(eq(ticketMessages.ticketId, id))
      .orderBy(asc(ticketMessages.createdAt)),
  ]);
  const ticket = ticketRows[0];
  if (!ticket) notFound();

  const threadMessages: ThreadMessage[] = messages.map((message) => ({
    ...message,
    avatarColor: message.avatarColor,
  }));
  const returnTo = `/me/support/tickets/${ticket.id}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My support · Ticket"
        title={ticket.subject}
        description={`Opened ${formatDateTime(ticket.createdAt)} · ${ticket.category}`}
        actions={<Link href="/me/support" className={buttonClass("ghost", "md")}>Back to tickets</Link>}
      />
      <Card>
        <CardBody className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">{ticket.status.replace("_", " ")}</Badge>
          <Badge tone="neutral">{ticket.priority} priority</Badge>
        </CardBody>
      </Card>
      <TicketThread
        description={ticket.description}
        createdAt={ticket.createdAt}
        requester={{
          firstName: ticket.firstName,
          lastName: ticket.lastName,
          avatarColor: ticket.avatarColor,
        }}
        messages={threadMessages}
      />
      {ticket.status !== "closed" ? (
        <Card>
          <CardBody>
            <h2 className="mb-4 font-headline text-lg font-bold">Reply to this ticket</h2>
            <ReplyForm action={replyTicketAction} ticketId={ticket.id} returnTo={returnTo} />
          </CardBody>
        </Card>
      ) : (
        <p className="text-sm text-on-surface-variant">This ticket is closed and can no longer receive replies.</p>
      )}
    </div>
  );
}
