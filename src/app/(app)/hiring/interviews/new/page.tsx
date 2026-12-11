import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import { candidates, employees, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { InterviewForm } from "@/components/hiring/interview-form";

export const metadata: Metadata = { title: "Schedule interview" };

export default async function NewInterviewPage({ searchParams }: PageProps<"/hiring/interviews/new">) {
  await assertHr();
  const [search, candidateRows, jobs, interviewers] = await Promise.all([
    searchParams,
    db.select({ id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName, jobId: jobOpenings.id, jobTitle: jobOpenings.title })
      .from(candidates).innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
      .where(and(ne(candidates.stage, "hired"), ne(candidates.stage, "rejected"))).orderBy(asc(candidates.firstName)),
    db.select({ id: jobOpenings.id, title: jobOpenings.title }).from(jobOpenings).where(inArray(jobOpenings.status, ["open", "on_hold"])).orderBy(asc(jobOpenings.title)),
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName, jobTitle: employees.jobTitle })
      .from(employees).where(ne(employees.status, "terminated")).orderBy(asc(employees.firstName)),
  ]);
  const requestedCandidate = typeof search.candidateId === "string" ? Number(search.candidateId) : 0;
  const requestedJob = typeof search.jobId === "string" ? Number(search.jobId) : 0;
  const candidateId = candidateRows.some((item) => item.id === requestedCandidate) ? requestedCandidate : undefined;
  const candidateJob = candidateRows.find((item) => item.id === candidateId)?.jobId;
  const jobId = jobs.some((item) => item.id === requestedJob) ? requestedJob : candidateJob;
  return <div className="mx-auto max-w-4xl space-y-6"><PageHeader eyebrow="Hiring · Interview schedule" title="Schedule interview" description="Choose the candidate, panel member, and time for an interview." actions={<Link href="/hiring/interviews" className={buttonClass("secondary", "md")}>Cancel</Link>} /><Card><CardBody><InterviewForm candidates={candidateRows} jobs={jobs} interviewers={interviewers} defaults={{ candidateId, jobId }} /></CardBody></Card></div>;
}
