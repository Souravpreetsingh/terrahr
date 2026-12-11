import type { Metadata } from "next";
import Link from "next/link";
import { eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { attendance, departments, employees } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate, todayISO } from "@/lib/utils";
import { saveAttendanceRecordAction } from "@/lib/actions/attendance";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Attendance" };

export default async function AttendancePage(props: PageProps<"/attendance">) {
  await assertHr();
  const search = await props.searchParams;
  const requestedDate = typeof search.date === "string" ? search.date : todayISO();
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
    ? new Date(`${requestedDate}T12:00:00Z`)
    : null;
  const date = parsedDate &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === requestedDate
    ? requestedDate
    : todayISO();
  const [records, people, counts] = await Promise.all([
    db
      .select({
        id: attendance.id,
        employeeId: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        code: employees.code,
        jobTitle: employees.jobTitle,
        department: departments.name,
        status: attendance.status,
        clockIn: attendance.clockIn,
        clockOut: attendance.clockOut,
        workMinutes: attendance.workMinutes,
      })
      .from(attendance)
      .innerJoin(employees, eq(attendance.employeeId, employees.id))
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .where(eq(attendance.date, date))
      .orderBy(employees.firstName, employees.lastName),
    db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        code: employees.code,
      })
      .from(employees)
      .where(ne(employees.status, "terminated"))
      .orderBy(employees.firstName, employees.lastName),
    db
      .select({ status: attendance.status, value: sql<number>`count(*)` })
      .from(attendance)
      .where(eq(attendance.date, date))
      .groupBy(attendance.status),
  ]);
  const countFor = (status: string) => Number(counts.find((row) => row.status === status)?.value ?? 0);
  const present = countFor("present") + countFor("late") + countFor("half_day");
  const recorded = records.length;
  const absent = countFor("absent");
  const missing = Math.max(0, people.length - recorded);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & attendance"
        title="Attendance"
        description="Review today’s workforce, capture exceptions, and follow attendance records by date."
        actions={
          <>
            <Link href="/attendance/records" className={buttonClass("secondary", "md")}>
              <Icon name="list_alt" className="!text-[18px]" /> All records
            </Link>
            <Link href="/attendance/calendar" className={buttonClass("primary", "md")}>
              <Icon name="calendar_month" className="!text-[18px]" /> Calendar
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Active employees", people.length, "groups"],
          ["Present / late", present, "how_to_reg"],
          ["Absent", absent, "person_off"],
          ["Not recorded", missing, "pending_actions"],
        ].map(([label, value, icon]) => (
          <Card key={String(label)}>
            <CardBody className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed/50 text-primary">
                <Icon name={String(icon)} />
              </span>
              <div>
                <p className="text-xs font-semibold text-on-surface-variant">{label}</p>
                <p className="font-headline text-2xl font-bold">{value}</p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Daily attendance" subtitle={`Records for ${formatDate(date)}`} />
        <CardBody>
          <form action="/attendance" method="get" className="mb-5 flex flex-wrap items-end gap-3">
            <Field label="Work date" htmlFor="attendance-date">
              <Input id="attendance-date" name="date" type="date" defaultValue={date} />
            </Field>
            <button type="submit" className={buttonClass("secondary", "md")}>
              <Icon name="filter_list" className="!text-[18px]" /> View date
            </button>
          </form>
          <TableWrap>
            <THead>
              <TH>Employee</TH><TH>Department</TH><TH>Status</TH><TH>Clock in</TH><TH>Clock out</TH><TH>Hours</TH><TH />
            </THead>
            <TBody>
              {records.length ? records.map((record) => (
                <TR key={record.id}>
                  <TD>
                    <Link href={`/attendance/${record.id}`} className="font-semibold text-primary hover:underline">
                      {record.firstName} {record.lastName}
                    </Link>
                    <span className="block text-xs text-on-surface-variant">{record.code} · {record.jobTitle}</span>
                  </TD>
                  <TD>{record.department ?? "Unassigned"}</TD>
                  <TD><StatusBadge status={record.status} /></TD>
                  <TD>{record.clockIn ? record.clockIn.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—"}</TD>
                  <TD>{record.clockOut ? record.clockOut.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—"}</TD>
                  <TD>{(record.workMinutes / 60).toFixed(1)} h</TD>
                  <TD><Link href={`/attendance/${record.id}`} aria-label={`Review ${record.firstName}'s attendance`} className="text-primary"><Icon name="chevron_right" /></Link></TD>
                </TR>
              )) : <TableEmpty colSpan={7}>No attendance entries recorded for this date.</TableEmpty>}
            </TBody>
          </TableWrap>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Record or correct attendance" subtitle="Manual entries are audit-logged and preserve existing clock times." />
        <CardBody>
          {String(search.saved ?? "") === "1" ? <Badge tone="success">Attendance saved</Badge> : null}
          {typeof search.error === "string" ? <p role="alert" className="mb-3 text-sm text-error">{search.error}</p> : null}
          <form action={saveAttendanceRecordAction} className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Employee" htmlFor="employeeId" required>
              <Select id="employeeId" name="employeeId" required defaultValue="">
                <option value="" disabled>Select employee</option>
                {people.map((person) => <option key={person.id} value={person.id}>{person.firstName} {person.lastName} · {person.code}</option>)}
              </Select>
            </Field>
            <Field label="Date" htmlFor="record-date" required>
              <Input id="record-date" name="date" type="date" defaultValue={date} required />
            </Field>
            <Field label="Attendance status" htmlFor="status" required>
              <Select id="status" name="status" defaultValue="present">
                <option value="present">Present</option><option value="late">Late</option><option value="half_day">Half day</option><option value="absent">Absent</option><option value="wfh">Work from home</option><option value="on_leave">On leave</option>
              </Select>
            </Field>
            <Field label="Note (optional)" htmlFor="notes">
              <Textarea id="notes" name="notes" rows={1} maxLength={500} placeholder="Reason for manual update" />
            </Field>
            <div className="md:col-span-2 xl:col-span-4">
              <button type="submit" className={buttonClass("primary", "md")}><Icon name="save" className="!text-[18px]" /> Save attendance</button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
