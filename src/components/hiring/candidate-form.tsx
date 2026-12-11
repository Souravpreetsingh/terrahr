"use client";

import { useActionState } from "react";
import type { CandidateFormState } from "@/lib/actions/hiring";
import { Field, FormGrid, Input, Select } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "./submit-button";

export function CandidateForm({
  action,
  jobs,
  today,
  defaultJobId,
}: {
  action: (state: CandidateFormState, formData: FormData) => Promise<CandidateFormState>;
  jobs: { id: number; title: string; department: string | null }[];
  today: string;
  defaultJobId?: number;
}) {
  const [state, formAction] = useActionState<CandidateFormState, FormData>(action, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <p role="alert" className="rounded-xl border border-error/20 bg-error-container/40 p-3 text-sm text-error">{state.error}</p> : null}
      <Card className="p-6">
        <FormGrid>
          <Field label="Job opening" htmlFor="jobId" required error={errors.jobId} className="sm:col-span-2">
            <Select id="jobId" name="jobId" required defaultValue={defaultJobId ?? ""}><option value="" disabled>Select a job</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}{job.department ? ` · ${job.department}` : ""}</option>)}</Select>
          </Field>
          <Field label="First name" htmlFor="firstName" required error={errors.firstName}><Input id="firstName" name="firstName" required /></Field>
          <Field label="Last name" htmlFor="lastName" required error={errors.lastName}><Input id="lastName" name="lastName" required /></Field>
          <Field label="Email" htmlFor="email" required error={errors.email}><Input id="email" name="email" type="email" required /></Field>
          <Field label="Phone" htmlFor="phone" error={errors.phone}><Input id="phone" name="phone" type="tel" /></Field>
          <Field label="Source" htmlFor="source" error={errors.source}><Input id="source" name="source" defaultValue="Direct" /></Field>
          <Field label="Applied on" htmlFor="appliedOn" required error={errors.appliedOn}><Input id="appliedOn" name="appliedOn" type="date" defaultValue={today} required /></Field>
        </FormGrid>
      </Card>
      <div className="flex justify-end"><SubmitButton label="Add candidate" icon="person_add" /></div>
    </form>
  );
}
