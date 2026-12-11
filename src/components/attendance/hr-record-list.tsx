import Link from "next/link";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { attendance, departments, employees } from "@/db/schema";
import { formatDate } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export async function HrAttendanceList({
  from,
  to,
}: {
  from: string;
  to: string;
}) {
  const rows = await db
    .select({
      id: attendance.id,
      date: attendance.date,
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
    .where(and(gte(attendance.date, from), lte(attendance.date, to)))
    .orderBy(attendance.date, employees.firstName, employees.lastName)
    .limit(500);

  return (
    <Card>
      <TableWrap>
        <THead>
          <TH>Date</TH><TH>Employee</TH><TH>Department</TH><TH>Status</TH><TH>Clock in</TH><TH>Clock out</TH><TH>Hours</TH>
        </THead>
        <TBody>
          {rows.length ? rows.map((row) => (
            <TR key={row.id}>
              <TD className="whitespace-nowrap">{formatDate(row.date)}</TD>
              <TD>
                <Link href={`/attendance/${row.id}`} className="font-semibold text-primary hover:underline">
                  {row.firstName} {row.lastName}
                </Link>
                <span className="block text-xs text-on-surface-variant">{row.code} · {row.jobTitle}</span>
              </TD>
              <TD>{row.department ?? "Unassigned"}</TD>
              <TD><StatusBadge status={row.status} /></TD>
              <TD>{row.clockIn ? row.clockIn.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—"}</TD>
              <TD>{row.clockOut ? row.clockOut.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—"}</TD>
              <TD>{(row.workMinutes / 60).toFixed(1)} h</TD>
            </TR>
          )) : <TableEmpty colSpan={7}>No attendance entries found for this period.</TableEmpty>}
        </TBody>
      </TableWrap>
    </Card>
  );
}
