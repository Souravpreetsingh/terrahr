import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, ilike, or, sum, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { employees, expenseClaims } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input, Select } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { Pagination } from "@/components/ui/pagination";
import { Alert } from "@/components/ui/alert";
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
  EXPENSE_STATUSES,
  expenseCategoryMeta,
  isExpenseStatus,
} from "@/components/expenses/expense-constants";
import { ClaimQuickActions } from "@/components/expenses/claim-quick-actions";

export const metadata: Metadata = { title: "Expense claims" };

const PAGE_SIZE = 10;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

const successMessages: Record<string, string> = {
  approved: "Claim approved. It is now ready for reimbursement.",
  rejected: "Claim rejected. The employee can see your note.",
  reimbursed: "Claim marked as reimbursed.",
};

const errorMessages: Record<string, string> = {
  invalid: "That action could not be completed. Please try again.",
  notfound: "That claim could not be found.",
  notpending: "Only pending claims can be approved or rejected.",
  note: "Add a reason before rejecting a claim.",
  notapproved: "Only approved claims can be marked as reimbursed.",
  notowner: "You can only withdraw your own claims.",
  notwithdrawable: "That claim can no longer be withdrawn.",
};

export default async function ExpenseClaimsPage(props: { searchParams: SearchParams }) {
  await requireHr();
  const search = await props.searchParams;

  const q = one(search.q).trim();
  const category = one(search.category);
  const rawStatus = one(search.status);
  const status = isExpenseStatus(rawStatus) ? rawStatus : "";
  const pageParam = Number(one(search.page));
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  const submitted = one(search.submitted) === "1";
  const success = one(search.success);
  const error = one(search.error);

  const conditions: SQL[] = [];
  if (status) conditions.push(eq(expenseClaims.status, status));
  if (category) conditions.push(eq(expenseClaims.category, category));
  if (q) {
    conditions.push(
      or(
        ilike(expenseClaims.title, `%${q}%`),
        ilike(expenseClaims.description, `%${q}%`),
        ilike(employees.firstName, `%${q}%`),
        ilike(employees.lastName, `%${q}%`),
        ilike(employees.email, `%${q}%`),
        ilike(employees.code, `%${q}%`),
      )!,
    );
  }
  const where = and(...conditions);

  const [rows, totalRows, totalValueRows, statusRows, categoryRows, pendingAgg] =
    await Promise.all([
      db
        .select({
          id: expenseClaims.id,
          title: expenseClaims.title,
          category: expenseClaims.category,
          amount: expenseClaims.amount,
          expenseDate: expenseClaims.expenseDate,
          status: expenseClaims.status,
          createdAt: expenseClaims.createdAt,
          employeeId: employees.id,
          firstName: employees.firstName,
          lastName: employees.lastName,
          email: employees.email,
          code: employees.code,
          avatarColor: employees.avatarColor,
        })
        .from(expenseClaims)
        .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
        .where(where)
        .orderBy(desc(expenseClaims.createdAt))
        .limit(PAGE_SIZE)
        .offset((page - 1) * PAGE_SIZE),
      db
        .select({ value: count() })
        .from(expenseClaims)
        .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
        .where(where),
      db
        .select({ total: sum(expenseClaims.amount) })
        .from(expenseClaims)
        .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
        .where(where),
      db
        .select({ status: expenseClaims.status, value: count() })
        .from(expenseClaims)
        .groupBy(expenseClaims.status),
      db
        .select({ category: expenseClaims.category })
        .from(expenseClaims)
        .groupBy(expenseClaims.category)
        .orderBy(expenseClaims.category),
      db
        .select({ value: count(), total: sum(expenseClaims.amount) })
        .from(expenseClaims)
        .where(eq(expenseClaims.status, "pending")),
    ]);

  const total = Number(totalRows[0]?.value ?? 0);
  const totalValue = Number(totalValueRows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const statusCounts = new Map(
    statusRows.map((row) => [row.status, Number(row.value)]),
  );
  const allCount = statusRows.reduce((acc, row) => acc + Number(row.value), 0);
  const pendingCount = Number(pendingAgg[0]?.value ?? 0);
  const pendingValue = Number(pendingAgg[0]?.total ?? 0);

  const tabHref = (value: string) => {
    const params = new URLSearchParams();
    if (value !== "all") params.set("status", value);
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    const suffix = params.toString();
    return `/expenses/claims${suffix ? `?${suffix}` : ""}`;
  };

  const tabItems = [
    { label: "All claims", value: "all", href: tabHref("all"), count: allCount },
    ...EXPENSE_STATUSES.filter(
      (value) => value !== "draft" || (statusCounts.get("draft") ?? 0) > 0,
    ).map((value) => ({
      label:
        value === "pending"
          ? "Pending"
          : value === "approved"
            ? "Approved"
            : value === "reimbursed"
              ? "Reimbursed"
              : value === "rejected"
                ? "Rejected"
                : "Drafts",
      value,
      href: tabHref(value),
      count: statusCounts.get(value) ?? 0,
    })),
  ];

  const currentParams = new URLSearchParams();
  if (status) currentParams.set("status", status);
  if (category) currentParams.set("category", category);
  if (q) currentParams.set("q", q);
  if (page > 1) currentParams.set("page", String(page));
  const currentPath = `/expenses/claims${currentParams.toString() ? `?${currentParams.toString()}` : ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Money · Expenses"
        title="Expense claims"
        description="Search, filter and review every claim in one place. Approve the straightforward ones and open a claim for the full story."
        actions={
          <>
            <Link href="/expenses" className={buttonClass("ghost", "md")}>
              <Icon name="arrow_back" className="!text-[18px]" />
              Dashboard
            </Link>
            <Link href="/expenses/claims/new" className={buttonClass("primary", "md")}>
              <Icon name="add" className="!text-[18px]" />
              Submit claim
            </Link>
          </>
        }
      />

      {submitted ? (
        <Alert tone="success" title="Claim submitted">
          Your claim is in the review queue. You can track it under My expenses.
        </Alert>
      ) : null}
      {success && successMessages[success] ? (
        <Alert tone="success" title="Done">{successMessages[success]}</Alert>
      ) : null}
      {error && errorMessages[error] ? (
        <Alert tone="danger" title="Could not complete that action">{errorMessages[error]}</Alert>
      ) : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-outline-variant/15 bg-surface-container-lowest p-4 soft-shadow">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary-fixed/50 text-primary">
            <Icon name="receipt_long" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Matching claims</p>
            <p className="font-headline text-2xl font-bold text-on-surface">{total}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-outline-variant/15 bg-surface-container-lowest p-4 soft-shadow">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-surface-container text-secondary">
            <Icon name="account_balance_wallet" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Filtered value</p>
            <p className="font-headline text-2xl font-bold text-on-surface">{formatINR(totalValue, true)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-outline-variant/15 bg-surface-container-lowest p-4 soft-shadow">
          <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-tertiary-fixed/60 text-tertiary">
            <Icon name="pending_actions" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">Pending queue</p>
            <p className="font-headline text-2xl font-bold text-on-surface">
              {pendingCount} <span className="text-sm font-semibold text-on-surface-variant">· {formatINR(pendingValue, true)}</span>
            </p>
          </div>
        </div>
      </section>

      <Card>
        <Tabs items={tabItems} active={status || "all"} className="px-5 pt-2" />

        <div className="border-b border-outline-variant/20 p-5">
          <form action="/expenses/claims" className="flex flex-col gap-3 lg:flex-row lg:items-end">
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <div className="min-w-0 flex-1">
              <label htmlFor="claim-search" className="mb-1.5 block text-xs font-bold text-on-surface-variant">
                Search
              </label>
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                />
                <Input
                  id="claim-search"
                  name="q"
                  type="search"
                  defaultValue={q}
                  placeholder="Employee, claim title, code or email…"
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-full lg:w-56">
              <label htmlFor="claim-category" className="mb-1.5 block text-xs font-bold text-on-surface-variant">
                Category
              </label>
              <Select id="claim-category" name="category" defaultValue={category}>
                <option value="">All categories</option>
                {categoryRows.map((row) => (
                  <option key={row.category} value={row.category}>
                    {row.category}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <button type="submit" className={buttonClass("secondary", "md")}>
                <Icon name="filter_list" className="!text-[18px]" />
                Apply
              </button>
              {q || category ? (
                <Link
                  href={`/expenses/claims${status ? `?status=${status}` : ""}`}
                  className={buttonClass("ghost", "md")}
                >
                  Clear
                </Link>
              ) : null}
            </div>
          </form>
        </div>

        <TableWrap>
          <THead>
            <TH>Employee</TH>
            <TH>Claim</TH>
            <TH>Category</TH>
            <TH>Expense date</TH>
            <TH className="text-right">Amount</TH>
            <TH>Status</TH>
            <TH className="text-right">Actions</TH>
          </THead>
          <TBody>
            {rows.length === 0 ? (
              <TableEmpty colSpan={7}>
                No claims match these filters. Try a different search or clear the filters.
              </TableEmpty>
            ) : (
              rows.map((claim) => (
                <TR key={claim.id}>
                  <TD>
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        firstName={claim.firstName}
                        lastName={claim.lastName}
                        color={claim.avatarColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-on-surface">
                          {claim.firstName} {claim.lastName}
                        </p>
                        <p className="truncate text-[11px] text-on-surface-variant">
                          {claim.code} · {claim.email}
                        </p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    <Link
                      href={`/expenses/claims/${claim.id}`}
                      className="block max-w-[240px] truncate text-sm font-semibold text-on-surface hover:text-primary"
                    >
                      {claim.title}
                    </Link>
                    <span className="text-[11px] font-semibold text-on-surface-variant">
                      EXP-{String(claim.id).padStart(4, "0")}
                    </span>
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
                  <TD>
                    <div className="flex items-center justify-end gap-2">
                      {claim.status === "pending" ? (
                        <ClaimQuickActions claimId={claim.id} returnTo={currentPath} />
                      ) : null}
                      <Link
                        href={`/expenses/claims/${claim.id}`}
                        aria-label={`Open claim ${claim.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary"
                      >
                        <Icon name="chevron_right" />
                      </Link>
                    </div>
                  </TD>
                </TR>
              ))
            )}
          </TBody>
        </TableWrap>

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/expenses/claims"
          params={{ status, category, q }}
        />
      </Card>
    </div>
  );
}
