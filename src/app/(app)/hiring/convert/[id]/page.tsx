import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { candidates, departments, employees, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { convertCandidateAction } from "@/lib/actions/hiring";
import { todayISO } from "@/lib/utils";
import { parseOffer } from "@/components/hiring/offer-utils";
import { ConversionForm } from "@/components/hiring/conversion-form";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Convert candidate to employee" };

export default async function ConvertCandidatePage({ params }: PageProps<"/hiring/convert/[id]">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [candidateRows, departmentRows, employeeRows] = await Promise.all([
    db.select({
      id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName,
      email: candidates.email, phone: candidates.phone, notes: candidates.notes,
      stage: candidates.stage, jobTitle: jobOpenings.title, departmentId: jobOpenings.departmentId,
      location: jobOpenings.location, employmentType: jobOpenings.employmentType,
      workMode: jobOpenings.workMode, managerId: jobOpenings.hiringManagerId,
    }).from(candidates).innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
      .where(eq(candidates.id, id)).limit(1),
    db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.name)),
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName, jobTitle: employees.jobTitle })
      .from(employees).where(ne(employees.status, "terminated")).orderBy(asc(employees.firstName)),
  ]);
  const candidate = candidateRows[0];
  if (!candidate) notFound();
  if (candidate.stage !== "hired") redirect(`/hiring/offers/${id}?error=Mark%20the%20offer%20accepted%20before%20conversion.`);
  const offer = parseOffer(candidate.notes);
  const action = convertCandidateAction.bind(null, candidate.id);
  const defaultJoinDate = new Date(`${todayISO()}T12:00:00.000Z`);
  defaultJoinDate.setUTCDate(defaultJoinDate.getUTCDate() + 30);
  const joinedOn = offer?.joiningDate ?? defaultJoinDate.toISOString().slice(0, 10);
  return <div className="mx-auto max-w-4xl space-y-6">
    <PageHeader eyebrow="Hiring · Employee handoff" title={`Convert ${candidate.firstName} ${candidate.lastName}`} description="Create the employee account and onboarding checklist from the accepted offer." actions={<Link href={`/hiring/candidates/${candidate.id}`} className={buttonClass("secondary", "md")}>Candidate profile</Link>} />
    <ConversionForm action={action} departments={departmentRows} employees={employeeRows} defaults={{
      firstName: candidate.firstName, lastName: candidate.lastName, email: candidate.email,
      phone: candidate.phone ?? "", jobTitle: offer?.designation ?? candidate.jobTitle,
      joinedOn, employmentType: offer?.employmentType ?? candidate.employmentType,
      workMode: candidate.workMode, location: candidate.location,
      bio: offer?.notes ?? "", departmentId: candidate.departmentId,
      managerId: candidate.managerId,
    }} />
  </div>;
}
