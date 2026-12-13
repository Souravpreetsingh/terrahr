"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  candidates,
  employees,
  interviews,
  jobOpenings,
  onboarding,
  users,
} from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { formatINR, statusLabel, todayISO } from "@/lib/utils";

export type JobFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type InterviewFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type OfferFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type CandidateFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type ConvertFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type CandidateStage =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "hired"
  | "rejected";

type JobStatus = "open" | "on_hold" | "closed" | "draft";
type EmploymentType = "full_time" | "part_time" | "contract" | "intern";
type WorkMode = "onsite" | "hybrid" | "remote";
type InterviewType = "video" | "phone" | "onsite";
type InterviewStatus = "scheduled" | "completed" | "cancelled";
type EmployeeStatus = "active" | "probation" | "on_leave" | "terminated";

const DEFAULT_ONBOARDING_TASKS = [
  { id: "offer", label: "Offer letter signed", done: true, owner: "HR" },
  { id: "docs", label: "Identity & education documents verified", done: false, owner: "HR" },
  { id: "assets", label: "Laptop and access card issued", done: false, owner: "IT" },
  { id: "accounts", label: "Email, Slack and payroll accounts created", done: false, owner: "IT" },
  { id: "induction", label: "FreelancersBix induction session", done: false, owner: "People" },
  { id: "team", label: "Team introduction and buddy lunch", done: false, owner: "Manager" },
  { id: "policies", label: "Policy acknowledgements completed", done: false, owner: "Employee" },
  { id: "checkin", label: "30-day check-in scheduled", done: false, owner: "Manager" },
];

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function optionalId(value: FormDataEntryValue | null) {
  const n = Number(value ?? "");
  return Number.isFinite(n) && n > 0 ? n : null;
}

