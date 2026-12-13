"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomInt } from "node:crypto";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { employees, users } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export type EmployeeFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Shown once after HR adds someone, so the temporary password never sits in a URL. */
  created?: {
    employeeId: number;
    email: string;
    tempPassword: string;
  };
};

/**
 * A unique 16-character temporary password. HR shares it with the person
 * privately; the account cannot browse the workspace until it is replaced.
 */
function generateTempPassword() {
  const groups = [
    "abcdefghjkmnpqrstuvwxyz",
    "ABCDEFGHJKMNPQRSTUVWXYZ",
    "23456789",
    "!@#$%&*",
  ];
  const chars = groups.flatMap((group) =>
    Array.from({ length: 4 }, () => group[randomInt(group.length)]),
  );
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function optionalId(value: FormDataEntryValue | null) {
  const n = Number(value ?? "");
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function createEmployeeAction(
  _state: EmployeeFormState,
  formData: FormData,
): Promise<EmployeeFormState> {
  await assertHr();

  const firstName = text(formData, "firstName");
  const lastName = text(formData, "lastName");
  const email = text(formData, "email").toLowerCase();
  const jobTitle = text(formData, "jobTitle");
  const departmentId = optionalId(formData.get("departmentId"));
  const joinedOn = text(formData, "joinedOn");
  const suppliedPassword = text(formData, "password");
  const tempPassword = suppliedPassword || generateTempPassword();
  const role = text(formData, "role") === "hr_admin" ? "hr_admin" : "employee";

  const fieldErrors: Record<string, string> = {};
  if (!firstName) fieldErrors.firstName = "First name is required.";
  if (!lastName) fieldErrors.lastName = "Last name is required.";
  if (!email || !email.includes("@")) fieldErrors.email = "Enter a valid work email.";
  if (!jobTitle) fieldErrors.jobTitle = "Job title is required.";
  if (!joinedOn) fieldErrors.joinedOn = "Joining date is required.";
  if (suppliedPassword && suppliedPassword.length < 12) {
    fieldErrors.password = "Use at least 12 characters, or leave blank to generate one.";
  }

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing.length) {
    return {
      error: "That email is already in use.",
      fieldErrors: { email: "An account with this email already exists." },
    };
  }

  const countRows = await db.select({ value: sql<number>`count(*)` }).from(employees);
  const nextCode = `FBX-${String(Number(countRows[0]?.value ?? 0) + 1).padStart(3, "0")}`;

  const inserted = await db
    .insert(employees)
    .values({
      code: nextCode,
      firstName,
      lastName,
      email,
      phone: text(formData, "phone") || null,
      role,
      jobTitle,
      departmentId,
      managerId: optionalId(formData.get("managerId")),
      employmentType:
        (text(formData, "employmentType") as "full_time" | "part_time" | "contract" | "intern") ||
        "full_time",
      status:
        (text(formData, "status") as "active" | "probation" | "on_leave" | "terminated") ||
        "active",
      joinedOn,
      dateOfBirth: text(formData, "dateOfBirth") || null,
      location: text(formData, "location") || "Remote, IN",
      workMode:
        (text(formData, "workMode") as "onsite" | "hybrid" | "remote") || "hybrid",
      bio: text(formData, "bio") || null,
      avatarColor: text(formData, "avatarColor") || "#4a7c59",
    })
    .returning({ id: employees.id });

  await db.insert(users).values({
    employeeId: inserted[0].id,
    email,
    passwordHash: hashPassword(tempPassword),
    mustChangePassword: true,
  });

  revalidatePath("/employees");
  revalidatePath("/dashboard");
  return {
    created: {
      employeeId: inserted[0].id,
      email,
      tempPassword,
    },
  };
}

export async function updateEmployeeAction(
  employeeId: number,
  _state: EmployeeFormState,
  formData: FormData,
): Promise<EmployeeFormState> {
  await assertHr();

  const firstName = text(formData, "firstName");
  const lastName = text(formData, "lastName");
  const email = text(formData, "email").toLowerCase();
  const jobTitle = text(formData, "jobTitle");
  const joinedOn = text(formData, "joinedOn");
  const password = text(formData, "password");

  const fieldErrors: Record<string, string> = {};
  if (!firstName) fieldErrors.firstName = "First name is required.";
  if (!lastName) fieldErrors.lastName = "Last name is required.";
  if (!email || !email.includes("@")) fieldErrors.email = "Enter a valid work email.";
  if (!jobTitle) fieldErrors.jobTitle = "Job title is required.";
  if (!joinedOn) fieldErrors.joinedOn = "Joining date is required.";
  if (password && password.length < 12) {
    fieldErrors.password = "Use at least 12 characters.";
  }
  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const duplicate = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, email), ne(users.employeeId, employeeId)))
    .limit(1);
  if (duplicate.length) {
    return {
      error: "That email is already in use.",
      fieldErrors: { email: "Another account already uses this email." },
    };
  }

  const role = text(formData, "role") === "hr_admin" ? "hr_admin" : "employee";
  const status =
    (text(formData, "status") as "active" | "probation" | "on_leave" | "terminated") ||
    "active";

  await db
    .update(employees)
    .set({
      firstName,
      lastName,
      email,
      phone: text(formData, "phone") || null,
      role,
      jobTitle,
      departmentId: optionalId(formData.get("departmentId")),
      managerId: optionalId(formData.get("managerId")),
      employmentType:
        (text(formData, "employmentType") as "full_time" | "part_time" | "contract" | "intern") ||
        "full_time",
      status,
      joinedOn,
      dateOfBirth: text(formData, "dateOfBirth") || null,
      location: text(formData, "location") || "Remote, IN",
      workMode:
        (text(formData, "workMode") as "onsite" | "hybrid" | "remote") || "hybrid",
      bio: text(formData, "bio") || null,
      avatarColor: text(formData, "avatarColor") || "#4a7c59",
    })
    .where(eq(employees.id, employeeId));

  const account = await db
    .select({ email: users.email, tokenVersion: users.tokenVersion })
    .from(users)
    .where(eq(users.employeeId, employeeId))
    .limit(1);
  const currentAccount = account[0];
  if (!currentAccount) {
    return { error: "This employee has no sign-in account. Contact support." };
  }

  const emailChanged = currentAccount.email !== email;
  const sessionInvalidated = emailChanged || status === "terminated" || Boolean(password);
  const nextVersion = currentAccount.tokenVersion + (sessionInvalidated ? 1 : 0);

  await db
    .update(users)
    .set({
      email,
      ...(sessionInvalidated ? { tokenVersion: nextVersion } : {}),
      ...(password
        ? {
            passwordHash: hashPassword(password),
            // A password set by HR is temporary, like the generated one.
            mustChangePassword: true,
            passwordChangedAt: null,
            failedLoginAttempts: 0,
            lockedUntil: null,
          }
        : {}),
    })
    .where(eq(users.employeeId, employeeId));

  revalidatePath("/employees");
  revalidatePath(`/employees/${employeeId}`);
  redirect(`/employees/${employeeId}?updated=1`);
}
