"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, users } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import {
  SESSION_COOKIE,
  createSessionToken,
  homeForRole,
  sessionCookieOptions,
} from "@/lib/session";

export type LoginState = { error?: string };

export async function loginAction(
  _state: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your work email and password to continue." };
  }

  const rows = await db
    .select({
      userId: users.id,
      passwordHash: users.passwordHash,
      employeeId: employees.id,
      status: employees.status,
      role: employees.role,
      firstName: employees.firstName,
    })
    .from(users)
    .innerJoin(employees, eq(users.employeeId, employees.id))
    .where(eq(users.email, email))
    .limit(1);

  const row = rows[0];
  if (!row || !verifyPassword(password, row.passwordHash)) {
    return { error: "That email and password combination doesn't match our records." };
  }
  if (row.status === "terminated") {
    return { error: "This account is no longer active. Contact People & Operations." };
  }

  const token = await createSessionToken({
    uid: row.userId,
    role: row.role,
    exp:
      Math.floor(Date.now() / 1000) +
      (formData.get("remember") != null ? 60 * 60 * 24 * 30 : 60 * 60 * 24),
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge: formData.get("remember") != null ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
  });

  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, row.userId));

  const next = String(formData.get("next") ?? "");
  const target =
    next.startsWith("/") && !next.startsWith("//")
      ? next
      : homeForRole(row.role);

  redirect(target);
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/login");
}