function optionalInteger(formData: FormData, key: string) {
  const raw = String(formData.get(key) ?? "").trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isJobStatus(value: string): value is JobStatus {
  return ["open", "on_hold", "closed", "draft"].includes(value);
}

function isEmploymentType(value: string): value is EmploymentType {
  return ["full_time", "part_time", "contract", "intern"].includes(value);
}

function isWorkMode(value: string): value is WorkMode {
  return ["onsite", "hybrid", "remote"].includes(value);
}

function isCandidateStage(value: string): value is CandidateStage {
  return ["applied", "screening", "interview", "offer", "hired", "rejected"].includes(value);
}

function isInterviewType(value: string): value is InterviewType {
  return ["video", "phone", "onsite"].includes(value);
}

function isInterviewStatus(value: string): value is InterviewStatus {
  return ["scheduled", "completed", "cancelled"].includes(value);
}

function isEmployeeStatus(value: string): value is EmployeeStatus {
  return ["active", "probation", "on_leave", "terminated"].includes(value);
}

function parseKolkataDateTime(value: string) {
  if (!value) return null;
  const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    ? `${value}:00+05:30`
    : `${value}+05:30`;
  const date = new Date(withSeconds);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateTimeLabel(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function revalidateHiring(extra: string[] = []) {
  const paths = new Set([
    "/hiring",
    "/hiring/jobs",
    "/hiring/candidates",
    "/onboarding",
    "/dashboard",
    "/employees",
    ...extra,
  ]);
  for (const path of paths) revalidatePath(path);
}

async function syncJobStatus(jobId: number) {
  const jobRows = await db
    .select({ openings: jobOpenings.openings, status: jobOpenings.status })
    .from(jobOpenings)
    .where(eq(jobOpenings.id, jobId))
    .limit(1);
  const job = jobRows[0];
  if (!job) return;

  const hiredRows = await db
    .select({ value: count() })
    .from(candidates)
    .where(and(eq(candidates.jobId, jobId), eq(candidates.stage, "hired")));
  const hired = Number(hiredRows[0]?.value ?? 0);

  if (hired >= job.openings && job.status !== "closed") {
    await db.update(jobOpenings).set({ status: "closed" }).where(eq(jobOpenings.id, jobId));
  }
}

export async function createCandidateAction(
  _state: CandidateFormState,
  formData: FormData,
): Promise<CandidateFormState> {
  const user = await assertHr();
  const jobId = optionalId(formData.get("jobId"));
  const firstName = text(formData, "firstName");
  const lastName = text(formData, "lastName");
  const email = text(formData, "email").toLowerCase();
  const phone = text(formData, "phone");
  const source = text(formData, "source") || "Direct";
  const appliedOn = text(formData, "appliedOn") || todayISO();
  const fieldErrors: Record<string, string> = {};

  if (!jobId) fieldErrors.jobId = "Choose a job opening.";
  if (!firstName) fieldErrors.firstName = "First name is required.";
  if (!lastName) fieldErrors.lastName = "Last name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (phone.length > 40) fieldErrors.phone = "Phone number must be 40 characters or fewer.";
  if (source.length > 80) fieldErrors.source = "Source must be 80 characters or fewer.";
  if (!isValidDate(appliedOn)) fieldErrors.appliedOn = "Choose a valid application date.";
  if (Object.keys(fieldErrors).length || !jobId) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const [jobRows, existing] = await Promise.all([
    db.select({ id: jobOpenings.id, title: jobOpenings.title, status: jobOpenings.status })
      .from(jobOpenings).where(eq(jobOpenings.id, jobId)).limit(1),
    db.select({ id: candidates.id }).from(candidates)
      .where(and(eq(candidates.jobId, jobId), eq(candidates.email, email))).limit(1),
  ]);
  const job = jobRows[0];
  if (!job || !["open", "on_hold"].includes(job.status)) {
    return { error: "Choose an active job opening.", fieldErrors: { jobId: "This opening is unavailable." } };
  }
  if (existing.length) {
    return { error: "This candidate is already listed for the selected opening.", fieldErrors: { email: "Use the existing candidate profile instead." } };
  }

  const inserted = await db.insert(candidates).values({
    jobId,
    firstName,
    lastName,
    email,
    phone: phone || null,
    source,
    appliedOn,
    stage: "applied",
  }).returning({ id: candidates.id });
  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `Candidate added: ${firstName} ${lastName} for ${job.title}`,
  });
  revalidateHiring([`/hiring/candidates/${inserted[0].id}`, `/hiring/jobs/${jobId}`]);
  redirect(`/hiring/candidates/${inserted[0].id}?created=1`);
}

/* ------------------------------------------------------------------ */
/* Job openings                                                       */
/* ------------------------------------------------------------------ */

type JobValues = {
  title: string;
  departmentId: number | null;
  location: string;
  employmentType: string;
  workMode: string;
  openings: number;
  salaryMin: number | null;
  salaryMax: number | null;
  description: string;
  requirements: string;
  hiringManagerId: number | null;
  status: string;
  postedOn: string;
};

function readJobValues(formData: FormData): JobValues {
  return {
    title: text(formData, "title"),
    departmentId: optionalId(formData.get("departmentId")),
    location: text(formData, "location") || "Remote, IN",
    employmentType: text(formData, "employmentType") || "full_time",
    workMode: text(formData, "workMode") || "hybrid",
    openings: Number(text(formData, "openings") || "1"),
    salaryMin: optionalInteger(formData, "salaryMin"),
    salaryMax: optionalInteger(formData, "salaryMax"),
    description: text(formData, "description"),
    requirements: text(formData, "requirements"),
    hiringManagerId: optionalId(formData.get("hiringManagerId")),
    status: text(formData, "status") || "open",
    postedOn: text(formData, "postedOn") || todayISO(),
  };
}

function validateJob(values: JobValues) {
  const fieldErrors: Record<string, string> = {};
  if (!values.title) fieldErrors.title = "Job title is required.";
  if (!values.location) fieldErrors.location = "Work location is required.";
  if (!Number.isFinite(values.openings) || values.openings < 1) {
    fieldErrors.openings = "There must be at least one opening.";
  }
  if (!isValidDate(values.postedOn)) {
    fieldErrors.postedOn = "Choose a valid posted date.";
  }
  if (values.salaryMin !== null && values.salaryMin < 0) {
    fieldErrors.salaryMin = "Salary cannot be negative.";
  }
  if (values.salaryMax !== null && values.salaryMax < 0) {
    fieldErrors.salaryMax = "Salary cannot be negative.";
  }
  if (
    values.salaryMin !== null &&
    values.salaryMax !== null &&
    values.salaryMin > values.salaryMax
  ) {
    fieldErrors.salaryMax = "Maximum salary must be greater than the minimum.";
  }
  if (!isJobStatus(values.status)) fieldErrors.status = "Choose a valid job status.";
  if (!isEmploymentType(values.employmentType)) {
    fieldErrors.employmentType = "Choose a valid employment type.";
  }
  if (!isWorkMode(values.workMode)) fieldErrors.workMode = "Choose a valid work mode.";
  return fieldErrors;
}

export async function createJobAction(
  _state: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  const user = await assertHr();
  const values = readJobValues(formData);
  const fieldErrors = validateJob(values);

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const inserted = await db
    .insert(jobOpenings)
    .values({
      title: values.title,
      departmentId: values.departmentId,
      location: values.location,
      employmentType: values.employmentType,
      workMode: values.workMode,
      openings: values.openings,
      salaryMin: values.salaryMin,
      salaryMax: values.salaryMax,
      description: values.description || null,
      requirements: values.requirements || null,
      hiringManagerId: values.hiringManagerId,
      status: values.status as JobStatus,
      postedOn: values.postedOn,
    })
    .returning({ id: jobOpenings.id });

  const id = inserted[0].id;
  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `New job opening: ${values.title} (${values.location})`,
  });

  revalidateHiring([`/hiring/jobs/${id}`]);
  redirect(`/hiring/jobs/${id}?created=1`);
}

