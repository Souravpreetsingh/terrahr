import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, employees, interviews, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { submitInterviewFeedbackAction } from "@/lib/actions/hiring";
import { InterviewFeedbackForm } from "@/components/hiring/interview-feedback-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Interview review" };

export default async function InterviewDetailPage({ params }: PageProps<"/hiring/interviews/[id]">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const rows = await db.select({
    id: interviews.id, candidateId: interviews.candidateId, jobId: interviews.jobId,
    scheduledAt: interviews.scheduledAt, type: interviews.type, mode: interviews.mode,
    location: interviews.location, status: interviews.status, rating: interviews.rating,
    feedback: interviews.feedback, candidateFirst: candidates.firstName,
    candidateLast: candidates.lastName, jobTitle: jobOpenings.title,
    interviewerFirst: employees.firstName, interviewerLast: employees.lastName,
  }).from(interviews).innerJoin(candidates, eq(interviews.candidateId, candidates.id))
    .innerJoin(jobOpenings, eq(interviews.jobId, jobOpenings.id))
    .leftJoin(employees, eq(interviews.interviewerId, employees.id))
    .where(eq(interviews.id, id)).limit(1);
  const interview = rows[0];
  if (!interview) notFound();
  const action = submitInterviewFeedbackAction.bind(null, id);
  return <div className="space-y-6">
    <PageHeader eyebrow="Hiring · Interview review" title={`${interview.candidateFirst} ${interview.candidateLast}`} description={interview.jobTitle} actions={<Link href={`/hiring/candidates/${interview.candidateId}`} className={buttonClass("secondary", "md")}>Candidate profile</Link>} />
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardHeader title="Interview details" /><CardBody className="space-y-3 text-sm">
        <p><span className="font-semibold">When:</span> {interview.scheduledAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
        <p><span className="font-semibold">Interviewer:</span> {interview.interviewerFirst ? `${interview.interviewerFirst} ${interview.interviewerLast}` : "Unassigned"}</p>
        <p><span className="font-semibold">Type:</span> <span className="capitalize">{interview.type}</span></p>
        {interview.mode ? <p><span className="font-semibold">Mode:</span> {interview.mode}</p> : null}
        {interview.location ? <p><span className="font-semibold">Location / link:</span> {interview.location.startsWith("http") ? <a href={interview.location} target="_blank" rel="noreferrer" className="text-primary underline">Open meeting</a> : interview.location}</p> : null}
        <p><span className="font-semibold">Status:</span> <Badge tone="neutral">{interview.status}</Badge></p>
      </CardBody></Card>
      <Card><CardHeader title="Panel feedback" subtitle="Save a rating and written recommendation." /><CardBody><InterviewFeedbackForm action={action} defaults={{ status: interview.status, rating: interview.rating, feedback: interview.feedback }} /></CardBody></Card>
    </div>
  </div>;
}
