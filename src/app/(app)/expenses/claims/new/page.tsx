import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { submitExpenseAction } from "@/lib/actions/expenses";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ExpenseForm } from "@/components/expenses/expense-form";

export const metadata: Metadata = { title: "Submit an expense claim" };

export default async function NewExpenseClaimPage() {
  const user = await requireHr();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Expenses · New claim"
        title="Submit an expense claim"
        description={`Raising this claim as ${user.name}. It will join the same review queue as every other claim in the organisation.`}
        actions={
          <Link href="/expenses/claims" className={buttonClass("ghost", "md")}>
            <Icon name="arrow_back" className="!text-[18px]" />
            Back to claims
          </Link>
        }
      />
      <ExpenseForm
        action={submitExpenseAction}
        defaultDate={todayISO()}
        submitLabel="Submit claim"
        cancelHref="/expenses/claims"
        returnTo="hr"
      />
    </div>
  );
}