export async function updateJobAction(
  jobId: number,
  _state: JobFormState,
  formData: FormData,
): Promise<JobFormState> {
  const user = await assertHr();
  const existing = await db
    .select({ id: jobOpenings.id })
    .from(jobOpenings)
    .where(eq(jobOpenings.id, jobId))
    .limit(1);
  if (!existing.length) {
    return { error: "That job opening no longer exists." };
  }

  const values = readJobValues(formData);
  const fieldErrors = validateJob(values);
  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  await db
    .update(jobOpenings)
    .set({
      title: values.title,
      departmentId: values.departmentId,
      location: values.location,
      employmentType: values.employmentType,
      workMode: values.workMode,
      openings: values.openings,
      salaryMin: values.salaryMin,
      salaryMax: values.salaryMax,
      description: values.description || null,
      requirements: values.requirements || null,
      hiringManagerId: values.hiringManagerId,
      status: values.status as JobStatus,
      postedOn: values.postedOn,
    })
    .where(eq(jobOpenings.id, jobId));

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `Job opening updated: ${values.title} (${values.location})`,
  });

  revalidateHiring([`/hiring/jobs/${jobId}`]);
  redirect(`/hiring/jobs/${jobId}?updated=1`);
}

/* ------------------------------------------------------------------ */
/* Candidates                                                         */
/* ------------------------------------------------------------------ */

