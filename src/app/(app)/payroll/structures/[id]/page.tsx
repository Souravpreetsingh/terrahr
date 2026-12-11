import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { salaryComponents, salaryStructures } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { updateStructureAction } from "@/lib/actions/payroll";
import { StructureForm, type StructureComponentDefaults } from "@/components/payroll/structure-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Manage salary structure" };
export default async function SalaryStructureDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [structureRows, components] = await Promise.all([
    db.select().from(salaryStructures).where(eq(salaryStructures.id, id)).limit(1),
    db.select().from(salaryComponents).where(eq(salaryComponents.structureId, id)).orderBy(salaryComponents.id),
  ]);
  const structure = structureRows[0];
  if (!structure) notFound();
  const action = updateStructureAction.bind(null, id);
  const defaults = {
    name: structure.name,
    description: structure.description,
    effectiveFrom: structure.effectiveFrom,
    isActive: structure.isActive,
    components: components.map((item): StructureComponentDefaults => ({
      name: item.name, type: item.type, calcType: item.calcType, amount: item.amount, taxable: item.taxable,
    })),
  };
  return <div className="space-y-6"><PageHeader eyebrow="Payroll · Configuration" title={structure.name} description="Update component rules used for future payroll generation." actions={<Link href="/payroll/structures" className={buttonClass("ghost", "md")}>Back to structures</Link>} /><Card className="p-5 sm:p-6"><StructureForm action={action} defaults={defaults} submitLabel="Save structure" cancelHref="/payroll/structures" /></Card></div>;
}
