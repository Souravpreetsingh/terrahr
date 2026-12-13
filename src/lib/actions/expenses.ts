"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, expenseClaims, employees } from "@/db/schema";
import { assertHr, getCurrentUser } from "@/lib/auth";
import { formatINR, todayISO } from "@/lib/utils";
import { EXPENSE_CATEGORY_VALUES } from "@/components/expenses/expense-constants";

export type ExpenseFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function positiveWholeAmount(raw: string) {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

function isISODate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function redirectWith(path: string, key: string, value: string): never {
  const url = new URL(path, "http://freelancersbix.local");
  url.searchParams.set(key, value);
  redirect(`${url.pathname}${url.search}`);
}

function safeExpenseReturn(value: string, fallback = "/expenses/claims") {
  return value.startsWith("/expenses") ? value : fallback;
}

function revalidateExpenseRoutes(claimId?: number) {
  revalidatePath("/expenses");
  revalidatePath("/expenses/claims");
  revalidatePath("/me/expenses");
  revalidatePath("/me/expenses/claims");
  revalidatePath("/dashboard");
  revalidatePath("/me/dashboard");
  if (claimId) revalidatePath(`/expenses/claims/${claimId}`);
}

export async function submitExpenseAction(
  _state: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const title = text(formData, "title");
  const category = text(formData, "category");
  const rawAmount = text(formData, "amount");
  const expenseDate = text(formData, "expenseDate");
  const description = text(formData, "description");
  const receiptUrlRaw = text(formData, "receiptUrl");
  const returnTo = text(formData, "returnTo") === "hr" ? "hr" : "me";

  const fieldErrors: Record<string, string> = {};
  const amount = positiveWholeAmount(rawAmount);

  if (!title) fieldErrors.title = "Give the claim a short, clear title.";
  if (title.length > 140) fieldErrors.title = "Keep the title under 140 characters.";
  if (!EXPENSE_CATEGORY_VALUES.includes(category)) {
    fieldErrors.category = "Choose an expense category.";
  }
  if (amount === null) {
    fieldErrors.amount = "Enter a positive amount in whole rupees.";
  } else if (amount > 100_000_000) {
    fieldErrors.amount = "That amount is too large for a single claim.";
  }
  if (!expenseDate) {
    fieldErrors.expenseDate = "Choose the date the expense was incurred.";
  } else if (!isISODate(expenseDate)) {
    fieldErrors.expenseDate = "Enter a valid expense date.";
  } else if (expenseDate > todayISO()) {
    fieldErrors.expenseDate = "Expense dates cannot be in the future.";
  }
  if (!description) {
    fieldErrors.description = "Add a short description for the approver.";
  } else if (description.length > 2000) {
    fieldErrors.description = "Keep the description under 2,000 characters.";
  }

  let receiptUrl: string | null = receiptUrlRaw || null;
  if (receiptUrl) {
    try {
      const parsed = new URL(receiptUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
      receiptUrl = parsed.toString();
    } catch {
      receiptUrl = null;
      fieldErrors.receiptUrl = "Paste a valid http(s) link, or leave this blank.";
    }
  }

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const [inserted] = await db
    .insert(expenseClaims)
    .values({
      employeeId: user.employeeId,
      title,
      category,
      amount: amount as number,
      expenseDate,
      description,
      receiptUrl,
      status: "pending",
    })
    .returning({ id: expenseClaims.id });

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "expense",
    message: `${user.name} submitted a ${formatINR(amount as number)} ${category.toLowerCase()} expense claim`,
  });

  revalidateExpenseRoutes(inserted.id);

  redirect(
    returnTo === "hr"
      ? "/expenses/claims?submitted=1"
      : "/me/expenses/claims?submitted=1",
  );
}

