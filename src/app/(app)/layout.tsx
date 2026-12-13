import { desc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { activities } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { relativeTime } from "@/lib/utils";
import {
  AppShell,
  type ShellNotification,
} from "@/components/layout/app-shell";

const iconByType: Record<string, string> = {
  joined: "person_add",
  leave: "event_available",
  wfh: "home_work",
  expense: "receipt_long",
  attendance: "schedule",
  hiring: "work",
  payroll: "payments",
  ticket: "support_agent",
  info: "notifications",
};

const hrHrefByType: Record<string, string> = {
  joined: "/employees",
  leave: "/leave/requests?status=pending",
  wfh: "/wfh/requests?status=pending",
  expense: "/expenses/claims?status=pending",
  attendance: "/attendance",
  hiring: "/hiring",
  payroll: "/payroll",
  ticket: "/support/tickets",
  info: "/dashboard",
};

const meHrefByType: Record<string, string> = {
  joined: "/me/dashboard",
  leave: "/me/leave",
  wfh: "/me/wfh",
  expense: "/me/expenses",
  attendance: "/me/attendance",
  payroll: "/me/payroll",
  ticket: "/me/support/tickets",
  info: "/me/dashboard",
};

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  const recent = await db
    .select({
      id: activities.id,
      type: activities.type,
      message: activities.message,
      createdAt: activities.createdAt,
    })
    .from(activities)
    .orderBy(desc(activities.createdAt))
    .limit(4);

  const isHr = user.role === "hr_admin";
  const notifications: ShellNotification[] = recent.map((item) => ({
    id: item.id,
    message: item.message,
    time: relativeTime(item.createdAt),
    icon: iconByType[item.type] ?? "notifications",
    href: (isHr ? hrHrefByType : meHrefByType)[item.type] ?? (isHr ? "/dashboard" : "/me/dashboard"),
  }));

  return (
    <AppShell
      user={{
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        jobTitle: user.jobTitle,
        department: user.department,
        avatarColor: user.avatarColor,
        email: user.email,
      }}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
