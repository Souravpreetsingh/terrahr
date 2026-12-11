"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { JobFormState } from "@/lib/actions/hiring";
import {
  Field,
  FormGrid,
  FormSection,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "./submit-button";

export type JobDefaults = {
  title?: string;
  departmentId?: number | null;
  location?: string;
  employmentType?: string;
  workMode?: string;
  openings?: number;
  salaryMin?: number | null;
  salaryMax?: number | null;
  description?: string | null;
  requirements?: string | null;
  hiringManagerId?: number | null;
  status?: string;
  postedOn?: string;
};

export function JobForm({
  action,
  departments,
  managers,
  defaults = {},
  submitLabel = "Publish job",
  cancelHref,
  today,
}: {
  action: (state: JobFormState, formData: FormData) => Promise<JobFormState>;
  departments: { id: number; name: string }[];
  managers: { id: number; firstName: string; lastName: string; jobTitle: string }[];
  defaults?: JobDefaults;
  submitLabel?: string;
  cancelHref: string;
  today: string;
}) {
  const [state, formAction] = useActionState<JobFormState, FormData>(action, {});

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
          title="Basic role information"
          description="Core details about the position, team and hiring timeline."
        >
          <FormGrid>
            <Field
              label="Job title"
              htmlFor="title"
              required
              error={state.fieldErrors?.title}
              className="sm:col-span-2"
            >
              <Input
                id="title"
                name="title"
                defaultValue={defaults.title}
                placeholder="Senior Product Designer"
              />
            </Field>
            <Field label="Department" htmlFor="departmentId">
              <Select
                id="departmentId"
                name="departmentId"
                defaultValue={defaults.departmentId ?? ""}
              >
                <option value="">Unassigned</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Hiring manager" htmlFor="hiringManagerId">
              <Select
                id="hiringManagerId"
                name="hiringManagerId"
                defaultValue={defaults.hiringManagerId ?? ""}
              >
                <option value="">No hiring manager</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.firstName} {manager.lastName} — {manager.jobTitle}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Work location"
              htmlFor="location"
              required
              error={state.fieldErrors?.location}
            >
              <Input
                id="location"
                name="location"
                defaultValue={defaults.location ?? "Bengaluru, IN"}
                placeholder="Bengaluru, IN"
              />
            </Field>
            <Field label="Employment type" htmlFor="employmentType">
              <Select
                id="employmentType"
                name="employmentType"
                defaultValue={defaults.employmentType ?? "full_time"}
              >
                <option value="full_time">Full time</option>
                <option value="part_time">Part time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </Select>
            </Field>
            <Field label="Work mode" htmlFor="workMode">
              <Select
                id="workMode"
                name="workMode"
                defaultValue={defaults.workMode ?? "hybrid"}
              >
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
              </Select>
            </Field>
            <Field
              label="Number of openings"
              htmlFor="openings"
              error={state.fieldErrors?.openings}
            >
              <Input
                id="openings"
                name="openings"
                type="number"
                min={1}
                step={1}
                defaultValue={defaults.openings ?? 1}
              />
            </Field>
            <Field
              label="Posted date"
              htmlFor="postedOn"
              error={state.fieldErrors?.postedOn}
            >
              <Input
                id="postedOn"
                name="postedOn"
                type="date"
                defaultValue={defaults.postedOn ?? today}
              />
            </Field>
            <Field label="Status" htmlFor="status" error={state.fieldErrors?.status}>
              <Select id="status" name="status" defaultValue={defaults.status ?? "open"}>
                <option value="open">Open</option>
                <option value="on_hold">On hold</option>
                <option value="draft">Draft</option>
                <option value="closed">Closed</option>
              </Select>
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection
          title="Compensation"
          description="The annual salary band for this role. Leave either field blank if it is not decided yet."
        >
          <FormGrid>
            <Field
              label="Salary minimum (INR / year)"
              htmlFor="salaryMin"
              error={state.fieldErrors?.salaryMin}
            >
              <Input
                id="salaryMin"
                name="salaryMin"
                type="number"
                min={0}
                step={1000}
                defaultValue={defaults.salaryMin ?? ""}
                placeholder="1200000"
              />
            </Field>
            <Field
              label="Salary maximum (INR / year)"
              htmlFor="salaryMax"
              error={state.fieldErrors?.salaryMax}
            >
              <Input
                id="salaryMax"
                name="salaryMax"
                type="number"
                min={0}
                step={1000}
                defaultValue={defaults.salaryMax ?? ""}
                placeholder="1800000"
              />
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection
          title="Role description & requirements"
          description="Describe the day-to-day impact and the skills you are looking for."
        >
          <Field label="Job description" htmlFor="description">
            <Textarea
              id="description"
              name="description"
              defaultValue={defaults.description ?? ""}
              placeholder="What this person will own and the impact they will have…"
              className="min-h-32"
            />
          </Field>
          <Field
            label="Requirements"
            htmlFor="requirements"
            hint="Add one requirement per line — these render as a list on the job page."
          >
            <Textarea
              id="requirements"
              name="requirements"
              defaultValue={defaults.requirements ?? ""}
              placeholder="6+ years of product design experience&#10;Strong systems thinking&#10;Comfortable running research"
              className="min-h-32"
            />
          </Field>
        </FormSection>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-on-surface-variant">
          <Icon name="info" className="mr-1 align-middle !text-[16px]" />
          Publishing an open role makes it visible in the hiring pipeline.
        </p>
        <div className="flex items-center gap-3">
          <Link href={cancelHref} className={buttonClass("ghost", "lg")}>
            Cancel
          </Link>
          <SubmitButton label={submitLabel} icon="work" />
        </div>
      </div>
    </form>
  );
}
