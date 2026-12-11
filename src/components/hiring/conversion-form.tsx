"use client";

import { useActionState } from "react";
import type { ConvertFormState } from "@/lib/actions/hiring";
import { Field, FormGrid, Input, Select, Textarea } from "@/components/ui/form";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "./submit-button";

export function ConversionForm({
  action,
  defaults,
  departments,
  employees,
}: {
  action: (state: ConvertFormState, formData: FormData) => Promise<ConvertFormState>;
  defaults: {
    firstName: string; lastName: string; email: string; phone: string;
    jobTitle: string; joinedOn: string; employmentType: string; workMode: string;
    location: string; bio: string; departmentId: number | null; managerId: number | null;
  };
  departments: { id: number; name: string }[];
  employees: { id: number; firstName: string; lastName: string; jobTitle: string }[];
}) {
  const [state, formAction] = useActionState<ConvertFormState, FormData>(action, {});
  const errors = state.fieldErrors ?? {};
  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <p role="alert" className="rounded-xl border border-error/20 bg-error-container/40 p-3 text-sm text-error">{state.error}</p> : null}
      <Card className="p-6"><FormGrid>
        <Field label="First name" htmlFor="firstName" required error={errors.firstName}><Input id="firstName" name="firstName" required defaultValue={defaults.firstName} /></Field>
        <Field label="Last name" htmlFor="lastName" required error={errors.lastName}><Input id="lastName" name="lastName" required defaultValue={defaults.lastName} /></Field>
        <Field label="Work email" htmlFor="email" required error={errors.email}><Input id="email" name="email" type="email" required defaultValue={defaults.email} /></Field>
        <Field label="Phone" htmlFor="phone"><Input id="phone" name="phone" type="tel" defaultValue={defaults.phone} /></Field>
        <Field label="Job title" htmlFor="jobTitle" required error={errors.jobTitle}><Input id="jobTitle" name="jobTitle" required defaultValue={defaults.jobTitle} /></Field>
        <Field label="Joining date" htmlFor="joinedOn" required error={errors.joinedOn}><Input id="joinedOn" name="joinedOn" type="date" required defaultValue={defaults.joinedOn} /></Field>
        <Field label="Initial password" htmlFor="password" required error={errors.password} hint="At least 8 characters. Share it securely with the new employee."><Input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required /></Field>
        <Field label="Employment type" htmlFor="employmentType" error={errors.employmentType}><Select id="employmentType" name="employmentType" defaultValue={defaults.employmentType}><option value="full_time">Full time</option><option value="part_time">Part time</option><option value="contract">Contract</option><option value="intern">Intern</option></Select></Field>
        <Field label="Work mode" htmlFor="workMode" error={errors.workMode}><Select id="workMode" name="workMode" defaultValue={defaults.workMode}><option value="hybrid">Hybrid</option><option value="onsite">Onsite</option><option value="remote">Remote</option></Select></Field>
        <Field label="Employee status" htmlFor="status" error={errors.status}><Select id="status" name="status" defaultValue="probation"><option value="probation">Probation</option><option value="active">Active</option></Select></Field>
        <Field label="Department" htmlFor="departmentId"><Select id="departmentId" name="departmentId" defaultValue={defaults.departmentId ?? ""}><option value="">Unassigned</option>{departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}</Select></Field>
        <Field label="Manager" htmlFor="managerId"><Select id="managerId" name="managerId" defaultValue={defaults.managerId ?? ""}><option value="">No manager</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName} — {employee.jobTitle}</option>)}</Select></Field>
        <Field label="Location" htmlFor="location"><Input id="location" name="location" defaultValue={defaults.location} /></Field>
        <Field label="Date of birth" htmlFor="dateOfBirth"><Input id="dateOfBirth" name="dateOfBirth" type="date" /></Field>
        <Field label="Onboarding buddy" htmlFor="buddyId"><Select id="buddyId" name="buddyId" defaultValue=""><option value="">Assign later</option>{employees.map((employee) => <option key={employee.id} value={employee.id}>{employee.firstName} {employee.lastName}</option>)}</Select></Field>
        <Field label="Bio / notes" htmlFor="bio" className="sm:col-span-2"><Textarea id="bio" name="bio" rows={3} defaultValue={defaults.bio} /></Field>
      </FormGrid></Card>
      <p className="flex items-start gap-2 text-xs text-on-surface-variant"><Icon name="info" className="!text-[17px]" />Converting creates the employee profile, employee login, and onboarding checklist.</p>
      <div className="flex justify-end"><SubmitButton label="Create employee & onboarding" icon="person_add" /></div>
    </form>
  );
}
