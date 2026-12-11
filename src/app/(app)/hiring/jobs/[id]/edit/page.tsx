import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { updateJobAction } from "@/lib/actions/hiring";
import { JobForm } from "@/components/hiring/job-form";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { todayISO } from "@/lib/utils";

export const metadata: Metadata = { title: "Edit job opening" };

export default async function EditJobPage({ params }: PageProps<"/hiring/jobs/[id]/edit">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [jobRows, departmentRows, managers] = await Promise.all([
    db.select().from(jobOpenings).where(eq(jobOpenings.id, id)).limit(1),
    db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.name)),
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName, jobTitle: employees.jobTitle })
      .from(employees).where(ne(employees.status, "terminated")).orderBy(employees.firstName, employees.lastName),
  ]);
  const job = jobRows[0];
  if (!job) notFound();
  const action = updateJobAction.bind(null, id);
  return <div className="space-y-6"><PageHeader eyebrow="Hiring · Job openings" title={`Edit ${job.title}`} actions={<Link href={`/hiring/jobs/${id}`} className={buttonClass("secondary", "md")}>Cancel</Link>} /><JobForm action={action} departments={departmentRows} managers={managers} defaults={job} cancelHref={`/hiring/jobs/${id}`} submitLabel="Save changes" today={todayISO()} /></div>;
}
