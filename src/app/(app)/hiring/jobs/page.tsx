import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { candidates, departments, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Select } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Job openings" };
const statuses = ["open", "on_hold", "draft", "closed"] as const;

export default async function HiringJobsPage(props: PageProps<"/hiring/jobs">) {
  await assertHr();
  const search = await props.searchParams;
  const status = typeof search.status === "string" && statuses.includes(search.status as (typeof statuses)[number]) ? search.status : "";
  const rows = await db.select({
    id: jobOpenings.id,
    title: jobOpenings.title,
    department: departments.name,
    location: jobOpenings.location,
    employmentType: jobOpenings.employmentType,
    workMode: jobOpenings.workMode,
    status: jobOpenings.status,
    openings: jobOpenings.openings,
    postedOn: jobOpenings.postedOn,
    applicants: sql<number>`count(${candidates.id})`,
  }).from(jobOpenings)
    .leftJoin(departments, eq(jobOpenings.departmentId, departments.id))
    .leftJoin(candidates, eq(candidates.jobId, jobOpenings.id))
    .where(status ? eq(jobOpenings.status, status as (typeof statuses)[number]) : undefined)
    .groupBy(jobOpenings.id, departments.id).orderBy(desc(jobOpenings.createdAt)).limit(200);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Hiring" title="Job openings" description="Create and maintain roles, then follow each opening’s candidate pipeline." actions={<><Link href="/hiring" className={buttonClass("secondary", "md")}>Hiring overview</Link><Link href="/hiring/jobs/new" className={buttonClass("primary", "md")}>Create job</Link></>} />
      <Card><div className="border-b border-outline-variant/20 p-5"><form action="/hiring/jobs" method="get" className="flex flex-wrap items-end gap-3"><Field label="Status" htmlFor="status"><Select id="status" name="status" defaultValue={status}><option value="">All statuses</option>{statuses.map((value) => <option key={value} value={value}>{value.replace("_", " ")}</option>)}</Select></Field><button type="submit" className={buttonClass("primary", "md")}>Filter jobs</button></form></div>
        <TableWrap><THead><TH>Job title</TH><TH>Department</TH><TH>Location</TH><TH>Type / mode</TH><TH>Openings</TH><TH>Applicants</TH><TH>Posted</TH><TH>Status</TH><TH /></THead><TBody>
          {rows.length ? rows.map((job) => <TR key={job.id}><TD className="font-semibold">{job.title}</TD><TD>{job.department ?? "Unassigned"}</TD><TD>{job.location}</TD><TD className="capitalize">{job.employmentType.replace("_", " ")} · {job.workMode}</TD><TD>{job.openings}</TD><TD>{job.applicants}</TD><TD>{formatDate(job.postedOn)}</TD><TD><Badge tone="neutral">{job.status.replace("_", " ")}</Badge></TD><TD><Link href={`/hiring/jobs/${job.id}`} className="font-semibold text-primary">Open</Link></TD></TR>) : <TableEmpty colSpan={9}>No job openings match this filter.</TableEmpty>}
        </TBody></TableWrap>
      </Card>
    </div>
  );
}
