import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { updateEmployeeAction } from "@/lib/actions/employees";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmployeeForm } from "@/components/employees/employee-form";

export const metadata: Metadata = { title: "Edit employee" };

export default async function EditEmployeePage(
  props: PageProps<"/employees/[id]/edit">,
) {
  await requireHr();
  const params = await props.params;
  const id = Number(params.id);
  if (!Number.isFinite(id)) notFound();

  const rows = await db
    .select()
    .from(employees)
    .where(eq(employees.id, id))
    .limit(1);
  const person = rows[0];
  if (!person) notFound();

  const [deptOptions, managerOptions] = await Promise.all([
    db
      .select({ id: departments.id, name: departments.name })
      .from(departments)
      .orderBy(asc(departments.name)),
    db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        jobTitle: employees.jobTitle,
      })
      .from(employees)
      .where(ne(employees.id, id))
      .orderBy(asc(employees.firstName)),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People directory"
        title={`Edit ${person.firstName} ${person.lastName}`}
        description="Update the profile, employment details and access level. Changes are reflected everywhere immediately."
        actions={
          <>
            <Link
              href={`/employees/${person.id}`}
              className={buttonClass("ghost", "md")}
            >
              <Icon name="arrow_back" className="!text-[18px]" />
              Back to profile
            </Link>
            <Link
              href="/employees"
              className={buttonClass("secondary", "md")}
            >
              <Icon name="group" className="!text-[18px]" />
              Directory
            </Link>
          </>
        }
      />
      <EmployeeForm
        action={updateEmployeeAction.bind(null, person.id)}
        departments={deptOptions}
        managers={managerOptions}
        defaults={{
          firstName: person.firstName,
          lastName: person.lastName,
          email: person.email,
          phone: person.phone,
          jobTitle: person.jobTitle,
          departmentId: person.departmentId,
          managerId: person.managerId,
          employmentType: person.employmentType,
          status: person.status,
          joinedOn: person.joinedOn,
          dateOfBirth: person.dateOfBirth,
          location: person.location,
          workMode: person.workMode,
          bio: person.bio,
          avatarColor: person.avatarColor,
          role: person.role,
        }}
        submitLabel="Save changes"
        cancelHref={`/employees/${person.id}`}
        passwordHint="Leave blank to keep the current password."
      />
    </div>
  );
}
