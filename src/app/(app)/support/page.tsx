import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { activities, employees, supportTickets, ticketMessages } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatDateTime, pct, relativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Progress } from "@/components/ui/progress";
import {
  TableEmpty,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/table";
import {
  PRIORITY_META,
  SUPPORT_CATEGORIES,
  supportCategoryMeta,
} from "@/components/support/support-constants";
import { PriorityBadge, SupportCategoryLabel } from "@/components/support/ticket-badges";

export const metadata: Metadata = { title: "Support" };

const statusOrder = ["open", "in_progress", "resolved", "closed"] as const;

export default async function SupportDashboardPage() {
  await requireHr();

  const [
    statusRows,
    priorityRows,
    categoryRows,
    recentTickets,
    unassignedTickets,
    activeRows,
    messageRows,
    ticketActivity,
  ] = await Promise.all([
    db
      .select({ status: supportTickets.status, value: count() })
      .from(supportTickets)
      .groupBy(supportTickets.status),
    db
      .select({ priority: supportTickets.priority, value: count() })
      .from(supportTickets)
      .groupBy(supportTickets.priority),
    db
      .select({ category: supportTickets.category, value: count() })
      .from(supportTickets)
      .groupBy(supportTickets.category),
    db
      .select({
        id: supportTickets.id,
        subject: supportTickets.subject,
        category: supportTickets.category,
        priority: supportTickets.priority,
        status: supportTickets.status,
        updatedAt: supportTickets.updatedAt,
        requesterFirst: employees.firstName,
        requesterLast: employees.lastName,
        requesterAvatar: employees.avatarColor,
        assigneeFirst: sql<string | null>`(SELECT first_name FROM employees a WHERE a.id = ${supportTickets.assignedToId})`,
        assigneeLast: sql<string | null>`(SELECT last_name FROM employees a WHERE a.id = ${supportTickets.assignedToId})`,
      })
      .from(supportTickets)
      .innerJoin(employees, eq(supportTickets.employeeId, employees.id))
      .orderBy(desc(supportTickets.updatedAt))
      .limit(6),
    db
      .select({
        id: supportTickets.id,
        subject: supportTickets.subject,
        priority: supportTickets.priority,
        status: supportTickets.status,
        updatedAt: supportTickets.updatedAt,
        requesterFirst: employees.firstName,
        requesterLast: employees.lastName,
        requesterAvatar: employees.avatarColor,
      })
      .from(supportTickets)
      .innerJoin(employees, eq(supportTickets.employeeId, employees.id))
      .where(
        and(
          inArray(supportTickets.status, ["open", "in_progress"]),
          isNull(supportTickets.assignedToId),
        ),
      )
      .orderBy(desc(supportTickets.updatedAt))
      .limit(4),
    db
      .select({
        id: supportTickets.id,
        priority: supportTickets.priority,
        assignedToId: supportTickets.assignedToId,
      })
      .from(supportTickets)
      .where(inArray(supportTickets.status, ["open", "in_progress"])),
    db
      .select({
        ticketId: ticketMessages.ticketId,
        senderId: ticketMessages.senderId,
        createdAt: ticketMessages.createdAt,
        requesterId: supportTickets.employeeId,
        ticketCreatedAt: supportTickets.createdAt,
      })
      .from(ticketMessages)
      .innerJoin(supportTickets, eq(ticketMessages.ticketId, supportTickets.id))
      .orderBy(ticketMessages.createdAt),
    db
      .select({
        id: activities.id,
        message: activities.message,
        createdAt: activities.createdAt,
      })
      .from(activities)
      .where(eq(activities.type, "ticket"))
      .orderBy(desc(activities.createdAt))
      .limit(5),
  ]);

  const statusCounts = new Map(statusRows.map((row) => [row.status, Number(row.value)]));
  const priorityCounts = new Map(
    priorityRows.map((row) => [row.priority, Number(row.value)]),
  );
  const categoryCounts = new Map(
    categoryRows.map((row) => [row.category, Number(row.value)]),
  );
  const totalTickets = statusRows.reduce((total, row) => total + Number(row.value), 0);
  const openCount = statusCounts.get("open") ?? 0;
  const inProgressCount = statusCounts.get("in_progress") ?? 0;
  const resolvedCount = statusCounts.get("resolved") ?? 0;
  const closedCount = statusCounts.get("closed") ?? 0;

  const activeIds = new Set(activeRows.map((ticket) => ticket.id));
  const repliedTicketIds = new Set<number>();
  const firstReplyByTicket = new Map<number, Date>();
  const ticketCreatedById = new Map<number, Date>();

  for (const row of messageRows) {
    ticketCreatedById.set(row.ticketId, row.ticketCreatedAt);
    if (row.senderId !== row.requesterId) {
      repliedTicketIds.add(row.ticketId);
      if (!firstReplyByTicket.has(row.ticketId)) {
        firstReplyByTicket.set(row.ticketId, row.createdAt);
      }
    }
  }

  const responseDurations: number[] = [];
  for (const [ticketId, replyAt] of firstReplyByTicket) {
    const createdAt = ticketCreatedById.get(ticketId);
    if (!createdAt) continue;
    const diffHours = (replyAt.getTime() - createdAt.getTime()) / 3_600_000;
    if (diffHours >= 0) responseDurations.push(diffHours);
  }
  const avgFirstResponse = responseDurations.length
    ? responseDurations.reduce((total, value) => total + value, 0) /
      responseDurations.length
    : null;

  const awaitingReply = [...activeIds].filter((id) => !repliedTicketIds.has(id)).length;
  const urgentActive = activeRows.filter((ticket) => ticket.priority === "urgent").length;
  const unassignedActive = activeRows.filter((ticket) => !ticket.assignedToId).length;
  const replyRate = pct(repliedTicketIds.size, Math.max(totalTickets, 1));

  const categories = categoryRows
    .map((row) => ({ category: row.category, value: Number(row.value) }))
    .sort((a, b) => b.value - a.value);
  const categoryMax = Math.max(1, ...categories.map((row) => row.value));

  const helpCategories = SUPPORT_CATEGORIES.filter((category) =>
    [
      "IT & Equipment",
      "Software Access",
      "Payroll",
      "Facilities",
      "Policy",
      "Leave & Benefits",
    ].includes(category.value),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Help · Support"
        title="Support dashboard"
        description="The People & Operations helpdesk in one view — what is open, what needs a reply, and where the team is spending its attention."
        actions={
          <>
            <Link href="/support/tickets?status=open" className={buttonClass("primary", "md")}>
              <Icon name="mark_email_unread" className="!text-[18px]" />
              Review open tickets
            </Link>
            <Link href="/support/tickets" className={buttonClass("secondary", "md")}>
              All tickets
            </Link>
            <Link href="/support/tickets/new" className={buttonClass("ghost", "md")}>
              <Icon name="add" className="!text-[18px]" />
              Raise ticket
            </Link>
          </>
        }
      />

      <section aria-label="Support overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open"
          value={openCount}
          icon="mark_email_unread"
          tone="amber"
          caption={`${awaitingReply} active tickets awaiting a first reply`}
          trend={`${urgentActive} urgent`}
          trendTone={urgentActive ? "down" : "flat"}
        />
        <StatCard
          label="In progress"
          value={inProgressCount}
          icon="pending_actions"
          tone="green"
          caption="Being worked on by the team"
          trend={`${unassignedActive} unassigned`}
          trendTone="flat"
        />
        <StatCard
          label="Resolved"
          value={resolvedCount}
          icon="task_alt"
          tone="green"
          caption="Answered and closed the loop"
          trend={`${replyRate}% have a reply`}
        />
        <StatCard
          label="Closed"
          value={closedCount}
          icon="lock"
          tone="cream"
          caption="Archived conversations"
          trend={`${totalTickets} total tickets`}
          trendTone="flat"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader
              title="Recent tickets"
              subtitle="The latest conversations across the helpdesk"
              action={
                <Link href="/support/tickets" className="text-xs font-bold text-primary hover:underline">
                  View all
                </Link>
              }
            />
            <TableWrap className="mt-3">
              <THead>
                <TH>Requester</TH>
                <TH>Subject</TH>
                <TH>Category</TH>
                <TH>Priority</TH>
                <TH>Status</TH>
                <TH>Assignee</TH>
                <TH>Updated</TH>
              </THead>
              <TBody>
                {recentTickets.length === 0 ? (
                  <TableEmpty colSpan={7}>
                    No support tickets yet. When someone raises one, it will appear here.
                  </TableEmpty>
                ) : (
                  recentTickets.map((ticket) => (
                    <TR key={ticket.id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            firstName={ticket.requesterFirst}
                            lastName={ticket.requesterLast}
                            color={ticket.requesterAvatar}
                            size="sm"
                          />
                          <span className="text-sm font-semibold text-on-surface">
                            {ticket.requesterFirst} {ticket.requesterLast}
                          </span>
                        </div>
                      </TD>
                      <TD>
                        <Link
                          href={`/support/tickets/${ticket.id}`}
                          className="block max-w-[230px] truncate text-sm font-semibold text-on-surface hover:text-primary"
                        >
                          {ticket.subject}
                        </Link>
                        <span className="text-[11px] font-semibold text-on-surface-variant">
                          TKT-{String(ticket.id).padStart(4, "0")}
                        </span>
                      </TD>
                      <TD>
                        <SupportCategoryLabel category={ticket.category} />
                      </TD>
                      <TD>
                        <PriorityBadge priority={ticket.priority} />
                      </TD>
                      <TD>
                        <StatusBadge status={ticket.status} />
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-on-surface-variant">
                        {ticket.assigneeFirst
                          ? `${ticket.assigneeFirst} ${ticket.assigneeLast ?? ""}`
                          : "Unassigned"}
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-on-surface-variant">
                        {relativeTime(ticket.updatedAt)}
                      </TD>
                    </TR>
                  ))
                )}
              </TBody>
            </TableWrap>
          </Card>

          <Card>
            <CardHeader
              title="Help centre"
              subtitle="Jump into the categories people ask about most"
              action={
                <Link href="/support/tickets" className="text-xs font-bold text-primary hover:underline">
                  All tickets
                </Link>
              }
            />
            <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
              {helpCategories.map((category) => (
                <Link
                  key={category.value}
                  href={`/support/tickets?category=${encodeURIComponent(category.value)}`}
                  className="group rounded-[12px] border border-outline-variant/20 bg-surface-container-low p-4 transition-all hover:border-primary/30 hover:bg-primary-fixed/15"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-surface-container-lowest text-primary">
                      <Icon name={category.icon} className="!text-[19px]" />
                    </span>
                    <Badge tone="neutral">
                      {categoryCounts.get(category.value) ?? 0}
                    </Badge>
                  </div>
                  <p className="mt-3 text-sm font-bold text-on-surface group-hover:text-primary">
                    {category.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-on-surface-variant">
                    {category.description}
                  </p>
                </Link>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Response health" subtitle="How the queue is moving" />
            <div className="space-y-4 p-6">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-on-surface">Tickets with a reply</span>
                  <span className="font-bold text-primary">{replyRate}%</span>
                </div>
                <Progress value={replyRate} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[12px] bg-surface-container-low p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Awaiting reply
                  </p>
                  <p className="mt-1 font-headline text-2xl font-bold text-tertiary">
                    {awaitingReply}
                  </p>
                </div>
                <div className="rounded-[12px] bg-surface-container-low p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Avg. first reply
                  </p>
                  <p className="mt-1 font-headline text-2xl font-bold text-on-surface">
                    {avgFirstResponse === null
                      ? "—"
                      : avgFirstResponse < 1
                        ? "<1h"
                        : `${avgFirstResponse.toFixed(1)}h`}
                  </p>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-on-surface-variant">
                Measured from the ticket description to the first reply from someone
                other than the requester.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader title="Priority distribution" subtitle="Across all tickets" />
            <div className="grid grid-cols-2 gap-3 p-6">
              {(["urgent", "high", "medium", "low"] as const).map((priority) => {
                const meta = PRIORITY_META[priority];
                const value = priorityCounts.get(priority) ?? 0;
                return (
                  <div key={priority} className="rounded-[12px] bg-surface-container-low p-3.5">
                    <div className="flex items-center gap-1.5">
                      <Icon
                        name={meta.icon}
                        className={
                          priority === "urgent"
                            ? "!text-[15px] text-error"
                            : priority === "high"
                              ? "!text-[15px] text-tertiary"
                              : "!text-[15px] text-on-surface-variant"
                        }
                      />
                      <p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                        {meta.label}
                      </p>
                    </div>
                    <p className="mt-1 font-headline text-2xl font-bold text-on-surface">{value}</p>
                    <Progress
                      value={pct(value, Math.max(totalTickets, 1))}
                      className="mt-2 h-1.5"
                      barClassName={
                        priority === "urgent"
                          ? "bg-error"
                          : priority === "high"
                            ? "bg-tertiary"
                            : "bg-primary"
                      }
                    />
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="Tickets by category" subtitle="Where the questions come from" />
            <div className="space-y-3.5 p-6">
              {categories.length === 0 ? (
                <p className="text-sm text-on-surface-variant">No tickets recorded yet.</p>
              ) : (
                categories.slice(0, 6).map((row) => {
                  const meta = supportCategoryMeta(row.category);
                  return (
                    <div key={row.category}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                        <span className="flex min-w-0 items-center gap-1.5 font-semibold text-on-surface">
                          <Icon name={meta.icon} className="!text-[15px] text-on-surface-variant" />
                          <span className="truncate">{row.category}</span>
                        </span>
                        <span className="font-bold text-on-surface-variant">{row.value}</span>
                      </div>
                      <Progress
                        value={pct(row.value, categoryMax)}
                        className="h-1.5"
                        barClassName="bg-primary/80"
                      />
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="border-tertiary-container/30">
            <CardHeader
              title="Unassigned tickets"
              subtitle="Active conversations without an owner"
              action={<Badge tone="warning">{unassignedActive}</Badge>}
            />
            <div className="space-y-3 p-5">
              {unassignedTickets.length === 0 ? (
                <div className="flex items-center gap-2 rounded-[12px] bg-surface-container-low px-4 py-5 text-sm text-on-surface-variant">
                  <Icon name="task_alt" className="text-primary" />
                  Every active ticket has an owner.
                </div>
              ) : (
                unassignedTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="rounded-[12px] border border-outline-variant/25 bg-surface-container-lowest p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/support/tickets/${ticket.id}`}
                          className="block truncate text-sm font-bold text-on-surface hover:text-primary"
                        >
                          {ticket.subject}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-on-surface-variant">
                          {ticket.requesterFirst} {ticket.requesterLast} ·{" "}
                          {relativeTime(ticket.updatedAt)}
                        </p>
                      </div>
                      <PriorityBadge priority={ticket.priority} />
                    </div>
                    <Link
                      href={`/support/tickets/${ticket.id}`}
                      className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                    >
                      Assign and reply
                      <Icon name="arrow_forward" className="!text-[14px]" />
                    </Link>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader title="Ticket activity" subtitle="The latest helpdesk updates" />
        <div className="grid grid-cols-1 gap-1 p-4 lg:grid-cols-2">
          {ticketActivity.length === 0 ? (
            <p className="px-2 py-4 text-sm text-on-surface-variant">
              No ticket activity recorded yet.
            </p>
          ) : (
            ticketActivity.map((item) => (
              <div key={item.id} className="flex items-start gap-3 rounded-[10px] px-2 py-2.5 hover:bg-surface-container-low/60">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                  <Icon name="support_agent" className="!text-[17px]" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm leading-snug text-on-surface">{item.message}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {formatDateTime(item.createdAt)} · {relativeTime(item.createdAt)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
