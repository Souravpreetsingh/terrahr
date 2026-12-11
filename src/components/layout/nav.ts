export type NavGroup = {
  label?: string;
  items: { label: string; href: string; icon: string }[];
};

export const hrNav: NavGroup[] = [
  {
    items: [
      { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
      { label: "Employees", href: "/employees", icon: "group" },
    ],
  },
  {
    label: "Time & leave",
    items: [
      { label: "Attendance", href: "/attendance", icon: "schedule" },
      { label: "Leave", href: "/leave", icon: "event_available" },
      { label: "Work from home", href: "/wfh", icon: "home_work" },
    ],
  },
  {
    label: "Money",
    items: [
      { label: "Payroll", href: "/payroll", icon: "payments" },
      { label: "Expenses", href: "/expenses", icon: "receipt_long" },
    ],
  },
  {
    label: "Growth",
    items: [
      { label: "Hiring", href: "/hiring", icon: "work" },
      { label: "Onboarding", href: "/onboarding", icon: "hiking" },
    ],
  },
  {
    label: "Help",
    items: [{ label: "Support", href: "/support", icon: "support_agent" }],
  },
];

export const employeeNav: NavGroup[] = [
  {
    items: [
      { label: "Dashboard", href: "/me/dashboard", icon: "dashboard" },
      { label: "My attendance", href: "/me/attendance", icon: "schedule" },
    ],
  },
  {
    label: "Time off",
    items: [
      { label: "Leave", href: "/me/leave", icon: "event_available" },
      { label: "Work from home", href: "/me/wfh", icon: "home_work" },
    ],
  },
  {
    label: "Money",
    items: [
      { label: "Payroll", href: "/me/payroll", icon: "payments" },
      { label: "Expenses", href: "/me/expenses", icon: "receipt_long" },
    ],
  },
  {
    label: "Help",
    items: [{ label: "Support", href: "/me/support", icon: "support_agent" }],
  },
];

export const hrTopLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Directory", href: "/employees" },
  { label: "Attendance", href: "/attendance" },
  { label: "Leave", href: "/leave" },
  { label: "Payroll", href: "/payroll" },
];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const hrQuickActions = [
  { label: "Add employee", href: "/employees/new", icon: "person_add" },
  { label: "Review leave", href: "/leave/requests?status=pending", icon: "done_all" },
  { label: "Process payroll", href: "/payroll/processing", icon: "payments" },
  { label: "Add job opening", href: "/hiring/jobs/new", icon: "add_box" },
  { label: "Submit expense", href: "/expenses/claims", icon: "receipt_long" },
];

export const employeeQuickActions = [
  { label: "Clock in / out", href: "/me/attendance", icon: "schedule" },
  { label: "Apply for leave", href: "/me/leave/apply", icon: "event_available" },
  { label: "Submit expense", href: "/me/expenses/new", icon: "receipt_long" },
  { label: "Raise a ticket", href: "/me/support/tickets/new", icon: "support_agent" },
];