export async function updateCandidateStageAction(
  candidateId: number,
  stage: CandidateStage,
) {
  const user = await assertHr();
  if (!Number.isFinite(candidateId) || !isCandidateStage(stage)) {
    throw new Error("Invalid candidate or stage");
  }

  const rows = await db
    .select({
      id: candidates.id,
      firstName: candidates.firstName,
      lastName: candidates.lastName,
      jobId: candidates.jobId,
      stage: candidates.stage,
      notes: candidates.notes,
      jobTitle: jobOpenings.title,
    })
    .from(candidates)
    .innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
    .where(eq(candidates.id, candidateId))
    .limit(1);
  const candidate = rows[0];
  if (!candidate) throw new Error("Candidate not found");
  if (
    stage === "hired" &&
    (candidate.stage !== "offer" || !candidate.notes?.includes("[Offer "))
  ) {
    throw new Error("Record an offer and mark it accepted before hiring this candidate.");
  }

  await db.update(candidates).set({ stage }).where(eq(candidates.id, candidateId));
  if (stage === "hired") {
    await syncJobStatus(candidate.jobId);
  }

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `${user.firstName} ${user.lastName} moved ${candidate.firstName} ${candidate.lastName} to ${statusLabel(stage)} for ${candidate.jobTitle}`,
  });

  revalidateHiring([
    `/hiring/candidates/${candidateId}`,
    `/hiring/jobs/${candidate.jobId}`,
  ]);
}

/* ------------------------------------------------------------------ */
/* Interviews                                                         */
/* ------------------------------------------------------------------ */

export async function createInterviewAction(
  _state: InterviewFormState,
  formData: FormData,
): Promise<InterviewFormState> {
  const user = await assertHr();
  const candidateId = optionalId(formData.get("candidateId"));
  const interviewerId = optionalId(formData.get("interviewerId"));
  const requestedJobId = optionalId(formData.get("jobId"));
  const scheduledAt = parseKolkataDateTime(text(formData, "scheduledAt"));
  const type = text(formData, "type") || "video";
  const mode = text(formData, "mode");
  const location = text(formData, "location");

  const fieldErrors: Record<string, string> = {};
  if (!candidateId) fieldErrors.candidateId = "Choose a candidate.";
  if (!interviewerId) fieldErrors.interviewerId = "Choose an interviewer.";
  if (!scheduledAt || scheduledAt.getTime() <= Date.now()) {
    fieldErrors.scheduledAt = "Choose a future date and time.";
  }
  if (!isInterviewType(type)) fieldErrors.type = "Choose a valid interview type.";

  if (Object.keys(fieldErrors).length || !candidateId) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const candidateRows = await db
    .select({
      id: candidates.id,
      firstName: candidates.firstName,
      lastName: candidates.lastName,
      jobId: candidates.jobId,
      stage: candidates.stage,
    })
    .from(candidates)
    .where(eq(candidates.id, candidateId))
    .limit(1);
  const candidate = candidateRows[0];
  if (!candidate) {
    return {
      error: "That candidate could not be found.",
      fieldErrors: { candidateId: "Choose a candidate from the list." },
    };
  }
  if (candidate.stage === "hired" || candidate.stage === "rejected") {
    return {
      error: "This candidate is no longer active in the interview pipeline.",
      fieldErrors: { candidateId: "Choose an active candidate." },
    };
  }

  const jobId = requestedJobId ?? candidate.jobId;
  const jobRows = await db
    .select({ id: jobOpenings.id, title: jobOpenings.title, status: jobOpenings.status })
    .from(jobOpenings)
    .where(eq(jobOpenings.id, jobId))
    .limit(1);
  const job = jobRows[0];
  if (!job || !["open", "on_hold"].includes(job.status)) {
    return {
      error: "That job opening could not be found.",
      fieldErrors: { jobId: "Choose a job opening from the list." },
    };
  }
  if (requestedJobId && requestedJobId !== candidate.jobId) {
    return {
      error: "The selected opening does not match this candidate.",
      fieldErrors: { jobId: "Choose the candidate’s linked opening." },
    };
  }
  const interviewerRows = await db
    .select({ id: employees.id })
    .from(employees)
    .where(and(eq(employees.id, interviewerId!), ne(employees.status, "terminated")))
    .limit(1);
  if (!interviewerRows.length) {
    return {
      error: "Choose an active employee as interviewer.",
      fieldErrors: { interviewerId: "This interviewer is unavailable." },
    };
  }

  const inserted = await db
    .insert(interviews)
    .values({
      candidateId,
      jobId,
      interviewerId,
      scheduledAt: scheduledAt!,
      type: type as InterviewType,
      mode: mode || null,
      location: location || null,
      status: "scheduled",
    })
    .returning({ id: interviews.id });

  if (["applied", "screening", "interview"].includes(candidate.stage)) {
    await db
      .update(candidates)
      .set({ stage: "interview" })
      .where(eq(candidates.id, candidateId));
  }

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `Interview scheduled for ${candidate.firstName} ${candidate.lastName} (${job.title}) on ${dateTimeLabel(scheduledAt!)}`,
  });

  revalidateHiring([
    `/hiring/interviews/${inserted[0].id}`,
    `/hiring/candidates/${candidateId}`,
    `/hiring/jobs/${jobId}`,
  ]);
  redirect(`/hiring/interviews/${inserted[0].id}?created=1`);
}

