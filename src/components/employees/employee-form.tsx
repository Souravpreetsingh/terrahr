"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import type { EmployeeFormState } from "@/lib/actions/employees";
import { Field, FormGrid, FormSection, Input, Select, Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export type EmployeeDefaults = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  jobTitle?: string;
  departmentId?: number | null;
  managerId?: number | null;
  employmentType?: string;
  status?: string;
  joinedOn?: string;
  dateOfBirth?: string | null;
  location?: string | null;
  workMode?: string;
  bio?: string | null;
  avatarColor?: string;
  role?: string;
};

const colors = [
  "#4a7c59",
  "#3f6f5f",
  "#5d6b3f",
  "#6b7f4e",
  "#8a6f47",
  "#9a7b4f",
  "#8a5e4b",
  "#7a5c52",
  "#6d5a7a",
  "#2f5d46",
];

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
      {pending ? (
        <Icon name="progress_activity" className="animate-spin !text-[18px]" />
      ) : (
        <Icon name="check" className="!text-[18px]" />
      )}
      {pending ? "Saving…" : label}
    </button>
  );
}

export function EmployeeForm({
  action,
  departments,
  managers,
  defaults = {},
  submitLabel = "Create employee",
  cancelHref,
  passwordHint = "Leave blank to generate a unique temporary password. The employee must change it on first sign-in.",
}: {
  action: (state: EmployeeFormState, formData: FormData) => Promise<EmployeeFormState>;
  departments: { id: number; name: string }[];
  managers: { id: number; firstName: string; lastName: string; jobTitle: string }[];
  defaults?: EmployeeDefaults;
  submitLabel?: string;
  cancelHref: string;
  passwordHint?: string;
}) {
  const [state, formAction] = useActionState<EmployeeFormState, FormData>(action, {});
  const [color, setColor] = useState(defaults.avatarColor ?? "#4a7c59");
  const [copied, setCopied] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-5">
      {state.created ? (
        <div className="rounded-[12px] border border-primary/25 bg-primary-fixed/30 p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
              <Icon name="check" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-headline text-base font-bold text-on-surface">
                Sign-in account created
              </p>
              <p className="mt-1 text-sm text-on-surface-variant">
                Share this temporary password with {state.created.email} privately.
                It works once and must be changed at first sign-in.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] bg-surface-container-lowest px-3 py-2">
                <code className="text-sm font-bold tracking-wide text-on-surface">
                  {state.created.tempPassword}
                </code>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(state.created!.tempPassword);
                    setCopied(true);
                  }}
                  className={buttonClass("secondary", "sm")}
                >
                  <Icon name={copied ? "check" : "content_copy"} className="!text-[16px]" />
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <Link
                href={`/employees/${state.created.employeeId}`}
                className="mt-3 inline-flex text-xs font-bold text-primary hover:underline"
              >
                Open employee profile
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {state.error ? (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-error/20 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[18px]" />
          {state.error}
        </div>
      ) : null}

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection title="Personal information" description="The basics we use across the directory and communications.">
          <FormGrid>
            <Field label="First name" htmlFor="firstName" required error={state.fieldErrors?.firstName}>
              <Input id="firstName" name="firstName" defaultValue={defaults.firstName} placeholder="Aisha" />
            </Field>
            <Field label="Last name" htmlFor="lastName" required error={state.fieldErrors?.lastName}>
              <Input id="lastName" name="lastName" defaultValue={defaults.lastName} placeholder="Khan" />
            </Field>
            <Field label="Work email" htmlFor="email" required error={state.fieldErrors?.email}>
              <Input id="email" name="email" type="email" defaultValue={defaults.email} placeholder="aisha.khan@freelancersbix.com" />
            </Field>
            <Field label="Phone" htmlFor="phone">
              <Input id="phone" name="phone" defaultValue={defaults.phone ?? ""} placeholder="+91 98159 22200" />
            </Field>
            <Field label="Date of birth" htmlFor="dateOfBirth">
              <Input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={defaults.dateOfBirth ?? ""} />
            </Field>
            <Field label="Base location" htmlFor="location">
              <Input id="location" name="location" defaultValue={defaults.location ?? "Remote, IN"} />
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection title="Employment" description="Role, team and how this person works with the team.">
          <FormGrid>
            <Field label="Job title" htmlFor="jobTitle" required error={state.fieldErrors?.jobTitle}>
              <Input id="jobTitle" name="jobTitle" defaultValue={defaults.jobTitle} placeholder="Product Designer" />
            </Field>
            <Field label="Department" htmlFor="departmentId">
              <Select id="departmentId" name="departmentId" defaultValue={defaults.departmentId ?? ""}>
                <option value="">Unassigned</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Reporting manager" htmlFor="managerId">
              <Select id="managerId" name="managerId" defaultValue={defaults.managerId ?? ""}>
                <option value="">No manager</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.firstName} {manager.lastName} — {manager.jobTitle}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Employment type" htmlFor="employmentType">
              <Select id="employmentType" name="employmentType" defaultValue={defaults.employmentType ?? "full_time"}>
                <option value="full_time">Full time</option>
                <option value="part_time">Part time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </Select>
            </Field>
            <Field label="Work mode" htmlFor="workMode">
              <Select id="workMode" name="workMode" defaultValue={defaults.workMode ?? "hybrid"}>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
              </Select>
            </Field>
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue={defaults.status ?? "active"}>
                <option value="active">Active</option>
                <option value="probation">Probation</option>
                <option value="on_leave">On leave</option>
                <option value="terminated">Terminated</option>
              </Select>
            </Field>
            <Field label="Joining date" htmlFor="joinedOn" required error={state.fieldErrors?.joinedOn}>
              <Input id="joinedOn" name="joinedOn" type="date" defaultValue={defaults.joinedOn ?? today} />
            </Field>
            <Field label="Access level" htmlFor="role" hint="HR admins can see the entire workspace.">
              <Select id="role" name="role" defaultValue={defaults.role ?? "employee"}>
                <option value="employee">Employee</option>
                <option value="hr_admin">HR admin</option>
              </Select>
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection title="Profile & account" description="A short bio and the avatar tone used across FreelancersBix.">
          <Field label="Bio" htmlFor="bio">
            <Textarea id="bio" name="bio" defaultValue={defaults.bio ?? ""} placeholder="A sentence or two about this person." />
          </Field>
          <div>
            <p className="mb-2 text-sm font-semibold text-on-surface">Avatar tone</p>
            <div className="flex flex-wrap gap-2">
              {colors.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-label={`Use ${option}`}
                  onClick={() => setColor(option)}
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-transform hover:scale-110",
                    color === option ? "border-on-surface" : "border-transparent",
                  )}
                  style={{ backgroundColor: option }}
                />
              ))}
            </div>
            <input type="hidden" name="avatarColor" value={color} />
          </div>
          <Field
            label="Temporary password (optional)"
            htmlFor="password"
            hint={passwordHint}
            error={state.fieldErrors?.password}
          >
            <Input id="password" name="password" type="text" placeholder="Leave blank to generate one" />
          </Field>
        </FormSection>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={cancelHref} className={buttonClass("ghost", "lg")}>
          Cancel
        </Link>
        <Submit label={submitLabel} />
      </div>
    </form>
  );
}
