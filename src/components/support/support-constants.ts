export type SupportCategoryMeta = {
  value: string;
  label: string;
  icon: string;
  description: string;
};

export const SUPPORT_CATEGORIES: SupportCategoryMeta[] = [
  {
    value: "IT & Equipment",
    label: "IT & Equipment",
    icon: "devices",
    description: "Laptops, access cards and studio kit",
  },
  {
    value: "Software Access",
    label: "Software Access",
    icon: "key",
    description: "Tool seats, permissions and logins",
  },
  {
    value: "Payroll",
    label: "Payroll",
    icon: "payments",
    description: "Payslips, deductions and reimbursements",
  },
  {
    value: "Facilities",
    label: "Facilities",
    icon: "meeting_room",
    description: "Rooms, doors and workplace comfort",
  },
  {
    value: "Policy",
    label: "Policy",
    icon: "policy",
    description: "Ways of working and company policy",
  },
  {
    value: "Leave & Benefits",
    label: "Leave & Benefits",
    icon: "beach_access",
    description: "Time off, insurance and benefits",
  },
  {
    value: "People Operations",
    label: "People Operations",
    icon: "groups",
    description: "Onboarding, transfers and HR processes",
  },
  {
    value: "Other",
    label: "Other",
    icon: "support_agent",
    description: "Anything else the team can help with",
  },
];

export const SUPPORT_CATEGORY_VALUES: string[] = SUPPORT_CATEGORIES.map(
  (category) => category.value,
);

const categoryMap = new Map(
  SUPPORT_CATEGORIES.map((category) => [category.value.toLowerCase(), category]),
);

export function supportCategoryMeta(value: string): SupportCategoryMeta {
  return (
    categoryMap.get(value.toLowerCase()) ?? {
      value,
      label: value,
      icon: "support_agent",
      description: "HR helpdesk request",
    }
  );
}

export const TICKET_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export function isTicketPriority(value: string): value is TicketPriority {
  return (TICKET_PRIORITIES as readonly string[]).includes(value);
}

export function isTicketStatus(value: string): value is TicketStatus {
  return (TICKET_STATUSES as readonly string[]).includes(value);
}

export const PRIORITY_META: Record<
  string,
  { label: string; tone: "success" | "warning" | "danger" | "neutral" | "info"; icon: string }
> = {
  low: { label: "Low", tone: "neutral", icon: "arrow_downward" },
  medium: { label: "Medium", tone: "info", icon: "remove" },
  high: { label: "High", tone: "warning", icon: "arrow_upward" },
  urgent: { label: "Urgent", tone: "danger", icon: "priority_high" },
};
