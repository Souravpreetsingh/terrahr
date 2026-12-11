"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { employees, users } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

export type EmployeeFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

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
  const password = text(formData, "password") || "Terra@1234";
  const role = text(formData, "role") === "hr_admin" ? "hr_admin" : "employee";

  const fieldErrors: Record<string, string> = {};
  if (!firstName) fieldErrors.firstName = "First name is required.";
  if (!lastName) fieldErrors.lastName = "Last name is required.";
  if (!email || !email.includes("@")) fieldErrors.email = "Enter a valid work email.";
  if (!jobTitle) fieldErrors.jobTitle = "Job title is required.";
  if (!joinedOn) fieldErrors.joinedOn = "Joining date is required.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const existing = await db
    .select({ id: employees.id })
    .from(employees)
    .where(eq(employees.email, email))
    .limit(1);
  if (existing.length) {
    return {
      error: "That email is already in use.",
      fieldErrors: { email: "An employee with this email already exists." },
    };
  }

  const countRows = await db.select({ value: sql<number>`count(*)` }).from(employees);
  const nextCode = `THR-${String(Number(countRows[0]?.value ?? 0) + 1).padStart(3, "0")}`;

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
      location: text(formData, "location") || "Bengaluru, IN",
      workMode:
        (text(formData, "workMode") as "onsite" | "hybrid" | "remote") || "hybrid",
      bio: text(formData, "bio") || null,
      avatarColor: text(formData, "avatarColor") || "#4a7c59",
    })
    .returning({ id: employees.id });

  await db.insert(users).values({
    employeeId: inserted[0].id,
    email,
    passwordHash: hashPassword(password),
  });

  revalidatePath("/employees");
  revalidatePath("/dashboard");
  redirect(`/employees/${inserted[0].id}?created=1`);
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
  if (password && password.length < 8) {
    fieldErrors.password = "Use at least 8 characters.";
  }
  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const duplicate = await db
    .select({ id: employees.id })
    .from(employees)
    .where(and(eq(employees.email, email), ne(employees.id, employeeId)))
    .limit(1);
  if (duplicate.length) {
    return {
      error: "That email is already in use.",
      fieldErrors: { email: "Another employee already uses this email." },
    };
  }

  await db
    .update(employees)
    .set({
      firstName,
      lastName,
      email,
      phone: text(formData, "phone") || null,
      role: text(formData, "role") === "hr_admin" ? "hr_admin" : "employee",
      jobTitle,
      departmentId: optionalId(formData.get("departmentId")),
      managerId: optionalId(formData.get("managerId")),
      employmentType:
        (text(formData, "employmentType") as "full_time" | "part_time" | "contract" | "intern") ||
        "full_time",
      status:
        (text(formData, "status") as "active" | "probation" | "on_leave" | "terminated") ||
        "active",
      joinedOn,
      dateOfBirth: text(formData, "dateOfBirth") || null,
      location: text(formData, "location") || "Bengaluru, IN",
      workMode:
        (text(formData, "workMode") as "onsite" | "hybrid" | "remote") || "hybrid",
      bio: text(formData, "bio") || null,
      avatarColor: text(formData, "avatarColor") || "#4a7c59",
    })
    .where(eq(employees.id, employeeId));

  await db.update(users).set({ email }).where(eq(users.employeeId, employeeId));
  if (password) {
    await db
      .update(users)
      .set({ passwordHash: hashPassword(password) })
      .where(eq(users.employeeId, employeeId));
  }

  revalidatePath("/employees");
  revalidatePath(`/employees/${employeeId}`);
  redirect(`/employees/${employeeId}?updated=1`);
}
