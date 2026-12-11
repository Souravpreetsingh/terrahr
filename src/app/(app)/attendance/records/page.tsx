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

export const metadata: Metadata = { title: "Attendance records" };

function validDate(value: unknown, fallback: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? fallback : value;
}

export default async function AttendanceRecordsPage(props: PageProps<"/attendance/records">) {
  await assertHr();
  const search = await props.searchParams;
  const today = todayISO();
  const from = validDate(search.from, today.slice(0, 8) + "01");
  const to = validDate(search.to, today);
  const safeFrom = from <= to ? from : to;
  const safeTo = from <= to ? to : from;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Time & attendance"
        title="Attendance records"
        description="Review clock times and status updates across a selected date range."
        actions={<Link href="/attendance" className={buttonClass("secondary", "md")}><Icon name="arrow_back" className="!text-[18px]" /> Daily view</Link>}
      />
      <Card><CardBody>
        <form action="/attendance/records" method="get" className="flex flex-wrap items-end gap-3">
          <Field label="From" htmlFor="from"><Input id="from" name="from" type="date" defaultValue={safeFrom} /></Field>
          <Field label="To" htmlFor="to"><Input id="to" name="to" type="date" defaultValue={safeTo} /></Field>
          <button type="submit" className={buttonClass("primary", "md")}><Icon name="filter_list" className="!text-[18px]" /> Apply range</button>
        </form>
      </CardBody></Card>
      <HrAttendanceList from={safeFrom} to={safeTo} />
    </div>
  );
}