export async function decideExpenseAction(formData: FormData) {
  const user = await assertHr();
  const claimId = Number(formData.get("claimId"));
  const decision = text(formData, "decision");
  const note = text(formData, "note").slice(0, 2000);
  const returnTo = safeExpenseReturn(text(formData, "returnTo"));

  if (!Number.isInteger(claimId) || claimId <= 0) {
    redirectWith(returnTo, "error", "invalid");
  }
  if (decision !== "approve" && decision !== "reject") {
    redirectWith(returnTo, "error", "invalid");
  }

  const rows = await db
    .select({
      id: expenseClaims.id,
      status: expenseClaims.status,
      amount: expenseClaims.amount,
      category: expenseClaims.category,
      employeeId: expenseClaims.employeeId,
      firstName: employees.firstName,
      lastName: employees.lastName,
    })
    .from(expenseClaims)
    .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
    .where(eq(expenseClaims.id, claimId))
    .limit(1);

  const claim = rows[0];
  if (!claim) redirectWith(returnTo, "error", "notfound");
  if (claim.status !== "pending") redirectWith(returnTo, "error", "notpending");
  if (decision === "reject" && !note) redirectWith(returnTo, "error", "note");

  await db
    .update(expenseClaims)
    .set({
      status: decision === "approve" ? "approved" : "rejected",
      approverId: user.employeeId,
      decidedAt: new Date(),
      decisionNote: note || "Approved",
    })
    .where(eq(expenseClaims.id, claimId));

  await db.insert(activities).values({
    employeeId: claim.employeeId,
    type: "expense",
    message:
      decision === "approve"
        ? `${user.name} approved ${claim.firstName} ${claim.lastName}'s ${claim.category.toLowerCase()} claim of ${formatINR(claim.amount)}`
        : `${user.name} rejected ${claim.firstName} ${claim.lastName}'s ${claim.category.toLowerCase()} claim of ${formatINR(claim.amount)}`,
  });

  revalidateExpenseRoutes(claimId);
  redirectWith(returnTo, "success", decision === "approve" ? "approved" : "rejected");
}

export async function reimburseExpenseAction(formData: FormData) {
  const user = await assertHr();
  const claimId = Number(formData.get("claimId"));
  const returnTo = safeExpenseReturn(text(formData, "returnTo"));

  if (!Number.isInteger(claimId) || claimId <= 0) {
    redirectWith(returnTo, "error", "invalid");
  }

  const rows = await db
    .select({
      id: expenseClaims.id,
      status: expenseClaims.status,
      amount: expenseClaims.amount,
      category: expenseClaims.category,
      employeeId: expenseClaims.employeeId,
      firstName: employees.firstName,
      lastName: employees.lastName,
    })
    .from(expenseClaims)
    .innerJoin(employees, eq(expenseClaims.employeeId, employees.id))
    .where(eq(expenseClaims.id, claimId))
    .limit(1);

  const claim = rows[0];
  if (!claim) redirectWith(returnTo, "error", "notfound");
  if (claim.status === "reimbursed") {
    redirectWith(returnTo, "success", "reimbursed");
  }
  if (claim.status !== "approved") {
    redirectWith(returnTo, "error", "notapproved");
  }

  await db
    .update(expenseClaims)
    .set({ status: "reimbursed", reimbursedAt: new Date() })
    .where(eq(expenseClaims.id, claimId));

  await db.insert(activities).values({
    employeeId: claim.employeeId,
    type: "expense",
    message: `${user.name} marked ${claim.firstName} ${claim.lastName}'s ${claim.category.toLowerCase()} claim of ${formatINR(claim.amount)} as reimbursed`,
  });

  revalidateExpenseRoutes(claimId);
  redirectWith(returnTo, "success", "reimbursed");
}

export async function withdrawExpenseAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const claimId = Number(formData.get("claimId"));
  if (!Number.isInteger(claimId) || claimId <= 0) {
    redirectWith("/me/expenses/claims", "error", "invalid");
  }

  const rows = await db
    .select({
      id: expenseClaims.id,
      employeeId: expenseClaims.employeeId,
      status: expenseClaims.status,
      amount: expenseClaims.amount,
      category: expenseClaims.category,
    })
    .from(expenseClaims)
    .where(eq(expenseClaims.id, claimId))
    .limit(1);

  const claim = rows[0];
  if (!claim) redirectWith("/me/expenses/claims", "error", "notfound");
  if (claim.employeeId !== user.employeeId) {
    redirectWith("/me/expenses/claims", "error", "notowner");
  }

  if (claim.status === "draft") {
    await db.delete(expenseClaims).where(eq(expenseClaims.id, claimId));
  } else if (claim.status === "pending") {
    await db
      .update(expenseClaims)
      .set({
        status: "rejected",
        decidedAt: new Date(),
        decisionNote: "Withdrawn by employee",
      })
      .where(eq(expenseClaims.id, claimId));
  } else {
    redirectWith("/me/expenses/claims", "error", "notwithdrawable");
  }

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "expense",
    message: `${user.name} withdrew their ${claim.category.toLowerCase()} claim of ${formatINR(claim.amount)}`,
  });

  revalidateExpenseRoutes(claimId);
  redirectWith("/me/expenses/claims", "success", "withdrawn");
}
