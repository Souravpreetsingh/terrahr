import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/lib/auth";
import { createStructureAction } from "@/lib/actions/payroll";
import { StructureForm } from "@/components/payroll/structure-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "New salary structure" };
export default async function NewSalaryStructurePage() {
  await requireHr();
  return <div className="space-y-6"><PageHeader eyebrow="Payroll · Configuration" title="Create salary structure" description="Define the recurring earning and deduction rules used to calculate payslips." actions={<Link href="/payroll/structures" className={buttonClass("ghost", "md")}>Back to structures</Link>} /><Card className="p-5 sm:p-6"><StructureForm action={createStructureAction} submitLabel="Create structure" cancelHref="/payroll/structures" /></Card></div>;
}
