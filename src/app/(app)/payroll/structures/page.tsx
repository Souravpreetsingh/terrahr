import type { Metadata } from "next";
import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { salaryComponents, salaryStructures } from "@/db/schema";
import { requireHr } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Salary structures" };
export default async function SalaryStructuresPage() {
  await requireHr();
  const rows = await db.select({
    id: salaryStructures.id, name: salaryStructures.name, description: salaryStructures.description,
    effectiveFrom: salaryStructures.effectiveFrom, isActive: salaryStructures.isActive,
    componentCount: count(salaryComponents.id),
  }).from(salaryStructures).leftJoin(salaryComponents, eq(salaryComponents.structureId, salaryStructures.id))
    .groupBy(salaryStructures.id).orderBy(salaryStructures.name);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payroll · Configuration" title="Salary structures" description="Maintain reusable earning and deduction templates for employee salary records." actions={<Link href="/payroll/structures/new" className={buttonClass("primary", "md")}><Icon name="add" />New structure</Link>} />
      <Card>
        {!rows.length ? <EmptyState icon="tune" title="No salary structures" description="Create a structure with at least one earning component before assigning salaries." action={<Link href="/payroll/structures/new" className={buttonClass("primary", "md")}>Create structure</Link>} /> : (
          <TableWrap><THead><TH>Structure</TH><TH>Components</TH><TH>Effective from</TH><TH>Status</TH><TH /></THead><TBody>{rows.map((row) => <TR key={row.id}><TD><span className="font-semibold">{row.name}</span><span className="block max-w-lg text-xs text-on-surface-variant">{row.description ?? "No description"}</span></TD><TD>{row.componentCount}</TD><TD>{formatDate(row.effectiveFrom)}</TD><TD><Badge tone={row.isActive ? "success" : "neutral"}>{row.isActive ? "Active" : "Inactive"}</Badge></TD><TD><Link href={`/payroll/structures/${row.id}`} className="text-xs font-bold text-primary hover:underline">Manage</Link></TD></TR>)}</TBody></TableWrap>
        )}
      </Card>
    </div>
  );
}