export async function submitInterviewFeedbackAction(
  interviewId: number,
  _state: InterviewFormState,
  formData: FormData,
): Promise<InterviewFormState> {
  const user = await assertHr();
  const status = text(formData, "status") || "completed";
  const ratingRaw = text(formData, "rating");
  const rating = ratingRaw ? Number(ratingRaw) : null;
  const feedback = text(formData, "feedback");

  const fieldErrors: Record<string, string> = {};
  if (!isInterviewStatus(status)) fieldErrors.status = "Choose a valid interview status.";
  if (rating !== null && (!Number.isFinite(rating) || rating < 1 || rating > 5)) {
    fieldErrors.rating = "Rating must be between 1 and 5.";
  }
  if (status === "completed" && !feedback) {
    fieldErrors.feedback = "Add feedback before marking the interview complete.";
  }
  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const rows = await db
    .select({
      id: interviews.id,
      candidateId: interviews.candidateId,
      jobId: interviews.jobId,
      firstName: candidates.firstName,
      lastName: candidates.lastName,
      jobTitle: jobOpenings.title,
    })
    .from(interviews)
    .innerJoin(candidates, eq(interviews.candidateId, candidates.id))
    .innerJoin(jobOpenings, eq(interviews.jobId, jobOpenings.id))
    .where(eq(interviews.id, interviewId))
    .limit(1);
  const interview = rows[0];
  if (!interview) return { error: "That interview could not be found." };

  await db
    .update(interviews)
    .set({
      status: status as InterviewStatus,
      rating,
      feedback: feedback || null,
    })
    .where(eq(interviews.id, interviewId));

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message:
      status === "completed"
        ? `Interview feedback submitted for ${interview.firstName} ${interview.lastName}${rating ? ` (${rating}/5)` : ""}`
        : `Interview ${status} for ${interview.firstName} ${interview.lastName}`,
  });

  revalidateHiring([
    `/hiring/interviews/${interviewId}`,
    `/hiring/candidates/${interview.candidateId}`,
    `/hiring/jobs/${interview.jobId}`,
  ]);
  redirect(`/hiring/interviews/${interviewId}?saved=1`);
}

/* ------------------------------------------------------------------ */
/* Offers                                                             */
/* ------------------------------------------------------------------ */

