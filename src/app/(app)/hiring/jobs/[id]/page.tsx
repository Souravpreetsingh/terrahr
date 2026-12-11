import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, departments, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Job opening" };

export default async function JobDetailPage({ params }: PageProps<"/hiring/jobs/[id]">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [jobRows, candidateRows] = await Promise.all([
    db.select({
      id: jobOpenings.id, title: jobOpenings.title, department: departments.name,
      location: jobOpenings.location, employmentType: jobOpenings.employmentType,
      workMode: jobOpenings.workMode, description: jobOpenings.description,
      requirements: jobOpenings.requirements, salaryMin: jobOpenings.salaryMin,
      salaryMax: jobOpenings.salaryMax, openings: jobOpenings.openings,
      status: jobOpenings.status, postedOn: jobOpenings.postedOn,
    }).from(jobOpenings).leftJoin(departments, eq(jobOpenings.departmentId, departments.id)).where(eq(jobOpenings.id, id)).limit(1),
    db.select({
      id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName,
      email: candidates.email, stage: candidates.stage, rating: candidates.rating,
      appliedOn: candidates.appliedOn,
    }).from(candidates).where(eq(candidates.jobId, id)).orderBy(desc(candidates.createdAt)),
  ]);
  const job = jobRows[0];
  if (!job) notFound();
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Hiring · Job opening" title={job.title} description={`${job.department ?? "Unassigned team"} · ${job.location}`} actions={<><Link href="/hiring/jobs" className={buttonClass("secondary", "md")}>All jobs</Link><Link href={`/hiring/jobs/${id}/edit`} className={buttonClass("primary", "md")}>Edit opening</Link></>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card><CardHeader title="Role overview" subtitle={`Posted ${formatDate(job.postedOn)}`} /><CardBody className="space-y-5">
          <div className="flex flex-wrap gap-2"><Badge tone="neutral">{job.status}</Badge><Badge tone="neutral">{job.employmentType.replace("_", " ")}</Badge><Badge tone="neutral">{job.workMode}</Badge><Badge tone="neutral">{job.openings} opening{job.openings === 1 ? "" : "s"}</Badge></div>
          <div><h2 className="text-sm font-bold">Description</h2><p className="mt-1 whitespace-pre-wrap text-sm text-on-surface-variant">{job.description || "No description provided."}</p></div>
          <div><h2 className="text-sm font-bold">Requirements</h2><p className="mt-1 whitespace-pre-wrap text-sm text-on-surface-variant">{job.requirements || "No requirements listed."}</p></div>
        </CardBody></Card>
        <Card><CardHeader title="Compensation" /><CardBody><p className="font-headline text-2xl font-bold text-primary">{job.salaryMin || job.salaryMax ? `${job.salaryMin ? formatINR(job.salaryMin) : "—"} – ${job.salaryMax ? formatINR(job.salaryMax) : "—"}` : "Not disclosed"}</p><p className="mt-1 text-xs text-on-surface-variant">Annual salary range</p><Link href={`/hiring/candidates/new?jobId=${id}`} className={`${buttonClass("primary", "md")} mt-5 w-full`}>Add candidate</Link></CardBody></Card>
      </div>
      <Card><CardHeader title="Candidates" subtitle={`${candidateRows.length} candidate${candidateRows.length === 1 ? "" : "s"} in this pipeline`} action={<Link href={`/hiring/candidates?job=${id}`} className={buttonClass("ghost", "sm")}>Open pipeline</Link>} />
        <TableWrap><THead><TH>Candidate</TH><TH>Email</TH><TH>Applied</TH><TH>Stage</TH><TH>Rating</TH><TH /></THead><TBody>
          {candidateRows.length ? candidateRows.map((candidate) => <TR key={candidate.id}><TD className="font-semibold">{candidate.firstName} {candidate.lastName}</TD><TD>{candidate.email}</TD><TD>{formatDate(candidate.appliedOn)}</TD><TD><Badge tone="neutral">{candidate.stage}</Badge></TD><TD>{candidate.rating ? `${candidate.rating}/5` : "—"}</TD><TD><Link href={`/hiring/candidates/${candidate.id}`} className="text-primary">Profile</Link></TD></TR>) : <TableEmpty colSpan={6}>No candidates for this opening yet.</TableEmpty>}
        </TBody></TableWrap>
      </Card>
    </div>
  );
}
