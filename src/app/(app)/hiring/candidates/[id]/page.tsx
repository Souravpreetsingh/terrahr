import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, employees, interviews, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { parseOffer } from "@/components/hiring/offer-utils";
import { CandidateAvatar } from "@/components/hiring/candidate-avatar";
import { StageSelect } from "@/components/hiring/stage-select";
import { Rating } from "@/components/hiring/rating";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Candidate profile" };

export default async function CandidateDetailPage({ params }: PageProps<"/hiring/candidates/[id]">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const candidateRows = await db.select({
    id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName,
    email: candidates.email, phone: candidates.phone, stage: candidates.stage,
    source: candidates.source, rating: candidates.rating, appliedOn: candidates.appliedOn,
    resumeUrl: candidates.resumeUrl, notes: candidates.notes,
    jobId: jobOpenings.id, jobTitle: jobOpenings.title, jobStatus: jobOpenings.status,
  }).from(candidates).innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
    .where(eq(candidates.id, id)).limit(1);
  const candidate = candidateRows[0];
  if (!candidate) notFound();
  const timeline = await db.select({
    id: interviews.id, scheduledAt: interviews.scheduledAt, type: interviews.type,
    status: interviews.status, rating: interviews.rating, interviewerFirst: employees.firstName,
    interviewerLast: employees.lastName,
  }).from(interviews).leftJoin(employees, eq(interviews.interviewerId, employees.id))
    .where(eq(interviews.candidateId, id)).orderBy(desc(interviews.scheduledAt));
  const offer = parseOffer(candidate.notes);
  const nextPath = candidate.stage === "hired"
    ? `/hiring/convert/${id}`
    : candidate.stage === "offer"
      ? `/hiring/offers/${id}`
      : `/hiring/interviews/new?candidateId=${id}&jobId=${candidate.jobId}`;
  const nextLabel = candidate.stage === "hired" ? "Convert to employee" : candidate.stage === "offer" ? "Review offer" : "Schedule interview";

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Hiring · Candidate pipeline" title={`${candidate.firstName} ${candidate.lastName}`} description={`${candidate.jobTitle} · Applied ${formatDate(candidate.appliedOn)}`} actions={<><Link href="/hiring/candidates" className={buttonClass("secondary", "md")}>All candidates</Link><Link href={nextPath} className={buttonClass("primary", "md")}>{nextLabel}</Link></>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card><CardBody>
          <div className="flex flex-wrap items-center gap-4"><CandidateAvatar id={candidate.id} firstName={candidate.firstName} lastName={candidate.lastName} size="lg" /><div><h2 className="font-headline text-xl font-bold">{candidate.firstName} {candidate.lastName}</h2><p className="text-sm text-on-surface-variant">{candidate.email}</p><p className="text-sm text-on-surface-variant">{candidate.phone || "No phone provided"}</p></div><div className="ml-auto"><StageSelect candidateId={candidate.id} stage={candidate.stage} /></div></div>
          <dl className="mt-6 grid gap-4 border-t border-outline-variant/20 pt-5 sm:grid-cols-2"><div><dt className="text-xs font-bold uppercase text-on-surface-variant">Applied via</dt><dd className="mt-1 text-sm font-semibold">{candidate.source}</dd></div><div><dt className="text-xs font-bold uppercase text-on-surface-variant">Candidate rating</dt><dd className="mt-1"><Rating value={candidate.rating} /></dd></div><div><dt className="text-xs font-bold uppercase text-on-surface-variant">Opening</dt><dd className="mt-1"><Link href={`/hiring/jobs/${candidate.jobId}`} className="text-sm font-semibold text-primary">{candidate.jobTitle}</Link></dd></div><div><dt className="text-xs font-bold uppercase text-on-surface-variant">Resume</dt><dd className="mt-1">{candidate.resumeUrl ? <a href={candidate.resumeUrl} target="_blank" rel="noreferrer" className="text-sm text-primary underline">Open resume</a> : <span className="text-sm text-on-surface-variant">Not attached</span>}</dd></div></dl>
          {candidate.notes ? <div className="mt-5 border-t border-outline-variant/20 pt-4"><h3 className="text-sm font-bold">Notes & offer details</h3><p className="mt-2 whitespace-pre-wrap text-sm text-on-surface-variant">{candidate.notes}</p></div> : null}
          <div className="mt-5 flex flex-wrap gap-2"><Link href={`/hiring/offers/${candidate.id}`} className={buttonClass("secondary", "sm")}><Icon name="forward_to_inbox" className="!text-[17px]" /> Offer</Link>{candidate.stage === "hired" ? <Link href={`/hiring/convert/${candidate.id}`} className={buttonClass("secondary", "sm")}><Icon name="person_add" className="!text-[17px]" /> Conversion</Link> : null}</div>
        </CardBody></Card>
        <Card><CardHeader title="Offer snapshot" /><CardBody>{offer ? <div className="space-y-2 text-sm"><p className="font-bold">{offer.designation}</p><p>{offer.salary.toLocaleString("en-IN")} INR / year</p><p className="text-on-surface-variant">Proposed start: {formatDate(offer.joiningDate)}</p><Badge tone="neutral">Sent {formatDate(offer.date)}</Badge></div> : <p className="text-sm text-on-surface-variant">No offer has been recorded yet.</p>}</CardBody></Card>
      </div>
      <Card><CardHeader title="Interview timeline" subtitle="Scheduled conversations and recorded feedback" action={<Link href={`/hiring/interviews/new?candidateId=${candidate.id}&jobId=${candidate.jobId}`} className={buttonClass("secondary", "sm")}>Schedule</Link>} />
        <TableWrap><THead><TH>Date & time</TH><TH>Interviewer</TH><TH>Type</TH><TH>Status</TH><TH>Rating</TH><TH /></THead><TBody>
          {timeline.length ? timeline.map((item) => <TR key={item.id}><TD>{item.scheduledAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</TD><TD>{item.interviewerFirst ? `${item.interviewerFirst} ${item.interviewerLast}` : "Unassigned"}</TD><TD className="capitalize">{item.type}</TD><TD><Badge tone="neutral">{item.status}</Badge></TD><TD>{item.rating ? `${item.rating}/5` : "—"}</TD><TD><Link href={`/hiring/interviews/${item.id}`} className="text-primary">Details</Link></TD></TR>) : <TableEmpty colSpan={6}>No interviews scheduled yet.</TableEmpty>}
        </TBody></TableWrap>
      </Card>
    </div>
  );
}
