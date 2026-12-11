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
    })
    .from(users)
    .innerJoin(employees, eq(users.employeeId, employees.id))
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(and(eq(users.id, payload.uid), ne(employees.status, "terminated")))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    name: `${row.firstName} ${row.lastName}`,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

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
  if (!user || user.role !== "hr_admin") {
    throw new Error("Not authorised");
  }
  return user;
}
