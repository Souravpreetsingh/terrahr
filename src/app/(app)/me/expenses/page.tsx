import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { expenseClaims } from "@/db/schema";
import { requireEmployee } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";

export default async function MyExpensesPage() {
  const user = await requireEmployee();
  const claims = await db
    .select()
    .from(expenseClaims)
    .where(eq(expenseClaims.employeeId, user.employeeId))
    .orderBy(desc(expenseClaims.createdAt))
    .limit(15);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Self service · Money"
        title="My expenses"
        description="Submit expense claims and track their review status."
        actions={<Link href="/me/expenses/new" className={buttonClass("primary", "md")}>New claim</Link>}
      />
      <Card>
        <CardHeader title="Expense claims" subtitle="Your recent submissions" />
        <CardBody>
          {claims.length ? (
            <ul className="divide-y divide-outline-variant/20">
              {claims.map((claim) => (
                <li key={claim.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold">{claim.title}</p>
                    <p className="text-xs text-on-surface-variant">{claim.category} · {formatDate(claim.expenseDate)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold">{formatINR(claim.amount)}</span>
                    <Badge tone="neutral">{claim.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-on-surface-variant">You have not submitted any expense claims.</p>}
        </CardBody>
      </Card>
    </div>
  );
}
