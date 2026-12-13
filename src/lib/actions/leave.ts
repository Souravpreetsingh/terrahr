"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gte, inArray, lte, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  employees,
  leaveBalances,
  leaveRequests,
  leaveTypes,
} from "@/db/schema";
import { assertHr, getCurrentUser } from "@/lib/auth";
import { daysBetweenISO, parseNumber, todayISO } from "@/lib/utils";

export type LeaveFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type LeaveTypeFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

const SHARED_PATHS = [
  "/dashboard",
  "/me/dashboard",
  "/leave",
  "/leave/requests",
  "/leave/calendar",
  "/leave/types",
  "/wfh",
  "/wfh/requests",
  "/me/leave",
  "/me/leave/requests",
  "/me/leave/apply",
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

function optionalId(value: FormDataEntryValue | null) {
  const n = Number(value ?? "");
  return Number.isFinite(n) && n > 0 ? n : null;
}

function isISODate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function yearOf(dateISO: string) {
  return Number(dateISO.slice(0, 4));
}

function requestCode(id: number) {
  return `REQ-${String(id).padStart(4, "0")}`;
}

function leaveRedirect(base: string, decision: "approved" | "rejected"): never {
  const safe = base.startsWith("/leave") ? base : "/leave/requests";
  const url = new URL(safe, "https://freelancersbix.local");
  url.searchParams.set("decided", decision);
  redirect(`${url.pathname}${url.search}`);
}

async function addActivity(employeeId: number, type: string, message: string) {
  await db.insert(activities).values({ employeeId, type, message });
}

export async function applyLeaveAction(
  _state: LeaveFormState,
  formData: FormData,
): Promise<LeaveFormState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Your session has expired. Please sign in again." };
  }

  const leaveTypeId = optionalId(formData.get("leaveTypeId"));
  const startDate = text(formData, "startDate");
  const endDate = text(formData, "endDate");
  const reason = text(formData, "reason");
  const fieldErrors: Record<string, string> = {};
  const today = todayISO();

  if (!leaveTypeId) fieldErrors.leaveTypeId = "Choose a leave type.";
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

  const typeRows = await db
    .select()
    .from(leaveTypes)
    .where(eq(leaveTypes.id, leaveTypeId!))
    .limit(1);
  const type = typeRows[0];
  if (!type) {
    return {
      error: "That leave type is no longer available.",
      fieldErrors: { leaveTypeId: "Choose another leave type." },
    };
  }

  const overlap = await db
    .select({ id: leaveRequests.id })
    .from(leaveRequests)
    .where(
      and(
        eq(leaveRequests.employeeId, user.employeeId),
        inArray(leaveRequests.status, ["pending", "approved"]),
        lte(leaveRequests.startDate, endDate),
        gte(leaveRequests.endDate, startDate),
      ),
    )
    .limit(1);
  if (overlap.length) {
    return {
      error: "Those dates overlap a leave request you already have on file.",
      fieldErrors: {
        startDate: "You already have pending or approved leave covering these dates.",
      },
    };
  }

  const days = daysBetweenISO(startDate, endDate);
  const year = yearOf(startDate);
  const unlimited = type.annualQuota === 0;

  const balanceRows = await db
    .select()
    .from(leaveBalances)
    .where(
      and(
        eq(leaveBalances.employeeId, user.employeeId),
        eq(leaveBalances.leaveTypeId, type.id),
        eq(leaveBalances.year, year),
      ),
    )
    .limit(1);
  const balance = balanceRows[0];
  const allocated = balance?.allocated ?? type.annualQuota;
  const used = balance?.used ?? 0;
  const pending = balance?.pending ?? 0;
  const available = Math.max(0, allocated - used - pending);

  if (!unlimited && days > available) {
    return {
      error: `You only have ${available} day${available === 1 ? "" : "s"} of ${type.name} available.`,
      fieldErrors: {
        leaveTypeId: `Only ${available} day${available === 1 ? "" : "s"} available for ${type.name}.`,
      },
    };
  }

  const inserted = await db
    .insert(leaveRequests)
    .values({
      employeeId: user.employeeId,
      leaveTypeId: type.id,
      startDate,
      endDate,
      days,
      reason,
      status: "pending",
    })
    .returning({ id: leaveRequests.id });

  await db
    .insert(leaveBalances)
    .values({
      employeeId: user.employeeId,
      leaveTypeId: type.id,
      year,
      allocated: unlimited ? 12 : type.annualQuota,
      used: 0,
      pending: days,
    })
    .onConflictDoUpdate({
      target: [
        leaveBalances.employeeId,
        leaveBalances.leaveTypeId,
        leaveBalances.year,
      ],
      set: { pending: sql`${leaveBalances.pending} + ${days}` },
    });

  await addActivity(
    user.employeeId,
    "leave",
    `${user.name} applied for ${days} day${days === 1 ? "" : "s"} of ${type.name} (${requestCode(inserted[0]?.id ?? 0)}).`,
  );

  revalidateAll([`/leave/requests/${inserted[0]?.id ?? ""}`]);
  redirect("/me/leave/requests?created=1");
}