export async function sendOfferAction(
  candidateId: number,
  _state: OfferFormState,
  formData: FormData,
): Promise<OfferFormState> {
  const user = await assertHr();
  const designation = text(formData, "designation");
  const employmentType = text(formData, "employmentType") || "full_time";
  const joiningDate = text(formData, "joiningDate");
  const salaryRaw = text(formData, "salary");
  const salary = Number(salaryRaw);
  const note = text(formData, "notes").replace(/\s+/g, " ").replace(/·/g, "-");

  const fieldErrors: Record<string, string> = {};
  if (!designation) fieldErrors.designation = "Offered designation is required.";
  if (!isEmploymentType(employmentType)) {
    fieldErrors.employmentType = "Choose a valid employment type.";
  }
  if (!isValidDate(joiningDate) || joiningDate < todayISO()) {
    fieldErrors.joiningDate = "Choose a valid future joining date.";
  }
  if (!Number.isFinite(salary) || salary <= 0) {
    fieldErrors.salary = "Enter an annual CTC greater than zero.";
  }
  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const rows = await db
    .select({
      id: candidates.id,
      firstName: candidates.firstName,
      lastName: candidates.lastName,
      notes: candidates.notes,
      stage: candidates.stage,
      jobId: candidates.jobId,
      jobTitle: jobOpenings.title,
    })
    .from(candidates)
    .innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
    .where(eq(candidates.id, candidateId))
    .limit(1);
  const candidate = rows[0];
  if (!candidate) return { error: "That candidate could not be found." };
  if (candidate.stage === "hired" || candidate.stage === "rejected") {
    return { error: "This candidate is no longer eligible for an offer." };
  }

  const offerLine = `[Offer ${todayISO()}] Designation: ${designation} · CTC: ${salary} · Joining: ${joiningDate} · Type: ${employmentType}${note ? ` · Notes: ${note}` : ""}`;
  const previous = (candidate.notes ?? "").replace(/\n*\[Offer [^\]]*\][^\n]*/g, "").trim();
  const notes = [previous, offerLine].filter(Boolean).join("\n\n");

  await db
    .update(candidates)
    .set({ stage: "offer", notes })
    .where(eq(candidates.id, candidateId));

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `Offer sent to ${candidate.firstName} ${candidate.lastName} for ${candidate.jobTitle} (${formatINR(salary)} / year)`,
  });

  revalidateHiring([
    `/hiring/offers/${candidateId}`,
    `/hiring/candidates/${candidateId}`,
    `/hiring/jobs/${candidate.jobId}`,
  ]);
  redirect(`/hiring/offers/${candidateId}?sent=1`);
}

export async function markHiredAction(candidateId: number) {
  const user = await assertHr();
  const rows = await db
    .select({
      id: candidates.id,
      firstName: candidates.firstName,
      lastName: candidates.lastName,
      stage: candidates.stage,
      notes: candidates.notes,
      jobId: candidates.jobId,
      jobTitle: jobOpenings.title,
    })
    .from(candidates)
    .innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
    .where(eq(candidates.id, candidateId))
    .limit(1);
  const candidate = rows[0];
  if (!candidate) throw new Error("Candidate not found");
  if (candidate.stage !== "offer" || !candidate.notes?.includes("[Offer ")) {
    redirect(`/hiring/offers/${candidateId}?error=Record%20the%20offer%20before%20marking%20it%20accepted.`);
  }

  const updated = await db
    .update(candidates)
    .set({ stage: "hired" })
    .where(and(eq(candidates.id, candidateId), eq(candidates.stage, "offer")))
    .returning({ id: candidates.id });
  if (!updated.length) {
    redirect(`/hiring/offers/${candidateId}?error=This%20candidate%20was%20already%20updated.`);
  }
  await syncJobStatus(candidate.jobId);

  await db.insert(activities).values({
    employeeId: user.employeeId,
    type: "hiring",
    message: `${candidate.firstName} ${candidate.lastName} accepted the offer for ${candidate.jobTitle}`,
  });

  revalidateHiring([
    `/hiring/offers/${candidateId}`,
    `/hiring/candidates/${candidateId}`,
    `/hiring/jobs/${candidate.jobId}`,
  ]);
  redirect(`/hiring/offers/${candidateId}?hired=1`);
}

/* ------------------------------------------------------------------ */
/* Convert candidate to employee                                      */
/* ------------------------------------------------------------------ */

