import Link from "next/link";
import { TicketForm } from "@/components/support/ticket-form";
import { createTicketAction } from "@/lib/actions/support";
import { requireEmployee } from "@/lib/auth";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";

export default async function NewMySupportTicketPage() {
  await requireEmployee();
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support · New ticket"
        title="How can we help?"
        description="Describe the issue and the right People & Operations teammate will follow up."
        actions={<Link href="/me/support" className={buttonClass("ghost", "md")}>Back to my tickets</Link>}
      />
      <Card className="p-6 sm:p-7">
        <TicketForm
          action={createTicketAction}
          cancelHref="/me/support"
          returnTo="me"
        />
      </Card>
    </div>
  );
}
