import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { employeeSalaries, employees, salaryStructures } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { listEmployeeSalaries } from "@/components/payroll/queries";
import { updateSalaryAction } from "@/lib/actions/payroll";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Field, Input, Select } from "@/components/ui/form";
import { Button, buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Employee salary" };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return typeof value === "string" ? value : ""; }

export default async function EmployeeSalaryPage(props: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  await requireHr();
  const [{ id: rawId }, search] = await Promise.all([props.params, props.searchParams]);
  const employeeId = Number(rawId);
  if (!Number.isInteger(employeeId) || employeeId <= 0) notFound();
  const [employeeRows, structureRows, salaryRows, employeesWithSalary] = await Promise.all([
    db.select({ id: employees.id, firstName: employees.firstName, lastName: employees.lastName, code: employees.code, jobTitle: employees.jobTitle }).from(employees).where(eq(employees.id, employeeId)).limit(1),
    db.select({ id: salaryStructures.id, name: salaryStructures.name }).from(salaryStructures).where(eq(salaryStructures.isActive, true)).orderBy(salaryStructures.name),
    db.select().from(employeeSalaries).where(eq(employeeSalaries.employeeId, employeeId)).limit(1),
    listEmployeeSalaries(),
  ]);
  const employee = employeeRows[0];
  if (!employee) notFound();
  const salary = salaryRows[0];
  const existing = employeesWithSalary.find((row) => row.employeeId === employeeId);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={`Payroll · ${employee.code}`} title={`${employee.firstName} ${employee.lastName}`} description={`${employee.jobTitle} · Salary assignment and effective date.`} actions={<Link href="/payroll/salaries" className={buttonClass("ghost", "md")}>Back to salary records</Link>} />
      {one(search.updated) ? <Alert tone="success" title="Salary updated">The new salary details are now active.</Alert> : null}
      {one(search.error) ? <Alert tone="danger" title="Salary could not be saved">Check the salary amount, structure and effective date.</Alert> : null}
      {!structureRows.length ? <Alert tone="warning" title="Create a salary structure first">An active structure is required before assigning salary.</Alert> : null}
      <Card><CardBody>
        <form action={updateSalaryAction.bind(null, employeeId)} className="max-w-2xl space-y-5">
          <Field label="Monthly base salary (INR)" htmlFor="baseSalary" required><Input id="baseSalary" name="baseSalary" type="number" min="1" step="1" defaultValue={salary?.baseSalary ?? ""} required /></Field>
          <Field label="Salary structure" htmlFor="structureId" required><Select id="structureId" name="structureId" defaultValue={String(salary?.structureId ?? "")} required><option value="" disabled>Select structure</option>{structureRows.map((structure) => <option key={structure.id} value={structure.id}>{structure.name}</option>)}</Select></Field>
          <Field label="Effective from" htmlFor="effectiveFrom" required><Input id="effectiveFrom" name="effectiveFrom" type="date" defaultValue={salary?.effectiveFrom ?? ""} required /></Field>
          {existing ? <p className="text-xs text-on-surface-variant">Current assignment: {existing.structureName} · {existing.baseSalary.toLocaleString("en-IN")} INR</p> : null}
          <Button type="submit" disabled={!structureRows.length}><Icon name="save" />Save salary record</Button>
        </form>
      </CardBody></Card>
    </div>
  );
}
