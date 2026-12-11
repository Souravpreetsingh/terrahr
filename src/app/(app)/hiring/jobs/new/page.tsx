import type { Metadata } from "next";
import { asc, ne } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { createJobAction } from "@/lib/actions/hiring";
import { JobForm } from "@/components/hiring/job-form";
import { PageHeader } from "@/components/ui/page-header";
import { todayISO } from "@/lib/utils";

export const metadata: Metadata = { title: "Create job opening" };

export default async function NewJobPage() {
  await assertHr();
  const [departmentRows, managers] = await Promise.all([
    db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.name)),
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName, jobTitle: employees.jobTitle })
      .from(employees).where(ne(employees.status, "terminated")).orderBy(employees.firstName, employees.lastName),
  ]);
  return <div className="space-y-6"><PageHeader eyebrow="Hiring · Job openings" title="Create job opening" description="Define role details, hiring ownership, and salary range." /><JobForm action={createJobAction} departments={departmentRows} managers={managers} cancelHref="/hiring/jobs" today={todayISO()} /></div>;
}
