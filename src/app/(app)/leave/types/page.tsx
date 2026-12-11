import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { leaveTypes } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { TableEmpty, TableWrap, TBody, TD, TH, THead, TR } from "@/components/ui/table";

export const metadata: Metadata = { title: "Leave policies" };

export default async function LeaveTypesPage() {
  await assertHr();
  const types = await db.select().from(leaveTypes).orderBy(asc(leaveTypes.name));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Time & leave" title="Leave policies" description="Manage leave entitlements and the rules employees see when applying." actions={<><Link href="/leave" className={buttonClass("secondary", "md")}>Leave overview</Link><Link href="/leave/types/new" className={buttonClass("primary", "md")}>Add leave type</Link></>} />
      <Card><TableWrap><THead><TH>Policy</TH><TH>Annual quota</TH><TH>Paid</TH><TH>Carry forward</TH><TH>Approval</TH><TH /></THead>
        <TBody>{types.length ? types.map((item) => <TR key={item.id}>
          <TD><span className="font-semibold">{item.name}</span><span className="block text-xs text-on-surface-variant">{item.code} · {item.description ?? "No description"}</span></TD>
          <TD>{item.annualQuota === 0 ? "Unlimited" : `${item.annualQuota} days`}</TD><TD><Badge tone={item.paid ? "success" : "neutral"}>{item.paid ? "Paid" : "Unpaid"}</Badge></TD><TD>{item.carryForward ? "Yes" : "No"}</TD><TD>{item.requiresApproval ? "Required" : "Not required"}</TD><TD><Link href={`/leave/types/${item.id}/edit`} className="font-semibold text-primary hover:underline">Edit</Link></TD>
        </TR>) : <TableEmpty colSpan={6}>No leave types configured.</TableEmpty>}</TBody>
      </TableWrap></Card>
    </div>
  );
}
