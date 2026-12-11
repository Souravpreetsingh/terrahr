import type { Metadata } from "next";
import { assertHr } from "@/lib/auth";
import { createLeaveTypeAction } from "@/lib/actions/leave";
import { LeaveTypeForm } from "@/components/leave/leave-type-form";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody } from "@/components/ui/card";

export const metadata: Metadata = { title: "Create leave policy" };

export default async function NewLeaveTypePage() {
  await assertHr();
  return <div className="mx-auto max-w-3xl space-y-6"><PageHeader eyebrow="Leave policies" title="Create leave type" description="Set the allowance and policy rules for a company leave category." /><Card><CardBody><LeaveTypeForm action={createLeaveTypeAction} mode="create" /></CardBody></Card></div>;
}
