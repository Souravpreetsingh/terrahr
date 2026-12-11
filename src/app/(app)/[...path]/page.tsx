import { notFound, redirect } from "next/navigation";

const moduleHomeByPath: Record<string, string> = {
  attendance: "/attendance",
  employees: "/employees",
  expenses: "/expenses",
  hiring: "/hiring",
  leave: "/leave",
  me: "/me/dashboard",
  onboarding: "/onboarding",
  payroll: "/payroll",
  support: "/support",
  wfh: "/wfh",
};

export default async function ConsolidatedRoutePage({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const destination =
    path[0] === "me"
      ? path[1] && ["attendance", "expenses", "leave", "payroll", "support", "wfh"].includes(path[1])
        ? `/me/${path[1]}`
        : "/me/dashboard"
      : moduleHomeByPath[path[0]];

  if (!destination) notFound();
  redirect(destination);
}