export async function cancelLeaveAction(id: number) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not authorised");

  const rows = await db
    .select()
    .from(leaveRequests)
    .where(
      and(
        eq(leaveRequests.id, id),
        eq(leaveRequests.employeeId, user.employeeId),
      ),
    )
    .limit(1);
  const request = rows[0];
  if (!request) {
    redirect("/me/leave/requests?error=Request%20not%20found.");
  }
  if (request.status !== "pending") {
    redirect(
      "/me/leave/requests?error=Only%20pending%20requests%20can%20be%20cancelled.",
    );
  }

  await db
    .update(leaveRequests)
    .set({ status: "cancelled" })
    .where(
      and(eq(leaveRequests.id, id), eq(leaveRequests.status, "pending")),
    );

  await db
    .update(leaveBalances)
    .set({
      pending: sql`greatest(${leaveBalances.pending} - ${request.days}, 0)`,
    })
    .where(
      and(
        eq(leaveBalances.employeeId, request.employeeId),
        eq(leaveBalances.leaveTypeId, request.leaveTypeId),
        eq(leaveBalances.year, yearOf(request.startDate)),
      ),
    );

  await addActivity(
    user.employeeId,
    "leave",
    `${user.name} cancelled a ${request.days}-day leave request (${requestCode(request.id)}).`,
  );

  revalidateAll([`/leave/requests/${request.id}`]);
  redirect("/me/leave/requests?cancelled=1");
}

export async function decideLeaveAction(id: number, formData: FormData) {
  const hr = await assertHr();
  const decision = text(formData, "decision");
  const note = text(formData, "note");
  const redirectTo = text(formData, "redirectTo");

  if (decision !== "approved" && decision !== "rejected") {
    redirect(`/leave/requests/${id}?error=Choose%20approve%20or%20reject.`);
  }

  const rows = await db
    .select({
      id: leaveRequests.id,
      employeeId: leaveRequests.employeeId,
      leaveTypeId: leaveRequests.leaveTypeId,
      startDate: leaveRequests.startDate,
      endDate: leaveRequests.endDate,
      days: leaveRequests.days,
      status: leaveRequests.status,
      firstName: employees.firstName,
      lastName: employees.lastName,
      typeName: leaveTypes.name,
    })
    .from(leaveRequests)
    .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
    .innerJoin(leaveTypes, eq(leaveRequests.leaveTypeId, leaveTypes.id))
    .where(eq(leaveRequests.id, id))
    .limit(1);
  const request = rows[0];

  if (!request) {
    redirect("/leave/requests?error=Request%20not%20found.");
  }
  if (request.status !== "pending") {
    redirect(
      `/leave/requests/${id}?error=This%20request%20has%20already%20been%20decided.`,
    );
  }

  const updated = await db
    .update(leaveRequests)
    .set({
      status: decision,
      approverId: hr.employeeId,
      decidedAt: new Date(),
      decisionNote: note || null,
    })
    .where(
      and(eq(leaveRequests.id, id), eq(leaveRequests.status, "pending")),
    )
    .returning({ id: leaveRequests.id });

  if (!updated.length) {
    redirect(
      `/leave/requests/${id}?error=This%20request%20has%20already%20been%20decided.`,
    );
  }

  if (decision === "approved") {
    await db
      .update(leaveBalances)
      .set({
        pending: sql`greatest(${leaveBalances.pending} - ${request.days}, 0)`,
        used: sql`${leaveBalances.used} + ${request.days}`,
      })
      .where(
        and(
          eq(leaveBalances.employeeId, request.employeeId),
          eq(leaveBalances.leaveTypeId, request.leaveTypeId),
          eq(leaveBalances.year, yearOf(request.startDate)),
        ),
      );
  } else {
    await db
      .update(leaveBalances)
      .set({
        pending: sql`greatest(${leaveBalances.pending} - ${request.days}, 0)`,
      })
      .where(
        and(
          eq(leaveBalances.employeeId, request.employeeId),
          eq(leaveBalances.leaveTypeId, request.leaveTypeId),
          eq(leaveBalances.year, yearOf(request.startDate)),
        ),
      );
  }

  await addActivity(
    request.employeeId,
    "leave",
    `${hr.name} ${decision} ${request.firstName} ${request.lastName}'s ${request.typeName} request for ${request.days} day${request.days === 1 ? "" : "s"} (${requestCode(request.id)}).`,
  );

  revalidateAll([`/leave/requests/${request.id}`]);
  leaveRedirect(redirectTo, decision);
}

