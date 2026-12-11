import Link from "next/link";
import { ExpenseForm } from "@/components/expenses/expense-form";
import { submitExpenseAction } from "@/lib/actions/expenses";
import { requireEmployee } from "@/lib/auth";
import { todayISO } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClass } from "@/components/ui/button";

export default async function NewMyExpensePage() {
  await requireEmployee();
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My expenses · New claim"
        title="Submit an expense"
        description="Add the expense details and receipt link for HR review."
        actions={<Link href="/me/expenses" className={buttonClass("ghost", "md")}>Back to expenses</Link>}
      />
      <ExpenseForm
        action={submitExpenseAction}
        defaultDate={todayISO()}
        cancelHref="/me/expenses"
        returnTo="me"
      />
    </div>
  );
}
