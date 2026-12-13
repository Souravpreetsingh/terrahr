"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employees, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  SESSION_COOKIE,
  createSessionToken,
  homeForRole,
  sessionCookieOptions,
} from "@/lib/session";

export type LoginState = { error?: string };
export type ChangePasswordState = { error?: string };

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const GENERIC_SIGN_IN_ERROR =
  "That email and password combination doesn't match our records.";
// Verifying against this fixed hash keeps the response time for an unknown
// email close to a wrong password, so the form is not a user directory.
const DUMMY_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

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
      tokenVersion: users.tokenVersion,
      mustChangePassword: users.mustChangePassword,
      failedLoginAttempts: users.failedLoginAttempts,
      lockedUntil: users.lockedUntil,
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

  // Do not reveal whether an email exists. A locked account gets the same
  // message; the lockout window is the only difference and is not disclosed.
  if (!row) {
    verifyPassword(password, DUMMY_HASH);
    return { error: GENERIC_SIGN_IN_ERROR };
  }

  const now = new Date();
  if (row.lockedUntil && row.lockedUntil.getTime() > now.getTime()) {
    return {
      error:
        "Too many unsuccessful sign-in attempts. Try again in 15 minutes or contact People & Operations.",
    };
  }

  if (!verifyPassword(password, row.passwordHash)) {
    const attempts = row.failedLoginAttempts + 1;
    const lock =
      attempts >= MAX_FAILED_ATTEMPTS
        ? new Date(now.getTime() + LOCK_MINUTES * 60 * 1000)
        : null;
    await db
      .update(users)
      .set({ failedLoginAttempts: lock ? 0 : attempts, lockedUntil: lock })
      .where(eq(users.id, row.userId));
    return {
      error: lock
        ? "Too many unsuccessful sign-in attempts. Try again in 15 minutes or contact People & Operations."
        : GENERIC_SIGN_IN_ERROR,
    };
  }

  if (row.status === "terminated") {
    return {
      error: "This account is no longer active. Contact People & Operations.",
    };
  }

  const remember = formData.get("remember") != null;
  const maxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
  const token = await createSessionToken({
    uid: row.userId,
    role: row.role,
    ver: row.tokenVersion,
    exp: Math.floor(Date.now() / 1000) + maxAge,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    ...sessionCookieOptions,
    maxAge,
  });

  await db
    .update(users)
    .set({
      lastLoginAt: now,
      failedLoginAttempts: 0,
      lockedUntil: null,
    })
    .where(eq(users.id, row.userId));

  // A temporary password issued by HR can sign in, but it cannot be used to
  // browse the workspace: the person must choose their own password first.
  if (row.mustChangePassword) {
    redirect("/change-password");
  }

  const next = String(formData.get("next") ?? "");
  const target =
    next.startsWith("/") && !next.startsWith("//")
      ? next
      : homeForRole(row.role);

  redirect(target);
}

export async function changePasswordAction(
  _state: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!currentPassword || !newPassword) {
    return { error: "Enter your current and new password." };
  }
  if (newPassword === currentPassword) {
    return { error: "Choose a password you haven't used for this account." };
  }
  if (newPassword !== confirmPassword) {
    return { error: "The two new password entries don't match." };
  }
  if (newPassword.length < 12) {
    return { error: "Use at least 12 characters for your new password." };
  }
  if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return { error: "Include at least one letter and one number." };
  }

  const rows = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, user.userId))
    .limit(1);
  const stored = rows[0]?.passwordHash;
  if (!stored || !verifyPassword(currentPassword, stored)) {
    return { error: "Your current password doesn't match our records." };
  }

  const nextVersion = user.tokenVersion + 1;
  await db
    .update(users)
    .set({
      passwordHash: hashPassword(newPassword),
      mustChangePassword: false,
      tokenVersion: nextVersion,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    })
    .where(eq(users.id, user.userId));

  // Re-issue the session with the new token version so this browser stays
  // signed in while every older session is invalidated.
  const token = await createSessionToken({
    uid: user.userId,
    role: user.role,
    ver: nextVersion,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions);

  redirect(homeForRole(user.role));
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/login");
}