function validateLeaveType(formData: FormData) {
  const name = text(formData, "name");
  const rawCode = text(formData, "code");
  const code = rawCode
    .toUpperCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^A-Z0-9_]/g, "");
  const annualQuota = Math.max(
    0,
    Math.round(parseNumber(formData.get("annualQuota"), 0)),
  );
  const description = text(formData, "description");
  const rawColor = text(formData, "color");
  const color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : "#4a7c59";

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Leave type name is required.";
  if (!code) fieldErrors.code = "A short code is required.";
  if (annualQuota > 365) {
    fieldErrors.annualQuota = "Keep the annual quota at 365 days or fewer.";
  }

  return {
    name,
    code,
    annualQuota,
    description: description || null,
    color,
    paid: formData.get("paid") === "on",
    carryForward: formData.get("carryForward") === "on",
    requiresApproval: formData.get("requiresApproval") === "on",
    fieldErrors,
  };
}

export async function createLeaveTypeAction(
  _state: LeaveTypeFormState,
  formData: FormData,
): Promise<LeaveTypeFormState> {
  const hr = await assertHr();
  const values = validateLeaveType(formData);

  if (Object.keys(values.fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors: values.fieldErrors };
  }

  const duplicate = await db
    .select({ id: leaveTypes.id })
    .from(leaveTypes)
    .where(eq(leaveTypes.code, values.code))
    .limit(1);
  if (duplicate.length) {
    return {
      error: "That leave code is already in use.",
      fieldErrors: { code: "Choose a unique leave code." },
    };
  }

  const inserted = await db
    .insert(leaveTypes)
    .values({
      name: values.name,
      code: values.code,
      annualQuota: values.annualQuota,
      paid: values.paid,
      carryForward: values.carryForward,
      requiresApproval: values.requiresApproval,
      color: values.color,
      description: values.description,
    })
    .returning({ id: leaveTypes.id, name: leaveTypes.name });

  const year = Number(todayISO().slice(0, 4));
  const staff = await db
    .select({ id: employees.id })
    .from(employees)
    .where(ne(employees.status, "terminated"));

  if (staff.length && inserted[0]) {
    await db
      .insert(leaveBalances)
      .values(
        staff.map((person) => ({
          employeeId: person.id,
          leaveTypeId: inserted[0].id,
          year,
          allocated: values.annualQuota,
          used: 0,
          pending: 0,
        })),
      )
      .onConflictDoNothing();
  }

  await addActivity(
    hr.employeeId,
    "leave",
    `${hr.name} added a new leave policy: ${inserted[0]?.name ?? values.name}.`,
  );

  revalidateAll();
  redirect("/leave/types?created=1");
}

export async function updateLeaveTypeAction(
  id: number,
  _state: LeaveTypeFormState,
  formData: FormData,
): Promise<LeaveTypeFormState> {
  const hr = await assertHr();
  const values = validateLeaveType(formData);

  if (Object.keys(values.fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors: values.fieldErrors };
  }

  const existing = await db
    .select({ id: leaveTypes.id, name: leaveTypes.name })
    .from(leaveTypes)
    .where(eq(leaveTypes.id, id))
    .limit(1);
  if (!existing.length) {
    return { error: "That leave type no longer exists." };
  }

  const duplicate = await db
    .select({ id: leaveTypes.id })
    .from(leaveTypes)
    .where(and(eq(leaveTypes.code, values.code), ne(leaveTypes.id, id)))
    .limit(1);
  if (duplicate.length) {
    return {
      error: "That leave code is already in use.",
      fieldErrors: { code: "Choose a unique leave code." },
    };
  }

  await db
    .update(leaveTypes)
    .set({
      name: values.name,
      code: values.code,
      annualQuota: values.annualQuota,
      paid: values.paid,
      carryForward: values.carryForward,
      requiresApproval: values.requiresApproval,
      color: values.color,
      description: values.description,
    })
    .where(eq(leaveTypes.id, id));

  const year = Number(todayISO().slice(0, 4));
  await db
    .update(leaveBalances)
    .set({ allocated: values.annualQuota })
    .where(
      and(eq(leaveBalances.leaveTypeId, id), eq(leaveBalances.year, year)),
    );

  await addActivity(
    hr.employeeId,
    "leave",
    `${hr.name} updated the ${values.name} leave policy.`,
  );

  revalidateAll();
  redirect("/leave/types?updated=1");
}
