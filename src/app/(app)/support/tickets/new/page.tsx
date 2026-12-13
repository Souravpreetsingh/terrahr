import type { Metadata } from "next";
import Link from "next/link";
import { TicketForm } from "@/components/support/ticket-form";
import { createTicketAction } from "@/lib/actions/support";
import { requireHr } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "New support ticket" };
export default async function NewSupportTicketPage() {
  await requireHr();
  return <div className="space-y-6"><PageHeader eyebrow="Support · New ticket" title="Raise a support ticket" description="Open a helpdesk request and track it through the People & Operations queue." actions={<Link href="/support/tickets" className={buttonClass("ghost", "md")}>Back to tickets</Link>} /><Card className="p-6 sm:p-7"><TicketForm action={createTicketAction} cancelHref="/support/tickets" returnTo="hr" submitLabel="Create ticket" /></Card></div>;
}
