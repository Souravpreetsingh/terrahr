import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { attendance } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { clockInAction, clockOutAction } from "@/lib/actions/attendance";
import { formatDate, formatTime, minutesToHours, todayISO } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export default async function MyAttendancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireEmployee();
  const records = await db
    .select()
    .from(attendance)
    .where(eq(attendance.employeeId, user.employeeId))
    .orderBy(desc(attendance.date))
    .limit(31);
  const todayRecord = records.find((record) => record.date === todayISO());
  const search = await searchParams;
  const message =
    search.clockedIn ? "You are clocked in for today." :
    search.clockedOut ? "Your attendance was clocked out for today." :
    search.error === "already-clocked-in" ? "You already have a clock-in recorded today." :
    search.error === "already-clocked-out" ? "You already clocked out today." :
    search.error === "not-clocked-in" ? "Clock in before trying to clock out." :
    null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self service · Attendance"
        title="My attendance"
        description="Your recent clock-in records and recorded work hours."
      />
      {message ? <Alert tone={search.error ? "warning" : "success"}>{message}</Alert> : null}
      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold">Today&apos;s attendance</p>
            <p className="mt-1 text-xs text-on-surface-variant">
              {todayRecord?.clockIn
                ? `Clocked in at ${formatTime(todayRecord.clockIn)}${todayRecord.clockOut ? ` · clocked out at ${formatTime(todayRecord.clockOut)}` : ""}`
                : "Your workday has not started yet."}
            </p>
          </div>
          {!todayRecord?.clockIn ? (
            <form action={clockInAction}>
              <button type="submit" className={buttonClass("primary", "md")}>Clock in</button>
            </form>
          ) : !todayRecord.clockOut ? (
            <form action={clockOutAction}>
              <button type="submit" className={buttonClass("primary", "md")}>Clock out</button>
            </form>
          ) : <Badge tone="success">Day complete</Badge>}
        </CardBody>
      </Card>
      <Card>
        <CardBody>
          {records.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="text-xs text-on-surface-variant">
                  <tr>
                    <th className="pb-3 font-semibold">Date</th>
                    <th className="pb-3 font-semibold">Clock in</th>
                    <th className="pb-3 font-semibold">Clock out</th>
                    <th className="pb-3 font-semibold">Hours</th>
                    <th className="pb-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id} className="border-t border-outline-variant/20">
                      <td className="py-3 font-semibold">{formatDate(record.date)}</td>
                      <td className="py-3">{record.clockIn ? formatTime(record.clockIn) : "—"}</td>
                      <td className="py-3">{record.clockOut ? formatTime(record.clockOut) : "—"}</td>
                      <td className="py-3">{minutesToHours(record.workMinutes)}</td>
                      <td className="py-3"><Badge tone="neutral">{record.status.replace("_", " ")}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-on-surface-variant">No attendance records are available yet.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
