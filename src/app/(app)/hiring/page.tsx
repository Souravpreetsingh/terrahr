import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { candidates, interviews, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Hiring & Recruiting" };

export default async function HiringDashboardPage() {
  await assertHr();
  const [jobs, candidateCounts, upcoming, recentJobs] = await Promise.all([
    db.select({ value: count() }).from(jobOpenings).where(eq(jobOpenings.status, "open")),
    db.select({ stage: candidates.stage, value: count() }).from(candidates).groupBy(candidates.stage),
    db.select({ value: count() }).from(interviews).where(and(eq(interviews.status, "scheduled"), gte(interviews.scheduledAt, new Date()))),
    db.select({ id: jobOpenings.id, title: jobOpenings.title, location: jobOpenings.location, status: jobOpenings.status, openings: jobOpenings.openings, postedOn: jobOpenings.postedOn, applicants: count(candidates.id) })
      .from(jobOpenings).leftJoin(candidates, eq(candidates.jobId, jobOpenings.id))
      .groupBy(jobOpenings.id).orderBy(desc(jobOpenings.createdAt)).limit(6),
  ]);
  const activeCandidates = candidateCounts.filter((row) => row.stage !== "hired" && row.stage !== "rejected").reduce((sum, row) => sum + Number(row.value), 0);
  const offers = Number(candidateCounts.find((row) => row.stage === "offer")?.value ?? 0);
  const pipelineStages = ["applied", "screening", "interview", "offer", "hired", "rejected"];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Growth & talent" title="Hiring & recruiting" description="Manage open roles, move candidates through the pipeline, and complete interview, offer, and onboarding handoffs." actions={<><Link href="/hiring/candidates" className={buttonClass("secondary", "md")}>Candidates</Link><Link href="/hiring/jobs/new" className={buttonClass("primary", "md")}><Icon name="add" className="!text-[18px]" /> Create job</Link></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Open roles", Number(jobs[0]?.value ?? 0), "work"], ["Active candidates", activeCandidates, "groups"], ["Upcoming interviews", Number(upcoming[0]?.value ?? 0), "calendar_month"], ["Offers pending", offers, "forward_to_inbox"]].map(([label, value, icon]) => <Card key={String(label)}><CardBody className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-fixed/50 text-primary"><Icon name={String(icon)} /></span><div><p className="text-xs font-semibold text-on-surface-variant">{label}</p><p className="font-headline text-2xl font-bold">{value}</p></div></CardBody></Card>)}
      </div>
      <Card><CardHeader title="Open roles" subtitle="Recent job openings and applicant volume" action={<Link href="/hiring/jobs" className={buttonClass("ghost", "sm")}>All jobs</Link>} />
        <TableWrap><THead><TH>Role</TH><TH>Location</TH><TH>Posted</TH><TH>Openings</TH><TH>Applicants</TH><TH>Status</TH><TH /></THead><TBody>
          {recentJobs.length ? recentJobs.map((job) => <TR key={job.id}><TD className="font-semibold">{job.title}</TD><TD>{job.location}</TD><TD>{formatDate(job.postedOn)}</TD><TD>{job.openings}</TD><TD>{job.applicants}</TD><TD><Badge tone="neutral">{job.status}</Badge></TD><TD><Link href={`/hiring/jobs/${job.id}`} className="text-primary">View</Link></TD></TR>) : <TableEmpty colSpan={7}>No job openings yet.</TableEmpty>}
        </TBody></TableWrap>
      </Card>
      <Card><CardHeader title="Candidate pipeline" subtitle="Current candidate count at each stage" />
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{pipelineStages.map((stage) => <Link key={stage} href={`/hiring/candidates?stage=${stage}`} className="flex items-center justify-between rounded-xl bg-surface-container-low px-4 py-3 hover:bg-surface-container"><span className="text-sm font-semibold capitalize">{stage}</span><Badge tone="neutral">{Number(candidateCounts.find((row) => row.stage === stage)?.value ?? 0)}</Badge></Link>)}</CardBody>
      </Card>
      <Card><CardHeader title="Next steps" subtitle="Keep candidate progress moving" /><CardBody className="flex flex-wrap gap-3"><Link href="/hiring/interviews" className={buttonClass("secondary", "md")}>Interview schedule</Link><Link href="/hiring/interviews/new" className={buttonClass("secondary", "md")}>Schedule interview</Link><Link href="/onboarding" className={buttonClass("secondary", "md")}>Onboarding</Link></CardBody></Card>
    </div>
  );
}
