"use client";

import { useActionState, useState } from "react";
import {
  createInterviewAction,
  type InterviewFormState,
} from "@/lib/actions/hiring";
import {
  Field,
  FormGrid,
  FormSection,
  Input,
  Select,
} from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "./submit-button";

export type CandidateOption = {
  id: number;
  firstName: string;
  lastName: string;
  jobId: number;
  jobTitle: string;
};

export type InterviewerOption = {
  id: number;
  firstName: string;
  lastName: string;
  jobTitle: string;
};

export function InterviewForm({
  candidates,
  jobs,
  interviewers,
  defaults = {},
}: {
  candidates: CandidateOption[];
  jobs: { id: number; title: string }[];
  interviewers: InterviewerOption[];
  defaults?: {
    candidateId?: number;
    jobId?: number;
    scheduledAt?: string;
    type?: string;
    mode?: string;
    location?: string;
  };
}) {
  const [state, formAction] = useActionState<InterviewFormState, FormData>(
    createInterviewAction,
    {},
  );
  const [candidateId, setCandidateId] = useState(
    defaults.candidateId ? String(defaults.candidateId) : "",
  );
  const [jobId, setJobId] = useState(defaults.jobId ? String(defaults.jobId) : "");
  const [type, setType] = useState(defaults.type ?? "video");
  const [mode, setMode] = useState(defaults.mode ?? "Google Meet");

  function handleCandidateChange(value: string) {
    setCandidateId(value);
    const candidate = candidates.find((option) => String(option.id) === value);
    if (candidate) setJobId(String(candidate.jobId));
  }

  function handleTypeChange(value: string) {
    setType(value);
    setMode(value === "onsite" ? "In person" : value === "phone" ? "Phone call" : "Google Meet");
  }

  const modePlaceholder =
    type === "onsite"
      ? "In person"
      : type === "phone"
        ? "Phone call"
        : "Google Meet / Zoom";
  const locationPlaceholder =
    type === "onsite"
      ? "Bengaluru Studio · Room Neem"
      : type === "phone"
        ? "+91 98450 11000"
        : "https://meet.terrahr.com/…";

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-error/20 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[18px]" />
          {state.error}
        </div>
      ) : null}

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection
          title="Interview details"
          description="Pick the candidate, panel and time. The candidate moves to the Interview stage automatically."
        >
          <FormGrid>
            <Field
              label="Candidate"
              htmlFor="candidateId"
              required
              error={state.fieldErrors?.candidateId}
            >
              <Select
                id="candidateId"
                name="candidateId"
                value={candidateId}
                onChange={(event) => handleCandidateChange(event.target.value)}
              >
                <option value="">Select a candidate</option>
                {candidates.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.firstName} {candidate.lastName} — {candidate.jobTitle}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Job opening" htmlFor="jobId" error={state.fieldErrors?.jobId}>
              <Select
                id="jobId"
                name="jobId"
                value={jobId}
                onChange={(event) => setJobId(event.target.value)}
              >
                <option value="">Use the candidate&apos;s role</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Interviewer"
              htmlFor="interviewerId"
              required
              error={state.fieldErrors?.interviewerId}
            >
              <Select
                id="interviewerId"
                name="interviewerId"
                defaultValue={interviewers[0]?.id ?? ""}
              >
                <option value="">Select an interviewer</option>
                {interviewers.map((interviewer) => (
                  <option key={interviewer.id} value={interviewer.id}>
                    {interviewer.firstName} {interviewer.lastName} — {interviewer.jobTitle}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Date & time (IST)"
              htmlFor="scheduledAt"
              required
              error={state.fieldErrors?.scheduledAt}
            >
              <Input
                id="scheduledAt"
                name="scheduledAt"
                type="datetime-local"
                defaultValue={defaults.scheduledAt}
              />
            </Field>
            <Field label="Interview type" htmlFor="type" error={state.fieldErrors?.type}>
              <Select
                id="type"
                name="type"
                value={type}
                onChange={(event) => handleTypeChange(event.target.value)}
              >
                <option value="video">Video call</option>
                <option value="phone">Phone call</option>
                <option value="onsite">Onsite</option>
              </Select>
            </Field>
            <Field
              label="Mode / platform"
              htmlFor="mode"
              hint="For example Google Meet, Zoom or In person."
            >
              <Input
                id="mode"
                name="mode"
                value={mode}
                onChange={(event) => setMode(event.target.value)}
                placeholder={modePlaceholder}
              />
            </Field>
            <Field
              label="Location / meeting link"
              htmlFor="location"
              className="sm:col-span-2"
            >
              <Input
                id="location"
                name="location"
                defaultValue={defaults.location ?? ""}
                placeholder={locationPlaceholder}
              />
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-on-surface-variant">
          <Icon name="info" className="mr-1 align-middle !text-[16px]" />
          The interview appears on the hiring dashboard and candidate timeline.
        </p>
        <SubmitButton label="Schedule interview" icon="calendar_add_on" />
      </div>
    </form>
  );
}
