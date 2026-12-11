import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, employees, interviews, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Interview schedule" };

export default async function InterviewsPage() {
  await assertHr();
  const rows = await db.select({
    id: interviews.id, scheduledAt: interviews.scheduledAt, type: interviews.type,
    status: interviews.status, candidateId: candidates.id, firstName: candidates.firstName,
    lastName: candidates.lastName, jobTitle: jobOpenings.title,
    interviewerFirst: employees.firstName, interviewerLast: employees.lastName,
  }).from(interviews).innerJoin(candidates, eq(interviews.candidateId, candidates.id))
    .innerJoin(jobOpenings, eq(interviews.jobId, jobOpenings.id))
    .leftJoin(employees, eq(interviews.interviewerId, employees.id))
    .orderBy(desc(interviews.scheduledAt)).limit(200);
  return <div className="space-y-6">
    <PageHeader eyebrow="Hiring" title="Interview schedule" description="Review upcoming interviews and follow up on panel feedback." actions={<><Link href="/hiring" className={buttonClass("secondary", "md")}>Hiring overview</Link><Link href="/hiring/interviews/new" className={buttonClass("primary", "md")}>Schedule interview</Link></>} />
    <Card><TableWrap><THead><TH>Date & time</TH><TH>Candidate</TH><TH>Role</TH><TH>Interviewer</TH><TH>Type</TH><TH>Status</TH><TH /></THead><TBody>
      {rows.length ? rows.map((row) => <TR key={row.id}><TD>{row.scheduledAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</TD><TD><Link href={`/hiring/candidates/${row.candidateId}`} className="font-semibold text-primary">{row.firstName} {row.lastName}</Link></TD><TD>{row.jobTitle}</TD><TD>{row.interviewerFirst ? `${row.interviewerFirst} ${row.interviewerLast}` : "Unassigned"}</TD><TD className="capitalize">{row.type}</TD><TD><Badge tone="neutral">{row.status}</Badge></TD><TD><Link href={`/hiring/interviews/${row.id}`} className="text-primary">Open</Link></TD></TR>) : <TableEmpty colSpan={7}>No interviews scheduled.</TableEmpty>}
    </TBody></TableWrap></Card>
  </div>;
}
