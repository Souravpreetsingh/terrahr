import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { attendance, employees } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { saveAttendanceRecordAction } from "@/lib/actions/attendance";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Select, Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { StatusBadge } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Attendance record" };

export default async function AttendanceRecordPage({ params }: PageProps<"/attendance/[id]">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const rows = await db
    .select({
      id: attendance.id,
      employeeId: attendance.employeeId,
      date: attendance.date,
      clockIn: attendance.clockIn,
      clockOut: attendance.clockOut,
      workMinutes: attendance.workMinutes,
      status: attendance.status,
      notes: attendance.notes,
      firstName: employees.firstName,
      lastName: employees.lastName,
      code: employees.code,
      jobTitle: employees.jobTitle,
    })
    .from(attendance)
    .innerJoin(employees, eq(attendance.employeeId, employees.id))
    .where(eq(attendance.id, id))
    .limit(1);
  const record = rows[0];
  if (!record) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & attendance"
        title={`${record.firstName} ${record.lastName}`}
        description={`${record.code} · ${record.jobTitle} · ${formatDate(record.date)}`}
        actions={<Link href={`/attendance?date=${record.date}`} className={buttonClass("secondary", "md")}><Icon name="arrow_back" className="!text-[18px]" /> Back to daily view</Link>}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recorded time" subtitle={formatDate(record.date)} />
          <CardBody>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-on-surface-variant">Status</dt><dd className="mt-1"><StatusBadge status={record.status} /></dd></div>
              <div><dt className="text-on-surface-variant">Hours worked</dt><dd className="mt-1 font-bold">{(record.workMinutes / 60).toFixed(1)} h</dd></div>
              <div><dt className="text-on-surface-variant">Clock in</dt><dd className="mt-1 font-semibold">{record.clockIn?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) ?? "Not recorded"}</dd></div>
              <div><dt className="text-on-surface-variant">Clock out</dt><dd className="mt-1 font-semibold">{record.clockOut?.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) ?? "Not recorded"}</dd></div>
            </dl>
            <p className="mt-4 whitespace-pre-wrap text-sm text-on-surface-variant">{record.notes || "No notes were added."}</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Correct attendance" subtitle="Updates status and note while preserving clock times." />
          <CardBody>
            <form action={saveAttendanceRecordAction} className="space-y-4">
              <input type="hidden" name="employeeId" value={record.employeeId} />
              <input type="hidden" name="date" value={record.date} />
              <Field label="Status" htmlFor="status">
                <Select id="status" name="status" defaultValue={record.status}>
                  <option value="present">Present</option><option value="late">Late</option><option value="half_day">Half day</option><option value="absent">Absent</option><option value="wfh">Work from home</option><option value="on_leave">On leave</option>
                </Select>
              </Field>
              <Field label="Note" htmlFor="notes"><Textarea id="notes" name="notes" rows={4} maxLength={500} defaultValue={record.notes ?? ""} /></Field>
              <button type="submit" className={buttonClass("primary", "md")}><Icon name="save" className="!text-[18px]" /> Save correction</button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
