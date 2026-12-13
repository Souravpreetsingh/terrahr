import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees, expenseClaims } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import {
  formatDate,
  formatDateTime,
  formatINR,
  relativeTime,
} from "@/lib/utils";
import { decideExpenseAction, reimburseExpenseAction } from "@/lib/actions/expenses";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { KeyValue } from "@/components/ui/stat-card";
import { Alert } from "@/components/ui/alert";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Field, Textarea } from "@/components/ui/form";
import { expenseCategoryMeta } from "@/components/expenses/expense-constants";

export const metadata: Metadata = { title: "Expense claim" };

type PageParams = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined) {
  return typeof value === "string" ? value : "";
}

const successMessages: Record<string, string> = {
  approved: "Claim approved. It is now ready for reimbursement.",
  rejected: "Claim rejected. Your note is recorded for the employee.",
  reimbursed: "Claim marked as reimbursed.",
};

const errorMessages: Record<string, string> = {
  invalid: "That action could not be completed. Please try again.",
  notfound: "That claim could not be found.",
  notpending: "Only pending claims can be approved or rejected.",
  note: "Add a reason before rejecting a claim.",
  notapproved: "Only approved claims can be marked as reimbursed.",
};

type TimelineItem = {
  label: string;
  copy: string;
  date?: Date | null;
  state: "done" | "current" | "rejected";
  icon: string;
};

