import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardHeader, CardBody } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Onboarding" };

export default async function OnboardingDashboardPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Onboarding checklists"
          subtitle="New hire task progress"
          action={
            <Link href="/onboarding/1" className={buttonClass("primary", "md")}>
              <Icon name="check_circle" className="!text-[18px]" />
              Checklists overview
            </Link>
          }
        />
        <CardBody>
          <p className="text-on-surface-variant">
            No onboarding checklists found. Assign a new hire to get started.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Upcoming starts" subtitle="New hires joining this month" />
        <CardBody>
          <p className="text-on-surface-variant">
            Onboarding schedules and start dates will appear here once hires are confirmed.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Onboarding tasks" subtitle="Common first-week and first-month activities" />
        <CardBody>
          <p className="text-on-surface-variant">
            Complete all required tasks before the new hire&apos;s first day.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}