"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import {
  activities,
  attendance,
  employees,
  shiftAssignments,
  shifts,
} from "@/db/schema";
import { assertHr, getCurrentUser } from "@/lib/auth";
import { todayISO } from "@/lib/utils";

async function requireEmployeeSession() {
  const user = await getCurrentUser();
  if (!user || user.role !== "employee") throw new Error("Not authorised");
  return user;
}

export async function clockInAction() {
  const user = await requireEmployeeSession();
  const date = todayISO();
  const existing = await db
    .select({ id: attendance.id, clockIn: attendance.clockIn })
    .from(attendance)
    .where(and(eq(attendance.employeeId, user.employeeId), eq(attendance.date, date)))
    .limit(1);

  if (existing[0]?.clockIn) redirect("/me/attendance?error=already-clocked-in");

  const now = new Date();
  if (existing[0]) {
    const updated = await db
      .update(attendance)
      .set({ clockIn: now, status: "present" })
      .where(and(eq(attendance.id, existing[0].id), isNull(attendance.clockIn)))
      .returning({ id: attendance.id });
    if (!updated.length) redirect("/me/attendance?error=already-clocked-in");
  } else {
    const inserted = await db
      .insert(attendance)
      .values({
        employeeId: user.employeeId,
        date,
        clockIn: now,
        status: "present",
        workMinutes: 0,
      })
      .onConflictDoNothing()
      .returning({ id: attendance.id });
    if (!inserted.length) redirect("/me/attendance?error=already-clocked-in");
  }

  revalidatePath("/me/attendance");
  revalidatePath("/me/dashboard");
  redirect("/me/attendance?clocked-in=1");
}

export async function clockOutAction() {
  const user = await requireEmployeeSession();
  const date = todayISO();
  const rows = await db
    .select({ id: attendance.id, clockIn: attendance.clockIn, clockOut: attendance.clockOut })
    .from(attendance)
    .where(and(eq(attendance.employeeId, user.employeeId), eq(attendance.date, date)))
    .limit(1);
  const record = rows[0];
  if (!record?.clockIn) redirect("/me/attendance?error=not-clocked-in");
  if (record.clockOut) redirect("/me/attendance?error=already-clocked-out");

  const now = new Date();
  const workMinutes = Math.max(0, Math.round((now.getTime() - record.clockIn.getTime()) / 60_000));
  const updated = await db
    .update(attendance)
    .set({ clockOut: now, workMinutes })
    .where(and(eq(attendance.id, record.id), isNull(attendance.clockOut)))
    .returning({ id: attendance.id });
  if (!updated.length) redirect("/me/attendance?error=already-clocked-out");

  revalidatePath("/me/attendance");
  revalidatePath("/me/dashboard");
  redirect("/me/attendance?clocked-out=1");
}

export async function saveAttendanceRecordAction(formData: FormData) {
  const hr = await assertHr();
  const employeeId = Number(formData.get("employeeId"));
  const date = String(formData.get("date") ?? "").trim();
  const status = String(formData.get("status") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const validStatuses = ["present", "late", "absent", "half_day", "wfh", "on_leave"] as const;

  if (
    !Number.isInteger(employeeId) ||
    employeeId <= 0 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(new Date(`${date}T12:00:00Z`).getTime()) ||
    new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date ||
    !validStatuses.includes(status as (typeof validStatuses)[number]) ||
    notes.length > 500
  ) {
    redirect("/attendance?error=Enter%20a%20valid%20employee%2C%20date%2C%20status%20and%20note.");
  }

  const person = await db
    .select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName })
    .from(employees)
    .where(and(eq(employees.id, employeeId), ne(employees.status, "terminated")))
    .limit(1);
  if (!person[0]) redirect("/attendance?error=Employee%20not%20found.");

  await db
    .insert(attendance)
    .values({
      employeeId,
      date,
      status: status as (typeof validStatuses)[number],
      notes: notes || null,
      workMinutes: 0,
    })
    .onConflictDoUpdate({
      target: [attendance.employeeId, attendance.date],
      set: {
        status: status as (typeof validStatuses)[number],
        notes: notes || null,
      },
    });

  await db.insert(activities).values({
    employeeId: hr.employeeId,
    type: "attendance",
    message: `${hr.name} recorded ${status.replace("_", " ")} attendance for ${person[0].firstName} ${person[0].lastName} on ${date}.`,
  });

  revalidatePath("/attendance");
  revalidatePath("/attendance/records");
  revalidatePath("/attendance/calendar");
  revalidatePath("/dashboard");
  revalidatePath("/me/dashboard");
  redirect(`/attendance?date=${date}&saved=1`);
}

