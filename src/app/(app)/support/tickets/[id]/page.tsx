import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { employees, supportTickets, ticketMessages } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { replyTicketAction, updateTicketAction } from "@/lib/actions/support";
import { TicketThread, type ThreadMessage } from "@/components/support/ticket-thread";
import { ReplyForm } from "@/components/support/reply-form";
import { PRIORITY_META, TICKET_PRIORITIES, TICKET_STATUSES } from "@/components/support/support-constants";
import { PriorityBadge, SupportCategoryLabel } from "@/components/support/ticket-badges";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/form";

export const metadata: Metadata = { title: "Support ticket details" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }

export default async function SupportTicketDetailPage(props: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireHr();
  const [{ id: rawId }, search] = await Promise.all([props.params, props.searchParams]);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [ticketRows, messages, hrEmployees] = await Promise.all([
    db.select({
      id: supportTickets.id, subject: supportTickets.subject, category: supportTickets.category,
      priority: supportTickets.priority, status: supportTickets.status, description: supportTickets.description,
      assignedToId: supportTickets.assignedToId, createdAt: supportTickets.createdAt, updatedAt: supportTickets.updatedAt,
      employeeId: employees.id, firstName: employees.firstName, lastName: employees.lastName, avatarColor: employees.avatarColor,
    }).from(supportTickets).innerJoin(employees, eq(supportTickets.employeeId, employees.id)).where(eq(supportTickets.id, id)).limit(1),
    db.select({ id: ticketMessages.id, body: ticketMessages.body, createdAt: ticketMessages.createdAt, firstName: employees.firstName, lastName: employees.lastName, avatarColor: employees.avatarColor, role: employees.role }).from(ticketMessages).innerJoin(employees, eq(ticketMessages.senderId, employees.id)).where(eq(ticketMessages.ticketId, id)).orderBy(asc(ticketMessages.createdAt)),
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName }).from(employees).where(eq(employees.role, "hr_admin")).orderBy(employees.firstName, employees.lastName),
  ]);
  const ticket = ticketRows[0];
  if (!ticket) notFound();
  const threadMessages: ThreadMessage[] = messages;
  const success = one(search.success);
  const error = one(search.error);
  const returnTo = `/support/tickets/${id}`;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={`Support · HR-${String(id).padStart(4, "0")}`} title={ticket.subject} description={`Opened ${formatDateTime(ticket.createdAt)} · Last updated ${formatDateTime(ticket.updatedAt)}`} actions={<Link href="/support/tickets" className={buttonClass("ghost", "md")}>Back to queue</Link>} />
      {success ? <Alert tone="success" title="Ticket updated">The ticket conversation and status are current.</Alert> : null}
      {error ? <Alert tone="danger" title="Action could not be completed">Check the submitted status, priority, assignee and ticket details.</Alert> : null}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card><CardBody className="flex flex-wrap items-center gap-2"><StatusBadge status={ticket.status} /><PriorityBadge priority={ticket.priority} /><SupportCategoryLabel category={ticket.category} /></CardBody></Card>
          <TicketThread description={ticket.description} createdAt={ticket.createdAt} requester={{ firstName: ticket.firstName, lastName: ticket.lastName, avatarColor: ticket.avatarColor }} messages={threadMessages} />
          {ticket.status !== "closed" ? <Card><CardBody><h2 className="mb-4 font-headline text-lg font-bold">Reply to requester</h2><ReplyForm action={replyTicketAction} ticketId={id} returnTo={returnTo} /></CardBody></Card> : <Alert tone="info" title="Ticket closed">This conversation is closed and cannot receive further replies.</Alert>}
        </div>
        <div className="space-y-5">
          <Card><CardHeader title="Ticket management" subtitle="Assign an owner and update the status" /><CardBody><form action={updateTicketAction} className="space-y-4">
            <input type="hidden" name="ticketId" value={id} />
            <Field label="Status" htmlFor="status"><Select id="status" name="status" defaultValue={ticket.status}>{TICKET_STATUSES.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}</Select></Field>
            <Field label="Priority" htmlFor="priority"><Select id="priority" name="priority" defaultValue={ticket.priority}>{TICKET_PRIORITIES.map((priority) => <option key={priority} value={priority}>{PRIORITY_META[priority].label}</option>)}</Select></Field>
            <Field label="Assigned to" htmlFor="assignedToId"><Select id="assignedToId" name="assignedToId" defaultValue={ticket.assignedToId ? String(ticket.assignedToId) : ""}><option value="">Unassigned</option>{hrEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>)}</Select></Field>
            <Button type="submit" className="w-full">Save ticket updates</Button>
          </form></CardBody></Card>
          <Card><CardHeader title="Requester" /><CardBody><p className="font-semibold">{ticket.firstName} {ticket.lastName}</p><Link href={`/employees/${ticket.employeeId}`} className="mt-3 inline-flex text-sm font-bold text-primary hover:underline">Open employee profile</Link><p className="mt-3 text-xs text-on-surface-variant">Ticket #{id} · {ticket.category}</p></CardBody></Card>
        </div>
      </div>
    </div>
  );
}