export async function convertCandidateAction(
  candidateId: number,
  _state: ConvertFormState,
  formData: FormData,
): Promise<ConvertFormState> {
  await assertHr();

  const candidateRows = await db
    .select({
      id: candidates.id,
      firstName: candidates.firstName,
      lastName: candidates.lastName,
      email: candidates.email,
      phone: candidates.phone,
      notes: candidates.notes,
      stage: candidates.stage,
      jobId: candidates.jobId,
      jobTitle: jobOpenings.title,
      jobDepartmentId: jobOpenings.departmentId,
      jobLocation: jobOpenings.location,
      jobEmploymentType: jobOpenings.employmentType,
      jobWorkMode: jobOpenings.workMode,
      hiringManagerId: jobOpenings.hiringManagerId,
    })
    .from(candidates)
    .innerJoin(jobOpenings, eq(candidates.jobId, jobOpenings.id))
    .where(eq(candidates.id, candidateId))
    .limit(1);
  const candidate = candidateRows[0];
  if (!candidate) return { error: "That candidate could not be found." };
  if (candidate.stage !== "hired" || !candidate.notes?.includes("[Offer ")) {
    return { error: "Mark the candidate’s offer as accepted before creating an employee account." };
  }

  const firstName = text(formData, "firstName");
  const lastName = text(formData, "lastName");
  const email = text(formData, "email").toLowerCase();
  const jobTitle = text(formData, "jobTitle");
  const joinedOn = text(formData, "joinedOn");
  const password = text(formData, "password");
  const role = text(formData, "role") === "hr_admin" ? "hr_admin" : "employee";
  const status = text(formData, "status") || "probation";
  const employmentType = text(formData, "employmentType") || "full_time";
  const workMode = text(formData, "workMode") || "hybrid";

  const fieldErrors: Record<string, string> = {};
  if (!firstName) fieldErrors.firstName = "First name is required.";
  if (!lastName) fieldErrors.lastName = "Last name is required.";
  if (!email || !email.includes("@")) fieldErrors.email = "Enter a valid work email.";
  if (!jobTitle) fieldErrors.jobTitle = "Job title is required.";
  if (!isValidDate(joinedOn)) fieldErrors.joinedOn = "Choose a valid joining date.";
  if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  if (!isEmploymentType(employmentType)) {
    fieldErrors.employmentType = "Choose a valid employment type.";
  }
  if (!isWorkMode(workMode)) fieldErrors.workMode = "Choose a valid work mode.";
  if (!isEmployeeStatus(status)) fieldErrors.status = "Choose a valid employee status.";

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const [employeeMatch, userMatch] = await Promise.all([
    db.select({ id: employees.id }).from(employees).where(eq(employees.email, email)).limit(1),
    db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1),
  ]);
  if (employeeMatch.length || userMatch.length) {
    return {
      error: "That email is already linked to an account. Use a different work email.",
      fieldErrors: { email: "This email is already in use by an employee login." },
    };
  }

  const countRows = await db.select({ value: sql<number>`count(*)` }).from(employees);
  const nextCode = `FBX-${String(Number(countRows[0]?.value ?? 0) + 1).padStart(3, "0")}`;

  const inserted = await db
    .insert(employees)
    .values({
      code: nextCode,
      firstName,
      lastName,
      email,
      phone: text(formData, "phone") || candidate.phone || null,
      role,
      jobTitle,
      departmentId:
        optionalId(formData.get("departmentId")) ?? candidate.jobDepartmentId ?? null,
      managerId: optionalId(formData.get("managerId")) ?? candidate.hiringManagerId ?? null,
      employmentType: employmentType as EmploymentType,
      status: status as EmployeeStatus,
      joinedOn,
      dateOfBirth: text(formData, "dateOfBirth") || null,
      location: text(formData, "location") || candidate.jobLocation || "Remote, IN",
      workMode: workMode as WorkMode,
      bio: text(formData, "bio") || candidate.notes || null,
      avatarColor: text(formData, "avatarColor") || "#4a7c59",
    })
    .returning({ id: employees.id, code: employees.code });

  const employee = inserted[0];

  await db.insert(users).values({
    employeeId: employee.id,
    email,
    passwordHash: hashPassword(password),
  });

  const onboardingRows = await db
    .insert(onboarding)
    .values({
      employeeId: employee.id,
      startDate: joinedOn,
      status: "scheduled",
      tasks: DEFAULT_ONBOARDING_TASKS.map((task) => ({ ...task })),
      buddyId: optionalId(formData.get("buddyId")),
    })
    .returning({ id: onboarding.id });

  await db
    .update(candidates)
    .set({ stage: "hired" })
    .where(eq(candidates.id, candidateId));
  await syncJobStatus(candidate.jobId);

  await db.insert(activities).values({
    employeeId: employee.id,
    type: "joined",
    message: `${firstName} ${lastName} joined as ${jobTitle} from the ${candidate.jobTitle} search`,
  });

  revalidateHiring([
    `/hiring/candidates/${candidateId}`,
    `/hiring/jobs/${candidate.jobId}`,
    `/onboarding/${onboardingRows[0].id}`,
    `/employees/${employee.id}`,
  ]);
  redirect(`/employees/${employee.id}?created=1`);
}

