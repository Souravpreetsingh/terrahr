import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees, users } from "@/db/schema";
import { SESSION_COOKIE, verifySessionToken } from "./session";

export type CurrentUser = {
  userId: number;
  employeeId: number;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  role: "hr_admin" | "employee";
  jobTitle: string;
  department: string | null;
  avatarColor: string;
  code: string;
  location: string | null;
  mustChangePassword: boolean;
  tokenVersion: number;
};

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const rows = await db
    .select({
      userId: users.id,
      employeeId: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      email: users.email,
      role: employees.role,
      jobTitle: employees.jobTitle,
      department: departments.name,
      avatarColor: employees.avatarColor,
      code: employees.code,
      location: employees.location,
      mustChangePassword: users.mustChangePassword,
      tokenVersion: users.tokenVersion,
    })
    .from(users)
    .innerJoin(employees, eq(users.employeeId, employees.id))
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(and(eq(users.id, payload.uid), ne(employees.status, "terminated")))
    .limit(1);

  const row = rows[0];
  // A password change or email change bumps the token version and signs out older sessions.
  if (!row || row.tokenVersion !== payload.ver) return null;
  return {
    userId: row.userId,
    employeeId: row.employeeId,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    role: row.role,
    jobTitle: row.jobTitle,
    department: row.department,
    avatarColor: row.avatarColor,
    code: row.code,
    location: row.location,
    mustChangePassword: row.mustChangePassword,
    tokenVersion: row.tokenVersion,
    name: `${row.firstName} ${row.lastName}`,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // A temporary password cannot reach any workspace page or server action.
  if (user.mustChangePassword) redirect("/change-password");
  return user;
}

/**
 * The signed-in user only if their password is permanent. Server actions use
 * this so a one-time password cannot be scripted against other endpoints.
 */
export const getActiveUser = cache(async (): Promise<CurrentUser | null> => {
  const user = await getCurrentUser();
  if (!user || user.mustChangePassword) return null;
  return user;
});

export async function requireHr() {
  const user = await requireUser();
  if (user.role !== "hr_admin") redirect("/me/dashboard");
  return user;
}

export async function requireEmployee() {
  return requireUser();
}

/** Guard for server actions: throws rather than redirects. */
export async function assertHr() {
  const user = await getCurrentUser();
  if (!user || user.role !== "hr_admin" || user.mustChangePassword) {
    throw new Error("Not authorised");
  }
  return user;
}
