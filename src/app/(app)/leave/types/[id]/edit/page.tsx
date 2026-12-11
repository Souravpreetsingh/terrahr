import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { leaveTypes } from "@/db/schema";
import { assertHr } from "@/lib/auth";
import { updateLeaveTypeAction } from "@/lib/actions/leave";
import { LeaveTypeForm } from "@/components/leave/leave-type-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";

export const metadata: Metadata = { title: "Edit leave policy" };

export default async function EditLeaveTypePage({ params }: PageProps<"/leave/types/[id]/edit">) {
  await assertHr();
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const rows = await db.select().from(leaveTypes).where(eq(leaveTypes.id, id)).limit(1);
  const type = rows[0];
  if (!type) notFound();
  const action = updateLeaveTypeAction.bind(null, id);
  return <div className="mx-auto max-w-3xl space-y-6"><PageHeader eyebrow="Leave policies" title={`Edit ${type.name}`} description="Changes apply to employee requests and current-year balances." /><Card><CardBody><LeaveTypeForm action={action} mode="edit" defaults={type} /></CardBody></Card></div>;
}