/* ------------------------------------------------------------------ */
/* Onboarding                                                         */
/* ------------------------------------------------------------------ */

export async function toggleOnboardingTaskAction(
  onboardingId: number,
  taskId: string,
) {
  await assertHr();
  const rows = await db
    .select({
      tasks: onboarding.tasks,
      status: onboarding.status,
      employeeId: onboarding.employeeId,
    })
    .from(onboarding)
    .where(eq(onboarding.id, onboardingId))
    .limit(1);
  const record = rows[0];
  if (!record) throw new Error("Onboarding record not found");

  let found = false;
  const tasks = record.tasks.map((task) => {
    if (task.id !== taskId) return task;
    found = true;
    return { ...task, done: !task.done };
  });
  if (!found) throw new Error("Onboarding task not found");

  const done = tasks.filter((task) => task.done).length;
  let status = record.status;
  if (status !== "completed") {
    status = done === 0 ? "scheduled" : "in_progress";
  }

  await db.update(onboarding).set({ tasks, status }).where(eq(onboarding.id, onboardingId));

  revalidatePath(`/onboarding/${onboardingId}`);
  revalidatePath("/onboarding");
  revalidatePath("/dashboard");
  revalidatePath(`/employees/${record.employeeId}`);
}

export async function completeOnboardingAction(onboardingId: number) {
  const user = await assertHr();
  const rows = await db
    .select({
      tasks: onboarding.tasks,
      status: onboarding.status,
      employeeId: onboarding.employeeId,
      firstName: employees.firstName,
      lastName: employees.lastName,
    })
    .from(onboarding)
    .innerJoin(employees, eq(onboarding.employeeId, employees.id))
    .where(eq(onboarding.id, onboardingId))
    .limit(1);
  const record = rows[0];
  if (!record) redirect("/onboarding");

  if (record.status !== "completed") {
    const allDone = record.tasks.length > 0 && record.tasks.every((task) => task.done);
    if (!allDone) {
      redirect(`/onboarding/${onboardingId}?error=incomplete`);
    }

    await db
      .update(onboarding)
      .set({ status: "completed" })
      .where(eq(onboarding.id, onboardingId));

    await db.insert(activities).values({
      employeeId: user.employeeId,
      type: "hiring",
      message: `Onboarding completed for ${record.firstName} ${record.lastName}`,
    });
  }

  revalidatePath(`/onboarding/${onboardingId}`);
  revalidatePath("/onboarding");
  revalidatePath("/dashboard");
  revalidatePath(`/employees/${record.employeeId}`);
  redirect(`/onboarding/${onboardingId}?completed=1`);
}
