import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { HrAttendanceList } from "@/components/attendance/hr-record-list";
import { todayISO } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { assertHr } from "@/lib/auth";

export const metadata: Metadata = { title: "Attendance calendar" };

function monthRange(value: unknown) {
  const fallback = todayISO().slice(0, 7);
  const month = typeof value === "string" && /^\d{4}-\d{2}$/.test(value) ? value : fallback;
  const parsed = new Date(`${month}-01T12:00:00Z`);
  const safeMonth = Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 7) !== month ? fallback : month;
  const [year, monthNumber] = safeMonth.split("-").map(Number);
  const from = `${safeMonth}-01`;
  const to = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
  return { month: safeMonth, from, to };
}

export default async function AttendanceCalendarPage(props: PageProps<"/attendance/calendar">) {
  await assertHr();
  const search = await props.searchParams;
  const range = monthRange(search.month);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & attendance"
        title="Attendance calendar"
        description="Browse clock records and attendance statuses by month."
        actions={<Link href="/attendance" className={buttonClass("secondary", "md")}><Icon name="arrow_back" className="!text-[18px]" /> Daily view</Link>}
      />
      <Card><CardBody>
        <form action="/attendance/calendar" method="get" className="flex flex-wrap items-end gap-3">
          <Field label="Month" htmlFor="month"><Input id="month" name="month" type="month" defaultValue={range.month} /></Field>
          <button type="submit" className={buttonClass("primary", "md")}><Icon name="calendar_month" className="!text-[18px]" /> View month</button>
        </form>
      </CardBody></Card>
      <HrAttendanceList from={range.from} to={range.to} />
    </div>
  );
}
