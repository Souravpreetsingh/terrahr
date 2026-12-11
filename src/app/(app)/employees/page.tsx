import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq, ilike, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { departments, employees } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatDate, pct } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Pagination } from "@/components/ui/pagination";
import { DirectoryFilters } from "@/components/employees/directory-filters";
import {
  TableEmpty,
  TableWrap,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Employee directory" };

const PAGE_SIZE = 10;

export default async function EmployeesPage(props: PageProps<"/employees">) {
  await requireHr();
  const search = await props.searchParams;
  const q = typeof search.q === "string" ? search.q.trim() : "";
  const department = typeof search.department === "string" ? search.department : "";
  const status = typeof search.status === "string" ? search.status : "";
  const pageParam = Number(typeof search.page === "string" ? search.page : "1");
  const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;

  const conditions = [ne(employees.status, "terminated")];
  if (q) {
    conditions.push(
      or(
        ilike(employees.firstName, `%${q}%`),
        ilike(employees.lastName, `%${q}%`),
        ilike(employees.email, `%${q}%`),
        ilike(employees.jobTitle, `%${q}%`),
        ilike(employees.code, `%${q}%`),
        ilike(departments.name, `%${q}%`),
      )!,
    );
  }
  if (department) {
    const departmentId = Number(department);
    if (Number.isFinite(departmentId)) {
      conditions.push(eq(employees.departmentId, departmentId));
    }
  }
  if (status) {
    conditions.push(
      eq(employees.status, status as "active" | "probation" | "on_leave" | "terminated"),
    );
  }

  const where = and(...conditions);

  const [rows, totalRows, deptOptions, statusRows, deptCount] = await Promise.all([
    db
      .select({
        id: employees.id,
        code: employees.code,
        firstName: employees.firstName,
        lastName: employees.lastName,
        email: employees.email,
        jobTitle: employees.jobTitle,
        status: employees.status,
        joinedOn: employees.joinedOn,
        location: employees.location,
        workMode: employees.workMode,
        avatarColor: employees.avatarColor,
        department: departments.name,
        managerFirst: sql<string | null>`(SELECT first_name FROM employees m WHERE m.id = ${employees.managerId})`,
        managerLast: sql<string | null>`(SELECT last_name FROM employees m WHERE m.id = ${employees.managerId})`,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .where(where)
      .orderBy(employees.firstName, employees.lastName)
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ value: count() })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .where(where),
    db
      .select({ id: departments.id, name: departments.name })
      .from(departments)
      .orderBy(departments.name),
    db
      .select({ status: employees.status, value: count() })
      .from(employees)
      .where(ne(employees.status, "terminated"))
      .groupBy(employees.status),
    db
      .select({ value: count() })
      .from(departments),
  ]);

  const total = Number(totalRows[0]?.value ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const active = Number(statusRows.find((row) => row.status === "active")?.value ?? 0);
  const probation = Number(statusRows.find((row) => row.status === "probation")?.value ?? 0);
  const onLeave = Number(statusRows.find((row) => row.status === "on_leave")?.value ?? 0);
  const visible = statusRows.reduce((acc, row) => acc + Number(row.value), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People directory"
        title="Employees"
        description="Every person, team and detail in one grounded place. Search, filter and open a profile to see the full story."
        actions={
          <>
            <Link href="/dashboard" className={buttonClass("ghost", "md")}>
              <Icon name="arrow_back" className="!text-[18px]" />
              Dashboard
            </Link>
            <Link href="/employees/new" className={buttonClass("primary", "md")}>
              <Icon name="person_add" className="!text-[18px]" />
              Add employee
            </Link>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total people", value: visible, icon: "groups", tone: "green" },
          { label: "Active", value: active, icon: "verified", tone: "green" },
          { label: "On probation", value: probation, icon: "hourglass_top", tone: "amber" },
          { label: "Departments", value: Number(deptCount[0]?.value ?? 0), icon: "account_tree", tone: "cream" },
        ].map((stat) => (
          <div key={stat.label} className="flex items-center gap-3 rounded-lg border border-outline-variant/15 bg-surface-container-lowest p-4 soft-shadow">
            <span
              className={
                stat.tone === "amber"
                  ? "flex h-10 w-10 items-center justify-center rounded-[12px] bg-tertiary-fixed/60 text-tertiary"
                  : stat.tone === "cream"
                    ? "flex h-10 w-10 items-center justify-center rounded-[12px] bg-surface-container text-secondary"
                    : "flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary-fixed/50 text-primary"
              }
            >
              <Icon name={stat.icon} />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-on-surface-variant">{stat.label}</p>
              <p className="font-headline text-2xl font-bold text-on-surface">{stat.value}</p>
            </div>
          </div>
        ))}
      </section>

      <Card>
        <div className="flex flex-col gap-3 border-b border-outline-variant/20 p-5 lg:flex-row lg:items-center lg:justify-between">
          <DirectoryFilters
            departments={deptOptions}
            q={q}
            department={department}
            status={status}
          />
          <p className="text-xs text-on-surface-variant">
            {total} {total === 1 ? "person" : "people"} · {pct(active, Math.max(visible, 1))}% active
          </p>
        </div>

        <TableWrap>
          <THead>
            <TH>Employee</TH>
            <TH>ID</TH>
            <TH>Department</TH>
            <TH>Role</TH>
            <TH>Status</TH>
            <TH>Joined</TH>
            <TH aria-label="Actions" />
          </THead>
          <TBody>
            {rows.length === 0 ? (
              <TableEmpty colSpan={7}>
                No people match these filters. Try clearing the search.
              </TableEmpty>
            ) : (
              rows.map((person) => (
                <TR key={person.id} className="group">
                  <TD>
                    <Link href={`/employees/${person.id}`} className="flex items-center gap-3">
                      <Avatar
                        firstName={person.firstName}
                        lastName={person.lastName}
                        color={person.avatarColor}
                        size="sm"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-on-surface group-hover:text-primary">
                          {person.firstName} {person.lastName}
                        </span>
                        <span className="block truncate text-[11px] text-on-surface-variant">
                          {person.email}
                        </span>
                      </span>
                    </Link>
                  </TD>
                  <TD className="whitespace-nowrap text-xs font-semibold text-on-surface-variant">
                    {person.code}
                  </TD>
                  <TD className="whitespace-nowrap">
                    <Badge tone="neutral">{person.department ?? "Unassigned"}</Badge>
                  </TD>
                  <TD>
                    <span className="block text-sm text-on-surface">{person.jobTitle}</span>
                    <span className="block text-[11px] capitalize text-on-surface-variant">
                      {person.workMode} · {person.location}
                    </span>
                  </TD>
                  <TD>
                    <StatusBadge status={person.status} />
                  </TD>
                  <TD className="whitespace-nowrap text-xs text-on-surface-variant">
                    {formatDate(person.joinedOn)}
                  </TD>
                  <TD>
                    <Link
                      href={`/employees/${person.id}`}
                      aria-label={`Open ${person.firstName}'s profile`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary"
                    >
                      <Icon name="chevron_right" />
                    </Link>
                  </TD>
                </TR>
              ))
            )}
          </TBody>
        </TableWrap>

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/employees"
          params={{ q, department, status }}
        />
      </Card>
    </div>
  );
}
