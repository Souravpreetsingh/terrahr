import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { departments, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { createCandidateAction } from "@/lib/actions/hiring";
import { CandidateForm } from "@/components/hiring/candidate-form";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { todayISO } from "@/lib/utils";

export const metadata: Metadata = { title: "Add candidate" };

export default async function NewCandidatePage({ searchParams }: PageProps<"/hiring/candidates/new">) {
  await assertHr();
  const [search, jobs] = await Promise.all([
    searchParams,
    db.select({ id: jobOpenings.id, title: jobOpenings.title, department: departments.name })
      .from(jobOpenings).leftJoin(departments, eq(jobOpenings.departmentId, departments.id))
      .where(inArray(jobOpenings.status, ["open", "on_hold"])).orderBy(asc(jobOpenings.title)),
  ]);
  const rawJobId = typeof search.jobId === "string" ? Number(search.jobId) : 0;
  const defaultJob = jobs.some((item) => item.id === rawJobId) ? rawJobId : undefined;
  return <div className="mx-auto max-w-3xl space-y-6"><PageHeader eyebrow="Hiring · Candidate pipeline" title="Add candidate" description="Create an applicant profile linked to an active opening." actions={<Link href="/hiring/candidates" className={buttonClass("secondary", "md")}>Cancel</Link>} /><CandidateForm action={createCandidateAction} jobs={jobs} today={todayISO()} defaultJobId={defaultJob} /></div>;
}
