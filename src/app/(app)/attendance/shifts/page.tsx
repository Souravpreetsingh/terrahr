import type { Metadata } from "next";
import { asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { employees, shiftAssignments, shifts } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { createShiftAction, assignShiftAction } from "@/lib/actions/attendance";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Shift management" };

export default async function ShiftsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await assertHr();
  const [search, shiftRows, people, assignments] = await Promise.all([
    searchParams,
    db.select({
      id: shifts.id, name: shifts.name, startTime: shifts.startTime,
      endTime: shifts.endTime, days: shifts.days, location: shifts.location,
      graceMinutes: shifts.graceMinutes, employee: employees.firstName,
      lastName: employees.lastName, code: employees.code,
      effectiveFrom: shiftAssignments.effectiveFrom,
    }).from(shiftAssignments).innerJoin(shifts, eq(shiftAssignments.shiftId, shifts.id))
      .innerJoin(employees, eq(shiftAssignments.employeeId, employees.id))
      .orderBy(desc(shiftAssignments.effectiveFrom)).limit(200),
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName, code: employees.code })
      .from(employees).where(ne(employees.status, "terminated")).orderBy(asc(employees.firstName)),
    db.select({ id: shifts.id, name: shifts.name, startTime: shifts.startTime, endTime: shifts.endTime, days: shifts.days, location: shifts.location, graceMinutes: shifts.graceMinutes })
      .from(shifts).orderBy(asc(shifts.startTime)),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & attendance" title="Shift management" description="Define work schedules and assign employees with effective dates." />
      {typeof search.error === "string" ? <p role="alert" className="rounded-xl bg-error-container/40 p-3 text-sm text-error">{search.error}</p> : null}
      {typeof search.created === "string" ? <p role="status" className="text-sm font-semibold text-primary">Shift created.</p> : null}
      {typeof search.assigned === "string" ? <p role="status" className="text-sm font-semibold text-primary">Shift assignment saved.</p> : null}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader title="Create a shift" subtitle="Set the standard working hours and grace period." /><CardBody><form action={createShiftAction} className="space-y-4">
          <Field label="Shift name" htmlFor="name" required><Input id="name" name="name" required maxLength={80} placeholder="Standard · 9:30 AM" /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Start time" htmlFor="startTime" required><Input id="startTime" name="startTime" type="time" required /></Field><Field label="End time" htmlFor="endTime" required><Input id="endTime" name="endTime" type="time" required /></Field></div>
          <Field label="Working days" htmlFor="days" required><Input id="days" name="days" required defaultValue="Mon – Fri" /></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Grace minutes" htmlFor="graceMinutes"><Input id="graceMinutes" name="graceMinutes" type="number" min={0} max={180} defaultValue={15} /></Field><Field label="Location" htmlFor="location"><Input id="location" name="location" placeholder="Bengaluru Studio" /></Field></div>
          <Field label="Calendar colour" htmlFor="color"><Input id="color" name="color" type="color" defaultValue="#4a7c59" /></Field>
          <button type="submit" className={buttonClass("primary", "md")}><Icon name="add" className="!text-[18px]" /> Create shift</button>
        </form></CardBody></Card>
        <Card><CardHeader title="Assign a shift" subtitle="An assignment takes effect on the selected date." /><CardBody><form action={assignShiftAction} className="space-y-4">
          <Field label="Employee" htmlFor="employeeId" required><Select id="employeeId" name="employeeId" required defaultValue=""><option value="" disabled>Select employee</option>{people.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName} · {person.code}</option>)}</Select></Field>
          <Field label="Shift" htmlFor="shiftId" required><Select id="shiftId" name="shiftId" required defaultValue=""><option value="" disabled>Select shift</option>{assignments.map((shift) => <option key={shift.id} value={shift.id}>{shift.name} · {shift.startTime}–{shift.endTime}</option>)}</Select></Field>
          <Field label="Effective from" htmlFor="effectiveFrom" required><Input id="effectiveFrom" name="effectiveFrom" type="date" defaultValue={todayISO()} required /></Field>
          <button type="submit" className={buttonClass("primary", "md")}><Icon name="event_available" className="!text-[18px]" /> Assign shift</button>
        </form></CardBody></Card>
      </div>
      <Card><CardHeader title="Shift assignments" subtitle="Most recent employee schedules" />
        <TableWrap><THead><TH>Employee</TH><TH>Shift</TH><TH>Hours</TH><TH>Days</TH><TH>Location</TH><TH>Grace</TH><TH>Effective</TH></THead><TBody>
          {shiftRows.length ? shiftRows.map((row) => <TR key={`${row.id}-${row.code}-${row.effectiveFrom}`}><TD>{row.employee} {row.lastName}<span className="block text-xs text-on-surface-variant">{row.code}</span></TD><TD className="font-semibold">{row.name}</TD><TD>{row.startTime}–{row.endTime}</TD><TD>{row.days}</TD><TD>{row.location ?? "—"}</TD><TD>{row.graceMinutes} min</TD><TD>{row.effectiveFrom}</TD></TR>) : <TableEmpty colSpan={7}>No shift assignments yet.</TableEmpty>}
        </TBody></TableWrap>
      </Card>
    </div>
  );
}
