import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { candidates, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { CandidateFilters } from "@/components/hiring/candidate-filters";
import { CandidateAvatar } from "@/components/hiring/candidate-avatar";
import { StageSelect } from "@/components/hiring/stage-select";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Candidate pipeline" };
const stages = ["applied", "screening", "interview", "offer", "hired", "rejected"] as const;

export default async function CandidatesPage(props: PageProps<"/hiring/candidates">) {
  await assertHr();
  const search = await props.searchParams;
  const q = typeof search.q === "string" ? search.q.trim() : "";
  const job = typeof search.job === "string" ? search.job : "";
  const stage = typeof search.stage === "string" && stages.includes(search.stage as (typeof stages)[number]) ? search.stage : "";
  const [jobRows, rows] = await Promise.all([
    db.select({ id: jobOpenings.id, title: jobOpenings.title }).from(jobOpenings).orderBy(jobOpenings.title),
    db.select({
      id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName,
      email: candidates.email, stage: candidates.stage, rating: candidates.rating,
      appliedOn: candidates.appliedOn, jobId: jobOpenings.id, jobTitle: jobOpenings.title,
    }).from(candidates).innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
      .where(and(
        q ? or(ilike(candidates.firstName, `%${q}%`), ilike(candidates.lastName, `%${q}%`), ilike(candidates.email, `%${q}%`), ilike(jobOpenings.title, `%${q}%`)) : undefined,
        job && Number.isInteger(Number(job)) ? eq(candidates.jobId, Number(job)) : undefined,
        stage ? eq(candidates.stage, stage as (typeof stages)[number]) : undefined,
      )).orderBy(desc(candidates.createdAt)).limit(200),
  ]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Hiring" title="Candidate pipeline" description="Search applicants, track stage progress, and open a profile to coordinate interviews and offers." actions={<><Link href="/hiring" className={buttonClass("secondary", "md")}>Hiring overview</Link><Link href="/hiring/candidates/new" className={buttonClass("primary", "md")}>Add candidate</Link></>} />
      <Card><div className="border-b border-outline-variant/20 p-5"><CandidateFilters jobs={jobRows} q={q} job={job} stage={stage} /></div>
        <TableWrap><THead><TH>Candidate</TH><TH>Role</TH><TH>Applied</TH><TH>Rating</TH><TH>Stage</TH><TH /></THead><TBody>
          {rows.length ? rows.map((candidate) => <TR key={candidate.id}><TD><Link href={`/hiring/candidates/${candidate.id}`} className="flex items-center gap-2.5 font-semibold hover:text-primary"><CandidateAvatar id={candidate.id} firstName={candidate.firstName} lastName={candidate.lastName} />{candidate.firstName} {candidate.lastName}</Link><span className="block pl-10 text-xs text-on-surface-variant">{candidate.email}</span></TD><TD><Link href={`/hiring/jobs/${candidate.jobId}`} className="hover:text-primary">{candidate.jobTitle}</Link></TD><TD>{formatDate(candidate.appliedOn)}</TD><TD>{candidate.rating ? `${candidate.rating}/5` : "—"}</TD><TD><StageSelect candidateId={candidate.id} stage={candidate.stage} /></TD><TD><Link href={`/hiring/candidates/${candidate.id}`} className="text-primary">Profile</Link></TD></TR>) : <TableEmpty colSpan={6}>No candidates match these filters.</TableEmpty>}
        </TBody></TableWrap>
      </Card>
    </div>
  );
}