export default async function ExpenseClaimDetailPage(props: {
  params: PageParams;
  searchParams: SearchParams;
}) {
  await requireHr();
  const { id: rawId } = await props.params;
  const search = await props.searchParams;
  const id = Number(rawId);

  if (!Number.isInteger(id) || id <= 0) notFound();

  const rows = await db
    .select({
      id: expenseClaims.id,
      title: expenseClaims.title,
      category: expenseClaims.category,
      amount: expenseClaims.amount,
      expenseDate: expenseClaims.expenseDate,
      description: expenseClaims.description,
      receiptUrl: expenseClaims.receiptUrl,
      status: expenseClaims.status,
      decidedAt: expenseClaims.decidedAt,
      decisionNote: expenseClaims.decisionNote,
      reimbursedAt: expenseClaims.reimbursedAt,
      createdAt: expenseClaims.createdAt,
      employeeId: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      email: employees.email,
      code: employees.code,
      jobTitle: employees.jobTitle,
      location: employees.location,
      avatarColor: employees.avatarColor,
      department: departments.name,
      approverFirst: sql<string | null>`(SELECT first_name FROM employees a WHERE a.id = ${expenseClaims.approverId})`,
      approverLast: sql<string | null>`(SELECT last_name FROM employees a WHERE a.id = ${expenseClaims.approverId})`,
    })
    .from(expenseClaims)
    .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(eq(expenseClaims.id, id))
    .limit(1);

  const claim = rows[0];
  if (!claim) notFound();

  const success = one(search.success);
  const error = one(search.error);
  const categoryMeta = expenseCategoryMeta(claim.category);
  const approverName =
    claim.approverFirst && claim.approverLast
      ? `${claim.approverFirst} ${claim.approverLast}`
      : null;

  const timeline: TimelineItem[] = [
    {
      label: "Submitted",
      copy: `${claim.firstName} ${claim.lastName} submitted this claim for review.`,
      date: claim.createdAt,
      state: "done",
      icon: "send",
    },
  ];

  if (claim.decidedAt) {
    timeline.push({
      label:
        claim.status === "rejected"
          ? "Rejected"
          : claim.status === "reimbursed"
            ? "Approved"
            : "Approved",
      copy: claim.decisionNote
        ? claim.decisionNote
        : claim.status === "rejected"
          ? "The claim was rejected."
          : "The claim was approved.",
      date: claim.decidedAt,
      state: claim.status === "rejected" ? "rejected" : "done",
      icon: claim.status === "rejected" ? "close" : "check",
    });
  }

  if (claim.reimbursedAt) {
    timeline.push({
      label: "Reimbursed",
      copy: "The amount has been marked as paid out to the employee.",
      date: claim.reimbursedAt,
      state: "done",
      icon: "payments",
    });
  } else if (claim.status === "pending") {
    timeline.push({
      label: "Awaiting review",
      copy: "A People & Operations administrator needs to record a decision.",
      state: "current",
      icon: "hourglass_top",
    });
  } else if (claim.status === "approved") {
    timeline.push({
      label: "Awaiting reimbursement",
      copy: "Approved and waiting to be marked as paid out.",
      state: "current",
      icon: "schedule",
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Expenses · EXP-${String(claim.id).padStart(4, "0")}`}
        title="Expense claim details"
        description="Review the claim, the employee context and the full decision trail in one place."
        actions={
          <>
            <Link href="/expenses/claims" className={buttonClass("ghost", "md")}>
              <Icon name="arrow_back" className="!text-[18px]" />
              Back to claims
            </Link>
            <Link href="/expenses" className={buttonClass("secondary", "md")}>
              Dashboard
            </Link>
          </>
        }
      />

      {success && successMessages[success] ? (
        <Alert tone="success" title="Done">{successMessages[success]}</Alert>
      ) : null}
      {error && errorMessages[error] ? (
        <Alert tone="danger" title="Could not complete that action">{errorMessages[error]}</Alert>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card>
            <CardHeader
              title={claim.title}
              subtitle={`Submitted ${relativeTime(claim.createdAt)} · ${formatDate(claim.expenseDate)}`}
              action={<StatusBadge status={claim.status} />}
            />
            <CardBody className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-[12px] bg-surface-container-low p-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    Claimed amount
                  </p>
                  <p className="mt-1 font-headline text-4xl font-bold text-primary">
                    {formatINR(claim.amount)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    <Icon name={categoryMeta.icon} className="!text-[14px]" />
                    {claim.category}
                  </Badge>
                  <Badge tone="info">{formatDate(claim.expenseDate)}</Badge>
                </div>
              </div>

              <div>
                <h3 className="font-headline text-base font-bold text-on-surface">Description</h3>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-on-surface-variant">
                  {claim.description || "No description was provided for this claim."}
                </p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Receipt & supporting document"
              subtitle="What the employee attached to support this claim"
            />
            <CardBody>
              {claim.receiptUrl ? (
                <a
                  href={claim.receiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-4 rounded-[12px] border border-primary/20 bg-primary-fixed/20 p-4 transition-colors hover:bg-primary-fixed/35"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-surface-container-lowest text-primary">
                    <Icon name="receipt_long" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-on-surface">
                      Open attached receipt
                    </span>
                    <span className="block truncate text-xs text-on-surface-variant">
                      {claim.receiptUrl}
                    </span>
                  </span>
                  <Icon name="open_in_new" className="text-primary" />
                </a>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-[12px] border border-dashed border-outline-variant/60 bg-surface-container-low/60 px-5 py-8 text-center">
                  <Icon name="receipt_long" className="text-2xl text-on-surface-variant" />
                  <p className="text-sm font-bold text-on-surface">No receipt attached</p>
                  <p className="max-w-sm text-xs text-on-surface-variant">
                    This claim was submitted without a receipt link. Ask the employee to
                    share one if the expense needs verification.
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Status timeline"
              subtitle="A readable audit trail for this claim"
            />
            <div className="p-6">
              <ol className="relative ml-2.5 space-y-6 border-l border-outline-variant/50">
                {timeline.map((item, index) => (
                  <li key={`${item.label}-${index}`} className="ml-5">
                    <span
                      className={
                        item.state === "rejected"
                          ? "absolute -left-2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-surface-container-lowest bg-error text-on-error"
                          : item.state === "current"
                            ? "absolute -left-2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-surface-container-lowest bg-tertiary-container text-on-tertiary-container"
                            : "absolute -left-2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-surface-container-lowest bg-primary text-on-primary"
                      }
                    >
                      <Icon name={item.icon} className="!text-[10px]" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-on-surface">{item.label}</p>
                      {item.date ? (
                        <span className="text-[11px] text-on-surface-variant">
                          {formatDateTime(item.date)} · {relativeTime(item.date)}
                        </span>
                      ) : (
                        <Badge tone="warning">Current step</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-on-surface-variant">
                      {item.copy}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Employee" subtitle="The person behind the claim" />
            <CardBody>
              <div className="flex items-center gap-3">
                <Avatar
                  firstName={claim.firstName}
                  lastName={claim.lastName}
                  color={claim.avatarColor}
                  size="lg"
                />
                <div className="min-w-0">
                  <p className="truncate font-headline text-lg font-bold text-on-surface">
                    {claim.firstName} {claim.lastName}
                  </p>
                  <p className="truncate text-xs text-on-surface-variant">{claim.jobTitle}</p>
                  <p className="mt-1 text-[11px] font-semibold text-on-surface-variant">
                    {claim.code} · {claim.department ?? "Unassigned"}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2 border-t border-outline-variant/20 pt-4 text-xs text-on-surface-variant">
                <p className="flex items-center gap-2">
                  <Icon name="mail" className="!text-[16px]" />
                  <span className="truncate">{claim.email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Icon name="location_on" className="!text-[16px]" />
                  {claim.location ?? "Location not set"}
                </p>
              </div>
              <Link
                href={`/employees/${claim.employeeId}`}
                className={buttonClass("secondary", "sm", "mt-4 w-full")}
              >
                <Icon name="person" className="!text-[16px]" />
                Open employee profile
              </Link>
            </CardBody>
          </Card>

          {claim.status === "pending" ? (
            <Card className="border-primary/25">
              <CardHeader
                title="Record a decision"
                subtitle="Approving clears the claim for payout. Rejecting requires a short note."
              />
              <CardBody>
                <form action={decideExpenseAction} className="space-y-4">
                  <input type="hidden" name="claimId" value={claim.id} />
                  <input type="hidden" name="returnTo" value={`/expenses/claims/${claim.id}`} />
                  <Field
                    label="Decision note"
                    htmlFor="note"
                    hint="Required when rejecting. The employee will see this note."
                  >
                    <Textarea
                      id="note"
                      name="note"
                      rows={4}
                      placeholder="Add context for the employee or the finance team…"
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" name="decision" value="approve" variant="primary">
                      <Icon name="check" className="!text-[18px]" />
                      Approve claim
                    </Button>
                    <Button type="submit" name="decision" value="reject" variant="danger">
                      <Icon name="close" className="!text-[18px]" />
                      Reject claim
                    </Button>
                  </div>
                </form>
              </CardBody>
            </Card>
          ) : claim.status === "approved" ? (
            <Card className="border-primary/25">
              <CardHeader
                title="Reimburse this claim"
                subtitle="Mark the approved amount as paid out to the employee."
              />
              <CardBody className="space-y-4">
                <Alert tone="info" title="Approved and ready">
                  {formatINR(claim.amount)} was approved
                  {claim.decidedAt ? ` ${relativeTime(claim.decidedAt)}` : ""}. Mark it
                  reimbursed once the transfer is complete.
                </Alert>
                <form action={reimburseExpenseAction}>
                  <input type="hidden" name="claimId" value={claim.id} />
                  <input type="hidden" name="returnTo" value={`/expenses/claims/${claim.id}`} />
                  <Button type="submit" variant="primary" className="w-full">
                    <Icon name="payments" className="!text-[18px]" />
                    Mark as reimbursed
                  </Button>
                </form>
              </CardBody>
            </Card>
          ) : claim.status === "reimbursed" ? (
            <Alert tone="success" title="Reimbursed">
              This claim was marked reimbursed
              {claim.reimbursedAt ? ` ${formatDateTime(claim.reimbursedAt)}` : ""}.
            </Alert>
          ) : claim.status === "rejected" ? (
            <Card className="border-error/20">
              <CardHeader title="Decision" subtitle="This claim was rejected" />
              <CardBody>
                <Alert tone="danger" title="Rejected">
                  {claim.decisionNote || "No decision note was recorded."}
                </Alert>
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="Claim information" subtitle="The recorded details" />
            <CardBody>
              <KeyValue
                items={[
                  { label: "Claim ID", value: `EXP-${String(claim.id).padStart(4, "0")}` },
                  { label: "Category", value: claim.category },
                  { label: "Expense date", value: formatDate(claim.expenseDate) },
                  { label: "Submitted", value: formatDateTime(claim.createdAt) },
                  { label: "Approver", value: approverName ?? "Not yet decided" },
                  {
                    label: "Decided",
                    value: claim.decidedAt ? formatDateTime(claim.decidedAt) : "—",
                  },
                  {
                    label: "Reimbursed",
                    value: claim.reimbursedAt ? formatDateTime(claim.reimbursedAt) : "—",
                  },
                  { label: "Status", value: <StatusBadge status={claim.status} /> },
                ]}
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
