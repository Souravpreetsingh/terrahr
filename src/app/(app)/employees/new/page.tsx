import type { Metadata } from "next";
import Link from "next/link";
import { asc, ne } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { createEmployeeAction } from "@/lib/actions/employees";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmployeeForm } from "@/components/employees/employee-form";

export const metadata: Metadata = { title: "Add employee" };

export default async function AddEmployeePage() {
  await requireHr();
  const [deptOptions, managerOptions] = await Promise.all([
    db.select({ id: departments.id, name: departments.name }).from(departments).orderBy(asc(departments.name)),
    db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        jobTitle: employees.jobTitle,
      })
      .from(employees)
      .where(ne(employees.status, "terminated"))
      .orderBy(asc(employees.firstName)),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People directory"
        title="Add a new employee"
        description="Create the profile and login in one step. Everything can be refined later."
        actions={
          <Link href="/employees" className={buttonClass("ghost", "md")}>
            <Icon name="arrow_back" className="!text-[18px]" />
            Back to directory
          </Link>
        }
      />
      <EmployeeForm
        action={createEmployeeAction}
        departments={deptOptions}
        managers={managerOptions}
        submitLabel="Create employee"
        cancelHref="/employees"
      />
    </div>
  );
}
