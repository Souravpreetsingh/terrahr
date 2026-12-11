"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  employeeSalaries,
  employees,
  payslips,
  payrollRuns,
  salaryComponents,
  salaryStructures,
} from "@/db/schema";
import { assertHr } from "@/lib/auth";
import {
  formatDate,
  formatINR,
  monthName,
  parseNumber,
  todayISO,
} from "@/lib/utils";
import { computePay, normalizeDate } from "@/components/payroll/utils";

export type StructureFormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

type ParsedComponent = {
  name: string;
  type: "earning" | "deduction";
  calcType: "fixed" | "percent";
  amount: number;
  taxable: boolean;
};

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function revalidatePayroll() {
  revalidatePath("/payroll", "layout");
  revalidatePath("/me/payroll", "layout");
  revalidatePath("/dashboard");
}

async function logPayrollActivity(employeeId: number, message: string) {
  await db.insert(activities).values({
    employeeId,
    type: "payroll",
    message,
  });
}

function parseComponents(formData: FormData): {
  components: ParsedComponent[];
  error?: string;
} {
  const names = formData.getAll("componentName").map((value) => String(value).trim());
  const types = formData.getAll("componentType").map((value) => String(value));
  const calcTypes = formData.getAll("componentCalcType").map((value) => String(value));
  const amounts = formData.getAll("componentAmount").map((value) => String(value));
  const taxableIndexes = new Set(
    formData.getAll("componentTaxable").map((value) => Number(value)),
  );

  const components: ParsedComponent[] = [];
  for (let index = 0; index < names.length; index += 1) {
    const name = names[index];
    const rawAmount = amounts[index] ?? "";
    if (!name && !rawAmount) continue;
    if (!name) {
      return { components: [], error: `Component ${index + 1} needs a name.` };
    }
    const amount = Math.round(Number(rawAmount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return { components: [], error: `${name} needs a positive amount.` };
    }
    const calcType = calcTypes[index] === "percent" ? "percent" : "fixed";
    if (calcType === "percent" && amount > 100) {
      return { components: [], error: `${name} cannot exceed 100%.` };
    }
    components.push({
      name,
      type: types[index] === "deduction" ? "deduction" : "earning",
      calcType,
      amount,
      taxable: taxableIndexes.has(index),
    });
  }

  if (!components.length) {
    return { components: [], error: "Add at least one salary component." };
  }
  if (!components.some((component) => component.type === "earning")) {
    return { components: [], error: "Add at least one earning component." };
  }
  return { components };
}

export async function createPayrollRunAction() {
  const user = await assertHr();

  const latestRows = await db
    .select({ month: payrollRuns.month })
    .from(payrollRuns)
    .orderBy(desc(payrollRuns.month))
    .limit(1);

  const latestMonth = latestRows[0]?.month
    ? normalizeDate(latestRows[0].month)
    : `${todayISO().slice(0, 7)}-01`;
  const next = new Date(`${latestMonth}T12:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const targetMonth = next.toISOString().slice(0, 10);

  const duplicate = await db
    .select({ id: payrollRuns.id })
    .from(payrollRuns)
    .where(eq(payrollRuns.month, targetMonth))
    .limit(1);
  if (duplicate.length) {
    redirect("/payroll/processing?error=duplicate-month");
  }

  const name = `${monthName(targetMonth)} Payroll`;
  const inserted = await db
    .insert(payrollRuns)
    .values({
      month: targetMonth,
      name,
      status: "draft",
    })
    .returning({ id: payrollRuns.id });

  await logPayrollActivity(user.employeeId, `${user.name} created ${name}`);
  revalidatePayroll();
  redirect(`/payroll/processing?run=${inserted[0].id}&created=1`);
}

export async function generatePayslipsAction(runId: number) {
  const user = await assertHr();

  const runRows = await db
    .select()
    .from(payrollRuns)
    .where(eq(payrollRuns.id, runId))
    .limit(1);
  const run = runRows[0];
  if (!run) redirect("/payroll/processing?error=not-found");
  if (run.status !== "draft") {
    redirect(`/payroll/processing?run=${runId}&error=locked`);
  }

  const salaryRows = await db
    .select({
      employeeId: employees.id,
      baseSalary: employeeSalaries.baseSalary,
      structureId: employeeSalaries.structureId,
    })
    .from(employeeSalaries)
    .innerJoin(employees, eq(employeeSalaries.employeeId, employees.id))
    .where(
      and(
        inArray(employees.status, ["active", "probation"]),
        eq(employeeSalaries.isActive, true),
      ),
    )
    .orderBy(employees.id);

  if (!salaryRows.length) {
    redirect(`/payroll/processing?run=${runId}&error=no-salaries`);
  }

  const structureIds = [...new Set(salaryRows.map((row) => row.structureId))];
  const componentRows = await db
    .select()
    .from(salaryComponents)
    .where(inArray(salaryComponents.structureId, structureIds));

  const componentsByStructure = new Map<number, typeof componentRows>();
  for (const component of componentRows) {
    const list = componentsByStructure.get(component.structureId) ?? [];
    list.push(component);
    componentsByStructure.set(component.structureId, list);
  }

  const rows = salaryRows.map((salary) => {
    const computed = computePay(
      salary.baseSalary,
      componentsByStructure.get(salary.structureId) ?? [],
    );
    return {
      runId,
      employeeId: salary.employeeId,
      baseSalary: salary.baseSalary,
      gross: computed.gross,
      deductions: computed.deductions,
      net: computed.net,
      breakdown: computed.breakdown,
      status: "generated" as const,
      paidOn: null,
    };
  });

  const totalGross = rows.reduce((total, row) => total + row.gross, 0);
  const totalDeductions = rows.reduce((total, row) => total + row.deductions, 0);
  const totalNet = rows.reduce((total, row) => total + row.net, 0);

  await db.delete(payslips).where(eq(payslips.runId, runId));
  for (let index = 0; index < rows.length; index += 50) {
    await db.insert(payslips).values(rows.slice(index, index + 50));
  }

  await db
    .update(payrollRuns)
    .set({
      employeeCount: rows.length,
      totalGross,
      totalDeductions,
      totalNet,
      status: "draft",
      processedById: user.employeeId,
      runDate: run.runDate ?? todayISO(),
    })
    .where(eq(payrollRuns.id, runId));

  await logPayrollActivity(
    user.employeeId,
    `${user.name} generated ${rows.length} payslips for ${run.name}`,
  );
  revalidatePayroll();
  redirect(`/payroll/processing?run=${runId}&generated=1`);
}

export async function submitPayrollAction(runId: number) {
  const user = await assertHr();

  const runRows = await db
    .select()
    .from(payrollRuns)
    .where(eq(payrollRuns.id, runId))
    .limit(1);
  const run = runRows[0];
  if (!run) redirect("/payroll/processing?error=not-found");
  if (run.status !== "draft") {
    redirect(`/payroll/processing?run=${runId}&error=locked`);
  }

  const slipRows = await db
    .select({ value: count() })
    .from(payslips)
    .where(eq(payslips.runId, runId));
  if (Number(slipRows[0]?.value ?? 0) === 0) {
    redirect(`/payroll/processing?run=${runId}&error=no-payslips`);
  }

  await db
    .update(payrollRuns)
    .set({
      status: "in_review",
      processedById: user.employeeId,
      runDate: run.runDate ?? todayISO(),
    })
    .where(eq(payrollRuns.id, runId));

  await logPayrollActivity(
    user.employeeId,
    `${user.name} submitted ${run.name} for review`,
  );
  revalidatePayroll();
  redirect("/payroll/review?submitted=1");
}

export async function approvePayrollAction(runId: number) {
  const user = await assertHr();

  const runRows = await db
    .select()
    .from(payrollRuns)
    .where(eq(payrollRuns.id, runId))
    .limit(1);
  const run = runRows[0];
  if (!run) redirect("/payroll/review?error=not-found");
  if (run.status !== "in_review") {
    redirect("/payroll/review?error=locked");
  }

  await db
    .update(payrollRuns)
    .set({
      status: "approved",
      approvedById: user.employeeId,
      approvedAt: new Date(),
    })
    .where(eq(payrollRuns.id, runId));

  await logPayrollActivity(user.employeeId, `${user.name} approved ${run.name}`);
  revalidatePayroll();
  redirect("/payroll/review?approved=1");
}

export async function returnPayrollAction(runId: number) {
  const user = await assertHr();

  const runRows = await db
    .select()
    .from(payrollRuns)
    .where(eq(payrollRuns.id, runId))
    .limit(1);
  const run = runRows[0];
  if (!run) redirect("/payroll/review?error=not-found");
  if (run.status !== "in_review") {
    redirect("/payroll/review?error=locked");
  }

  await db
    .update(payrollRuns)
    .set({
      status: "draft",
      approvedById: null,
      approvedAt: null,
    })
    .where(eq(payrollRuns.id, runId));

  await logPayrollActivity(
    user.employeeId,
    `${user.name} returned ${run.name} to draft`,
  );
  revalidatePayroll();
  redirect("/payroll/review?returned=1");
}

export async function markPayrollPaidAction(runId: number) {
  const user = await assertHr();

  const runRows = await db
    .select()
    .from(payrollRuns)
    .where(eq(payrollRuns.id, runId))
    .limit(1);
  const run = runRows[0];
  if (!run) redirect("/payroll/history?error=not-found");
  if (run.status !== "approved") {
    redirect("/payroll/history?error=locked");
  }

  const paidOn = todayISO();
  await db
    .update(payrollRuns)
    .set({ status: "paid", runDate: run.runDate ?? paidOn })
    .where(eq(payrollRuns.id, runId));
  await db
    .update(payslips)
    .set({ status: "paid", paidOn })
    .where(eq(payslips.runId, runId));

  await logPayrollActivity(
    user.employeeId,
    `${user.name} marked ${run.name} as paid`,
  );
  revalidatePayroll();
  redirect("/payroll/history?paid=1");
}

export async function updateSalaryAction(employeeId: number, formData: FormData) {
  const user = await assertHr();
  const returnPath = `/payroll/salaries/${employeeId}`;

  const employeeRows = await db
    .select({
      id: employees.id,
      firstName: employees.firstName,
      lastName: employees.lastName,
    })
    .from(employees)
    .where(eq(employees.id, employeeId))
    .limit(1);
  const employee = employeeRows[0];
  if (!employee) redirect("/payroll/salaries?error=not-found");

  const baseSalary = Math.round(parseNumber(formData.get("baseSalary"), 0));
  const structureId = Math.round(parseNumber(formData.get("structureId"), 0));
  const effectiveFrom = text(formData, "effectiveFrom");

  if (!Number.isFinite(baseSalary) || baseSalary <= 0) {
    redirect(`${returnPath}?error=base`);
  }
  if (!structureId) redirect(`${returnPath}?error=structure`);
  if (!effectiveFrom) redirect(`${returnPath}?error=effective`);

  const structureRows = await db
    .select({ id: salaryStructures.id, name: salaryStructures.name })
    .from(salaryStructures)
    .where(eq(salaryStructures.id, structureId))
    .limit(1);
  if (!structureRows[0]) redirect(`${returnPath}?error=structure`);

  const existingRows = await db
    .select({ id: employeeSalaries.id })
    .from(employeeSalaries)
    .where(eq(employeeSalaries.employeeId, employeeId))
    .limit(1);

  if (existingRows[0]) {
    await db
      .update(employeeSalaries)
      .set({
        structureId,
        baseSalary,
        effectiveFrom,
        isActive: true,
      })
      .where(eq(employeeSalaries.employeeId, employeeId));
  } else {
    await db.insert(employeeSalaries).values({
      employeeId,
      structureId,
      baseSalary,
      effectiveFrom,
      isActive: true,
    });
  }

  await logPayrollActivity(
    user.employeeId,
    `${user.name} updated ${employee.firstName} ${employee.lastName}'s salary to ${formatINR(
      baseSalary,
    )} effective ${formatDate(effectiveFrom)}`,
  );
  revalidatePayroll();
  redirect(`${returnPath}?updated=1`);
}

export async function createStructureAction(
  _state: StructureFormState,
  formData: FormData,
): Promise<StructureFormState> {
  const user = await assertHr();

  const name = text(formData, "name");
  const description = text(formData, "description");
  const effectiveFrom = text(formData, "effectiveFrom");
  const isActive = formData.get("isActive") === "on";

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Structure name is required.";
  if (!effectiveFrom) fieldErrors.effectiveFrom = "Effective date is required.";

  const parsed = parseComponents(formData);
  if (parsed.error) fieldErrors.components = parsed.error;

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  const inserted = await db
    .insert(salaryStructures)
    .values({
      name,
      description: description || null,
      effectiveFrom,
      isActive,
    })
    .returning({ id: salaryStructures.id });

  await db.insert(salaryComponents).values(
    parsed.components.map((component) => ({
      structureId: inserted[0].id,
      name: component.name,
      type: component.type,
      calcType: component.calcType,
      amount: component.amount,
      taxable: component.taxable,
    })),
  );

  await logPayrollActivity(
    user.employeeId,
    `${user.name} created salary structure ${name}`,
  );
  revalidatePayroll();
  redirect(`/payroll/structures/${inserted[0].id}?created=1`);
}

export async function updateStructureAction(
  structureId: number,
  _state: StructureFormState,
  formData: FormData,
): Promise<StructureFormState> {
  const user = await assertHr();

  const existingRows = await db
    .select({ id: salaryStructures.id, name: salaryStructures.name })
    .from(salaryStructures)
    .where(eq(salaryStructures.id, structureId))
    .limit(1);
  const existing = existingRows[0];
  if (!existing) redirect("/payroll/structures?error=not-found");

  const name = text(formData, "name");
  const description = text(formData, "description");
  const effectiveFrom = text(formData, "effectiveFrom");
  const isActive = formData.get("isActive") === "on";

  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Structure name is required.";
  if (!effectiveFrom) fieldErrors.effectiveFrom = "Effective date is required.";

  const parsed = parseComponents(formData);
  if (parsed.error) fieldErrors.components = parsed.error;

  if (Object.keys(fieldErrors).length) {
    return { error: "Please check the highlighted fields.", fieldErrors };
  }

  await db
    .update(salaryStructures)
    .set({
      name,
      description: description || null,
      effectiveFrom,
      isActive,
    })
    .where(eq(salaryStructures.id, structureId));

  await db
    .delete(salaryComponents)
    .where(eq(salaryComponents.structureId, structureId));
  await db.insert(salaryComponents).values(
    parsed.components.map((component) => ({
      structureId,
      name: component.name,
      type: component.type,
      calcType: component.calcType,
      amount: component.amount,
      taxable: component.taxable,
    })),
  );

  await logPayrollActivity(
    user.employeeId,
    `${user.name} updated salary structure ${name}`,
  );
  revalidatePayroll();
  redirect(`/payroll/structures/${structureId}?updated=1`);
}