export async function createShiftAction(formData: FormData) {
  const hr = await assertHr();
  const name = String(formData.get("name") ?? "").trim();
  const startTime = String(formData.get("startTime") ?? "").trim();
  const endTime = String(formData.get("endTime") ?? "").trim();
  const days = String(formData.get("days") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const color = String(formData.get("color") ?? "").trim();
  const graceMinutes = Number(formData.get("graceMinutes"));
  const validTime = (value: string) => {
    if (!/^\d{2}:\d{2}$/.test(value)) return false;
    const [hour, minute] = value.split(":").map(Number);
    return hour <= 23 && minute <= 59;
  };
  if (
    !name ||
    name.length > 80 ||
    !validTime(startTime) ||
    !validTime(endTime) ||
    startTime === endTime ||
    !days ||
    !Number.isInteger(graceMinutes) ||
    graceMinutes < 0 ||
    graceMinutes > 180 ||
    (color && !/^#[0-9a-fA-F]{6}$/.test(color))
  ) {
    redirect("/attendance/shifts?error=Enter%20valid%20shift%20details.");
  }
  const existing = await db.select({ id: shifts.id }).from(shifts).where(eq(shifts.name, name)).limit(1);
  if (existing.length) redirect("/attendance/shifts?error=A%20shift%20with%20that%20name%20already%20exists.");
  await db.insert(shifts).values({
    name,
    startTime,
    endTime,
    days,
    location: location || null,
    graceMinutes,
    color: color || "#4a7c59",
    assignedCount: 0,
  });
  await db.insert(activities).values({
    employeeId: hr.employeeId,
    type: "attendance",
    message: `${hr.name} created the ${name} shift.`,
  });
  revalidatePath("/attendance/shifts");
  redirect("/attendance/shifts?created=1");
}

export async function assignShiftAction(formData: FormData) {
  const hr = await assertHr();
  const employeeId = Number(formData.get("employeeId"));
  const shiftId = Number(formData.get("shiftId"));
  const effectiveFrom = String(formData.get("effectiveFrom") ?? "").trim();
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom) &&
    !Number.isNaN(new Date(`${effectiveFrom}T12:00:00Z`).getTime()) &&
    new Date(`${effectiveFrom}T12:00:00Z`).toISOString().slice(0, 10) === effectiveFrom;
  if (!Number.isInteger(employeeId) || employeeId <= 0 || !Number.isInteger(shiftId) || shiftId <= 0 || !validDate) {
    redirect("/attendance/shifts?error=Choose%20a%20valid%20employee%2C%20shift%20and%20effective%20date.");
  }
  const [person, shift, existing] = await Promise.all([
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName })
      .from(employees).where(and(eq(employees.id, employeeId), ne(employees.status, "terminated"))).limit(1),
    db.select({ id: shifts.id, name: shifts.name }).from(shifts).where(eq(shifts.id, shiftId)).limit(1),
    db.select({ id: shiftAssignments.id }).from(shiftAssignments)
      .where(and(eq(shiftAssignments.employeeId, employeeId), eq(shiftAssignments.effectiveFrom, effectiveFrom))).limit(1),
  ]);
  if (!person[0] || !shift[0]) redirect("/attendance/shifts?error=The%20selected%20employee%20or%20shift%20could%20not%20be%20found.");
  if (existing[0]) {
    await db.update(shiftAssignments).set({ shiftId }).where(eq(shiftAssignments.id, existing[0].id));
  } else {
    await db.insert(shiftAssignments).values({ employeeId, shiftId, effectiveFrom });
  }
  await db.insert(activities).values({
    employeeId: hr.employeeId,
    type: "attendance",
    message: `${hr.name} assigned ${person[0].firstName} ${person[0].lastName} to the ${shift[0].name} shift from ${effectiveFrom}.`,
  });
  revalidatePath("/attendance/shifts");
  revalidatePath("/attendance");
  redirect("/attendance/shifts?assigned=1");
}
