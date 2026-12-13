"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { activities, employees, leaveRequests, wfhRequests } from "@/db/schema";
import { assertHr, getCurrentUser } from "@/lib/auth";
import { daysBetweenISO, todayISO } from "@/lib/utils";

export type WfhFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

const SHARED_PATHS = [
  "/dashboard",
  "/me/dashboard",
  "/leave",
  "/leave/requests",
  "/wfh",
  "/wfh/requests",
  "/me/leave",
  "/me/wfh",
  "/me/wfh/requests",
  "/me/wfh/apply",
];

function revalidateAll(extra: string[] = []) {
  for (const path of [...SHARED_PATHS, ...extra]) {
    revalidatePath(path);
  }
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function isISODate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function wfhCode(id: number) {
  return `WFH-${String(id).padStart(4, "0")}`;
}

function wfhRedirect(base: string, decision: "approved" | "rejected"): never {
  const safe = base.startsWith("/wfh") ? base : "/wfh/requests";
  const url = new URL(safe, "https://freelancersbix.local");
  url.searchParams.set("decided", decision);
  redirect(`${url.pathname}${url.search}`);
}

async function addActivity(employeeId: number, message: string) {
  await db.insert(activities).values({ employeeId, type: "wfh", message });
}

export async function applyWfhAction(
  _state: WfhFormState,
  formData: FormData,
): Promise<WfhFormState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Your session has expired. Please sign in again." };
  }

  const startDate = text(formData, "startDate");
  const endDate = text(formData, "endDate");
  const reason = text(formData, "reason");
  const fieldErrors: Record<string, string> = {};
  const today = todayISO();

  if (!startDate) {
    fieldErrors.startDate = "Start date is required.";
  } else if (!isISODate(startDate)) {
    fieldErrors.startDate = "Enter a valid start date.";
  } else if (startDate < today) {
    fieldErrors.startDate = "Start date cannot be in the past.";
  }
  if (!endDate) {
    fieldErrors.endDate = "End date is required.";
  } else if (!isISODate(endDate)) {
    fieldErrors.endDate = "Enter a valid end date.";
  } else if (startDate && isISODate(startDate) && endDate < startDate) {
    fieldErrors.endDate = "End date must be on or after the start date.";
  }
  if (reason.length < 5) {
    fieldErrors.reason = "Add a short reason (at least 5 characters).";
  }

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const overlap = await db
    .select({ id: wfhRequests.id })
    .from(wfhRequests)
    .where(
      and(
        eq(wfhRequests.employeeId, user.employeeId),
        inArray(wfhRequests.status, ["pending", "approved"]),
        lte(wfhRequests.startDate, endDate),
        gte(wfhRequests.endDate, startDate),
      ),
    )
    .limit(1);
  if (overlap.length) {
    return {
      error: "Those dates overlap an existing work-from-home request.",
      fieldErrors: {
        startDate: "You already have pending or approved WFH covering these dates.",
      },
    };
  }

  const leaveOverlap = await db
    .select({ id: leaveRequests.id })
    .from(leaveRequests)
    .where(
      and(
        eq(leaveRequests.employeeId, user.employeeId),
        eq(leaveRequests.status, "approved"),
        lte(leaveRequests.startDate, endDate),
        gte(leaveRequests.endDate, startDate),
      ),
    )
    .limit(1);
  if (leaveOverlap.length) {
    return {
      error: "You are on approved leave during those dates.",
      fieldErrors: {
        startDate: "Approved leave already covers these dates.",
      },
    };
  }

  const days = daysBetweenISO(startDate, endDate);
  const inserted = await db
    .insert(wfhRequests)
    .values({
      employeeId: user.employeeId,
      startDate,
      endDate,
      days,
      reason,
      status: "pending",
    })
    .returning({ id: wfhRequests.id });

  await addActivity(
    user.employeeId,
    `${user.name} applied for ${days} day${days === 1 ? "" : "s"} of work from home (${wfhCode(inserted[0]?.id ?? 0)}).`,
  );

  revalidateAll([`/wfh/requests/${inserted[0]?.id ?? ""}`]);
  redirect("/me/wfh/requests?created=1");
}

export async function cancelWfhAction(id: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const rows = await db
    .select()
    .from(wfhRequests)
    .where(
      and(eq(wfhRequests.id, id), eq(wfhRequests.employeeId, user.employeeId)),
    )
    .limit(1);
  const request = rows[0];
  if (!request) {
    redirect("/me/wfh/requests?error=Request%20not%20found.");
  }
  if (request.status !== "pending") {
    redirect(
      "/me/wfh/requests?error=Only%20pending%20requests%20can%20be%20cancelled.",
    );
  }

  await db
    .update(wfhRequests)
    .set({ status: "cancelled" })
    .where(and(eq(wfhRequests.id, id), eq(wfhRequests.status, "pending")));

  await addActivity(
    user.employeeId,
    `${user.name} cancelled a ${request.days}-day work-from-home request (${wfhCode(request.id)}).`,
  );

  revalidateAll([`/wfh/requests/${request.id}`]);
  redirect("/me/wfh/requests?cancelled=1");
}

export async function decideWfhAction(id: number, formData: FormData) {
  const hr = await assertHr();
  const decision = text(formData, "decision");
  const note = text(formData, "note");
  const redirectTo = text(formData, "redirectTo");

  if (decision !== "approved" && decision !== "rejected") {
    redirect(`/wfh/requests/${id}?error=Choose%20approve%20or%20reject.`);
  }

  const rows = await db
    .select({
      id: wfhRequests.id,
      employeeId: wfhRequests.employeeId,
      days: wfhRequests.days,
      status: wfhRequests.status,
      firstName: employees.firstName,
      lastName: employees.lastName,
    })
    .from(wfhRequests)
    .innerJoin(employees, eq(wfhRequests.employeeId, employees.id))
    .where(eq(wfhRequests.id, id))
    .limit(1);
  const request = rows[0];

  if (!request) {
    redirect("/wfh/requests?error=Request%20not%20found.");
  }
  if (request.status !== "pending") {
    redirect(
      `/wfh/requests/${id}?error=This%20request%20has%20already%20been%20decided.`,
    );
  }

  const updated = await db
    .update(wfhRequests)
    .set({
      status: decision,
      approverId: hr.employeeId,
      decidedAt: new Date(),
      decisionNote: note || null,
    })
    .where(and(eq(wfhRequests.id, id), eq(wfhRequests.status, "pending")))
    .returning({ id: wfhRequests.id });

  if (!updated.length) {
    redirect(
      `/wfh/requests/${id}?error=This%20request%20has%20already%20been%20decided.`,
    );
  }

  await addActivity(
    request.employeeId,
    `${hr.name} ${decision} ${request.firstName} ${request.lastName}'s work-from-home request for ${request.days} day${request.days === 1 ? "" : "s"} (${wfhCode(request.id)}).`,
  );

  revalidateAll([`/wfh/requests/${request.id}`]);
  wfhRedirect(redirectTo, decision);
}
