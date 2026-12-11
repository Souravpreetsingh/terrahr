import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, desc, eq, gte, ne, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  departments,
  employees,
  expenseClaims,
} from "@/db/schema";
import { requireHr } from "@/lib/auth";
import {
  formatDate,
  formatINR,
  monthStartISO,
  pct,
  relativeTime,
  todayISO,
} from "@/lib/utils";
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
import { expenseCategoryMeta } from "@/components/expenses/expense-constants";

export const metadata: Metadata = { title: "Expenses" };

const categoryBars = ["bg-primary", "bg-tertiary", "bg-secondary", "bg-primary/70", "bg-tertiary/70"];

export default async function ExpensesDashboardPage() {
  await requireHr();

  const today = todayISO();
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const trendStart = monthStartISO(-3);

  const [
    pendingAgg,
    approvedAgg,
    reimbursedAgg,
    rejectedAgg,
    categoryRows,
    trendRows,
    pendingQueue,
    recentClaims,
    expenseActivity,
  ] = await Promise.all([
    db
      .select({ value: count(), total: sum(expenseClaims.amount) })
      .from(expenseClaims)
      .where(eq(expenseClaims.status, "pending")),
    db
      .select({ value: count(), total: sum(expenseClaims.amount) })
      .from(expenseClaims)
      .where(
        and(
          gte(expenseClaims.expenseDate, yearStart),
          ne(expenseClaims.status, "draft"),
          ne(expenseClaims.status, "pending"),
          ne(expenseClaims.status, "rejected"),
        ),
      ),
    db
      .select({ value: count(), total: sum(expenseClaims.amount) })
      .from(expenseClaims)
      .where(eq(expenseClaims.status, "reimbursed")),
    db
      .select({ value: count(), total: sum(expenseClaims.amount) })
      .from(expenseClaims)
      .where(eq(expenseClaims.status, "rejected")),
    db
      .select({
        category: expenseClaims.category,
        total: sum(expenseClaims.amount),
        value: count(),
      })
      .from(expenseClaims)
      .where(
        and(
          gte(expenseClaims.expenseDate, yearStart),
          ne(expenseClaims.status, "draft"),
        ),
      )
      .groupBy(expenseClaims.category),
    db
      .select({
        expenseDate: expenseClaims.expenseDate,
        amount: expenseClaims.amount,
      })
      .from(expenseClaims)
      .where(
        and(
          gte(expenseClaims.expenseDate, trendStart),
          ne(expenseClaims.status, "draft"),
        ),
      ),
    db
      .select({
        id: expenseClaims.id,
        title: expenseClaims.title,
        category: expenseClaims.category,
        amount: expenseClaims.amount,
        createdAt: expenseClaims.createdAt,
        firstName: employees.firstName,
        lastName: employees.lastName,
        avatarColor: employees.avatarColor,
        department: departments.name,
      })
      .from(expenseClaims)
      .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .where(eq(expenseClaims.status, "pending"))
      .orderBy(asc(expenseClaims.createdAt))
      .limit(5),
    db
      .select({
        id: expenseClaims.id,
        title: expenseClaims.title,
        category: expenseClaims.category,
        amount: expenseClaims.amount,
        expenseDate: expenseClaims.expenseDate,
        status: expenseClaims.status,
        firstName: employees.firstName,
        lastName: employees.lastName,
        avatarColor: employees.avatarColor,
      })
      .from(expenseClaims)
      .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
      .orderBy(desc(expenseClaims.createdAt))
      .limit(6),
    db
      .select({
        id: activities.id,
        message: activities.message,
        createdAt: activities.createdAt,
      })
      .from(activities)
      .where(eq(activities.type, "expense"))
      .orderBy(desc(activities.createdAt))
      .limit(5),
  ]);

  const pendingCount = Number(pendingAgg[0]?.value ?? 0);
  const pendingTotal = Number(pendingAgg[0]?.total ?? 0);
  const approvedCount = Number(approvedAgg[0]?.value ?? 0);
  const approvedTotal = Number(approvedAgg[0]?.total ?? 0);
  const reimbursedCount = Number(reimbursedAgg[0]?.value ?? 0);
  const reimbursedTotal = Number(reimbursedAgg[0]?.total ?? 0);
  const rejectedCount = Number(rejectedAgg[0]?.value ?? 0);
  const rejectedTotal = Number(rejectedAgg[0]?.total ?? 0);

  const categories = categoryRows
    .map((row) => ({
      category: row.category,
      total: Number(row.total ?? 0),
      value: Number(row.value),
    }))
    .sort((a, b) => b.total - a.total);
  const categoryTotal = categories.reduce((total, row) => total + row.total, 0);

  const monthly = Array.from({ length: 4 }, (_, index) => {
    const start = monthStartISO(index - 3);
    return {
      key: start.slice(0, 7),
      label: new Intl.DateTimeFormat("en-IN", {
        month: "short",
        timeZone: "UTC",
      }).format(new Date(`${start}T12:00:00Z`)),
      amount: 0,
      count: 0,
    };
  });
  for (const row of trendRows) {
    const bucket = monthly.find((month) => month.key === row.expenseDate.slice(0, 7));
    if (bucket) {
      bucket.amount += row.amount;
      bucket.count += 1;
    }
  }
  const monthlyTotal = monthly.reduce((total, month) => total + month.amount, 0);
  const monthlyCount = monthly.reduce((total, month) => total + month.count, 0);
  const maxMonthly = Math.max(1, ...monthly.map((month) => month.amount));

  const todayStart = new Date(`${todayISO()}T00:00:00Z`).getTime();
  const oldestPendingDays = pendingQueue[0]
    ? Math.max(
        0,
        Math.floor(
          (todayStart - new Date(pendingQueue[0].createdAt).getTime()) / 86_400_000,
        ),
      )
    : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Money · Expenses"
        title="Expense dashboard"
        description="Monitor organisation-wide claims, decisions and reimbursements. Every number here comes straight from the claims ledger."
        actions={
          <>
            <Link href="/expenses/claims?status=pending" className={buttonClass("primary", "md")}>
              <Icon name="fact_check" className="!text-[18px]" />
              Review pending
            </Link>
            <Link href="/expenses/claims" className={buttonClass("secondary", "md")}>
              All claims
            </Link>
            <Link href="/expenses/claims/new" className={buttonClass("ghost", "md")}>
              <Icon name="add" className="!text-[18px]" />
              Submit claim
            </Link>
          </>
        }
      />

      <section aria-label="Expense overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending claims"
          value={formatINR(pendingTotal, true)}
          icon="pending_actions"
          tone="amber"
          caption={`${pendingCount} ${pendingCount === 1 ? "claim" : "claims"} awaiting review`}
          trend={pendingCount ? `Oldest ${oldestPendingDays}d` : "Queue clear"}
          trendTone={pendingCount ? "flat" : "up"}
        />
        <StatCard
          label="Approved YTD"
          value={formatINR(approvedTotal, true)}
          icon="verified"
          tone="green"
          caption={`${approvedCount} claims cleared this year`}
          trend={`${pct(approvedCount, Math.max(approvedCount + rejectedCount, 1))}% approval rate`}
        />
        <StatCard
          label="Reimbursed"
          value={formatINR(reimbursedTotal, true)}
          icon="payments"
          tone="green"
          caption={`${reimbursedCount} claims paid out`}
          trend="Closed loop"
        />
        <StatCard
          label="Rejected"
          value={rejectedCount}
          icon="cancel"
          tone="red"
          caption={`${formatINR(rejectedTotal, true)} declined`}
          trend="Policy review"
          trendTone="flat"
        />
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader
              title="Monthly claims trend"
              subtitle="Submitted claim value over the last four months"
              action={
                <Badge tone="neutral">
                  {monthlyCount} claims · {formatINR(monthlyTotal, true)}
                </Badge>
              }
            />
            <div className="p-6">
              <div className="flex h-44 items-end gap-3 sm:gap-5">
                {monthly.map((month) => (
                  <div key={month.key} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                    <span className="text-[10px] font-bold text-on-surface-variant">
                      {month.amount ? formatINR(month.amount, true) : "—"}
                    </span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={
                          month.amount
                            ? "w-full rounded-t-[8px] bg-primary/80 transition-all"
                            : "w-full rounded-t-[8px] bg-surface-container-high"
                        }
                        style={{
                          height: month.amount
                            ? `${Math.max(6, Math.round((month.amount / maxMonthly) * 100))}%`
                            : "3px",
                        }}
                        title={`${month.label}: ${formatINR(month.amount)}`}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-on-surface-variant">
                      {month.label}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 border-t border-outline-variant/20 pt-3 text-xs text-on-surface-variant">
                Includes every submitted claim in the period, regardless of current status.
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent claims"
              subtitle="The latest submissions across the organisation"
              action={
                <Link href="/expenses/claims" className="text-xs font-bold text-primary hover:underline">
                  View all
                </Link>
              }
            />
            <TableWrap className="mt-3">
              <THead>
                <TH>Employee</TH>
                <TH>Claim</TH>
                <TH>Category</TH>
                <TH>Date</TH>
                <TH className="text-right">Amount</TH>
                <TH>Status</TH>
              </THead>
              <TBody>
                {recentClaims.length === 0 ? (
                  <TableEmpty colSpan={6}>
                    No expense claims have been submitted yet.
                  </TableEmpty>
                ) : (
                  recentClaims.map((claim) => (
                    <TR key={claim.id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            firstName={claim.firstName}
                            lastName={claim.lastName}
                            color={claim.avatarColor}
                            size="sm"
                          />
                          <span className="text-sm font-semibold text-on-surface">
                            {claim.firstName} {claim.lastName}
                          </span>
                        </div>
                      </TD>
                      <TD>
                        <Link
                          href={`/expenses/claims/${claim.id}`}
                          className="block max-w-[220px] truncate text-sm font-semibold text-on-surface hover:text-primary"
                        >
                          {claim.title}
                        </Link>
                      </TD>
                      <TD className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                          <Icon
                            name={expenseCategoryMeta(claim.category).icon}
                            className="!text-[15px]"
                          />
                          {claim.category}
                        </span>
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-on-surface-variant">
                        {formatDate(claim.expenseDate)}
                      </TD>
                      <TD className="whitespace-nowrap text-right text-sm font-bold text-on-surface">
                        {formatINR(claim.amount)}
                      </TD>
                      <TD>
                        <StatusBadge status={claim.status} />
                      </TD>
                    </TR>
                  ))
                )}
              </TBody>
            </TableWrap>
          </Card>
        </div>

        <div className="space-y-5">
          <Card className="border-tertiary-container/30">
            <CardHeader
              title="Claims requiring attention"
              subtitle="Oldest pending claims, first"
              action={<Badge tone="warning">{pendingCount} open</Badge>}
            />
            <div className="space-y-3 p-5">
              {pendingQueue.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-[12px] bg-surface-container-low px-4 py-8 text-center">
                  <Icon name="task_alt" className="text-2xl text-primary" />
                  <p className="text-sm font-bold text-on-surface">All caught up</p>
                  <p className="text-xs text-on-surface-variant">
                    There are no pending expense claims right now.
                  </p>
                </div>
              ) : (
                pendingQueue.map((claim) => {
                  const days = Math.max(
                    0,
                    Math.floor(
                      (todayStart - new Date(claim.createdAt).getTime()) / 86_400_000,
                    ),
                  );
                  return (
                    <div
                      key={claim.id}
                      className="rounded-[12px] border border-outline-variant/25 bg-surface-container-lowest p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <Avatar
                            firstName={claim.firstName}
                            lastName={claim.lastName}
                            color={claim.avatarColor}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-on-surface">
                              {claim.firstName} {claim.lastName}
                            </p>
                            <p className="truncate text-xs text-on-surface-variant">
                              {claim.title}
                            </p>
                          </div>
                        </div>
                        <Link
                          href={`/expenses/claims/${claim.id}`}
                          className={buttonClass("primary", "sm", "shrink-0")}
                        >
                          Review
                        </Link>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant">
                        <span className="inline-flex items-center gap-1">
                          <Icon name={expenseCategoryMeta(claim.category).icon} className="!text-[14px]" />
                          {claim.category}
                        </span>
                        <span>·</span>
                        <span className="font-bold text-on-surface">{formatINR(claim.amount)}</span>
                        <span>·</span>
                        <span className="font-semibold text-tertiary">
                          Pending {days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"}`}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Category split"
              subtitle="Share of claimed value this year"
            />
            <div className="space-y-4 p-6">
              {categories.length === 0 ? (
                <p className="text-sm text-on-surface-variant">
                  No claims recorded for {today.slice(0, 4)} yet.
                </p>
              ) : (
                categories.map((row, index) => {
                  const share = pct(row.total, categoryTotal);
                  return (
                    <div key={row.category}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                        <span className="flex min-w-0 items-center gap-1.5 font-semibold text-on-surface">
                          <Icon
                            name={expenseCategoryMeta(row.category).icon}
                            className="!text-[15px] text-on-surface-variant"
                          />
                          <span className="truncate">{row.category}</span>
                        </span>
                        <span className="shrink-0 font-bold text-on-surface-variant">
                          {formatINR(row.total, true)} · {share}%
                        </span>
                      </div>
                      <Progress
                        value={share}
                        className="h-2"
                        barClassName={categoryBars[index % categoryBars.length]}
                      />
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Recent expense activity" subtitle="Decisions, submissions and payouts" />
            <div className="space-y-1 p-4">
              {expenseActivity.length === 0 ? (
                <p className="px-2 py-4 text-sm text-on-surface-variant">
                  No expense activity recorded yet.
                </p>
              ) : (
                expenseActivity.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 rounded-[10px] px-2 py-2.5 hover:bg-surface-container-low/60">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-fixed/40 text-primary">
                      <Icon name="receipt_long" className="!text-[17px]" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm leading-snug text-on-surface">{item.message}</p>
                      <p className="mt-0.5 text-[11px] text-on-surface-variant">
                        {relativeTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
