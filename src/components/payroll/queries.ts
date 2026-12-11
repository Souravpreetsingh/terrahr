import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  departments,
  employeeSalaries,
  employees,
  payrollRuns,
  salaryComponents,
  salaryStructures,
} from "@/db/schema";

const runSelection = {
  id: payrollRuns.id,
  month: payrollRuns.month,
  name: payrollRuns.name,
  status: payrollRuns.status,
  employeeCount: payrollRuns.employeeCount,
  totalGross: payrollRuns.totalGross,
  totalDeductions: payrollRuns.totalDeductions,
  totalNet: payrollRuns.totalNet,
  runDate: payrollRuns.runDate,
  approvedAt: payrollRuns.approvedAt,
  notes: payrollRuns.notes,
  processedById: payrollRuns.processedById,
  approvedById: payrollRuns.approvedById,
  processedByFirst: sql<string | null>`(SELECT first_name FROM employees p WHERE p.id = ${payrollRuns.processedById})`,
  processedByLast: sql<string | null>`(SELECT last_name FROM employees p WHERE p.id = ${payrollRuns.processedById})`,
  approvedByFirst: sql<string | null>`(SELECT first_name FROM employees a WHERE a.id = ${payrollRuns.approvedById})`,
  approvedByLast: sql<string | null>`(SELECT last_name FROM employees a WHERE a.id = ${payrollRuns.approvedById})`,
};

export async function listPayrollRuns() {
  return db
    .select(runSelection)
    .from(payrollRuns)
    .orderBy(desc(payrollRuns.month));
}

export async function getPayrollRun(id: number) {
  const rows = await db
    .select(runSelection)
    .from(payrollRuns)
    .where(eq(payrollRuns.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function listEmployeeSalaries() {
  return db
    .select({
      employeeId: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
      code: employees.code,
      email: employees.email,
      jobTitle: employees.jobTitle,
      status: employees.status,
      avatarColor: employees.avatarColor,
      department: departments.name,
      salaryId: employeeSalaries.id,
      baseSalary: employeeSalaries.baseSalary,
      effectiveFrom: employeeSalaries.effectiveFrom,
      structureId: employeeSalaries.structureId,
      structureName: salaryStructures.name,
    })
    .from(employeeSalaries)
    .innerJoin(employees, eq(employeeSalaries.employeeId, employees.id))
    .innerJoin(salaryStructures, eq(employeeSalaries.structureId, salaryStructures.id))
    .leftJoin(departments, eq(employees.departmentId, departments.id))
    .where(
      and(
        inArray(employees.status, ["active", "probation"]),
        eq(employeeSalaries.isActive, true),
      ),
    )
    .orderBy(employees.firstName, employees.lastName);
}

export async function componentsForStructures(structureIds: number[]) {
  if (!structureIds.length) return [];
  return db
    .select()
    .from(salaryComponents)
    .where(inArray(salaryComponents.structureId, structureIds))
    .orderBy(salaryComponents.id);
}
