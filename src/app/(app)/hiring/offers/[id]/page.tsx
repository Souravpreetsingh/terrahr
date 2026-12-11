import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { candidates, jobOpenings } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { formatDate, formatINR, todayISO } from "@/lib/utils";
import { parseOffer, roleBandMidpoint } from "@/components/hiring/offer-utils";
import { sendOfferAction, markHiredAction } from "@/lib/actions/hiring";
import { OfferForm } from "@/components/hiring/offer-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Offer management" };

export default async function OfferPage({ params, searchParams }: PageProps<"/hiring/offers/[id]">) {
  await assertHr();
  const [{ id: rawId }, search] = await Promise.all([params, searchParams]);
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const rows = await db.select({
    id: candidates.id, firstName: candidates.firstName, lastName: candidates.lastName,
    email: candidates.email, phone: candidates.phone, stage: candidates.stage,
    notes: candidates.notes, jobId: jobOpenings.id, jobTitle: jobOpenings.title,
    salaryMin: jobOpenings.salaryMin, salaryMax: jobOpenings.salaryMax,
    employmentType: jobOpenings.employmentType,
  }).from(candidates).innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
    .where(eq(candidates.id, id)).limit(1);
  const candidate = rows[0];
  if (!candidate) notFound();
  const offer = parseOffer(candidate.notes);
  const action = sendOfferAction.bind(null, candidate.id);
  const hiredAction = markHiredAction.bind(null, candidate.id);
  const joiningDefaultDate = new Date(`${todayISO()}T12:00:00.000Z`);
  joiningDefaultDate.setUTCDate(joiningDefaultDate.getUTCDate() + 30);
  const joiningDefault = joiningDefaultDate.toISOString().slice(0, 10);
  return <div className="space-y-6">
    <PageHeader eyebrow="Hiring · Offers" title={`Offer · ${candidate.firstName} ${candidate.lastName}`} description={`${candidate.jobTitle} · ${candidate.email}`} actions={<Link href={`/hiring/candidates/${candidate.id}`} className={buttonClass("secondary", "md")}>Candidate profile</Link>} />
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card><CardHeader title={offer ? "Update offer terms" : "Prepare offer"} subtitle="Record the proposed designation, annual CTC, and joining date." /><CardBody><OfferForm action={action} defaults={{ designation: offer?.designation ?? candidate.jobTitle, employmentType: offer?.employmentType ?? candidate.employmentType, joiningDate: offer?.joiningDate ?? joiningDefault, salary: offer?.salary ?? roleBandMidpoint(candidate.salaryMin, candidate.salaryMax), notes: offer?.notes }} /></CardBody></Card>
      <Card><CardHeader title="Offer status" /><CardBody className="space-y-4">
        <div className="flex items-center gap-2"><Badge tone="neutral">{candidate.stage}</Badge>{offer ? <Badge tone="success">Offer recorded</Badge> : null}</div>
        {offer ? <div className="space-y-2 text-sm"><p className="font-bold">{offer.designation}</p><p>{formatINR(offer.salary)} / year</p><p className="text-on-surface-variant">Proposed joining: {formatDate(offer.joiningDate)}</p><p className="text-on-surface-variant">Recorded: {formatDate(offer.date)}</p>{offer.notes ? <p className="whitespace-pre-wrap">{offer.notes}</p> : null}</div> : <p className="text-sm text-on-surface-variant">Save the offer terms to move this candidate to the Offer stage.</p>}
        {candidate.stage === "offer" && offer ? <form action={hiredAction}><button type="submit" className={buttonClass("primary", "md", "w-full")}><Icon name="verified" className="!text-[18px]" /> Mark offer accepted</button></form> : null}
        {candidate.stage === "hired" ? <Link href={`/hiring/convert/${candidate.id}`} className={`${buttonClass("primary", "md")} w-full`}>Convert to employee</Link> : null}
        {typeof search.error === "string" ? <p role="alert" className="text-sm text-error">{search.error}</p> : null}
        {typeof search.sent === "string" ? <p role="status" className="text-sm text-primary">Offer terms saved.</p> : null}
        {typeof search.hired === "string" ? <p role="status" className="text-sm text-primary">Candidate marked as hired.</p> : null}
      </CardBody></Card>
    </div>
  </div>;
}
