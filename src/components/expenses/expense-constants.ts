export type ExpenseCategoryMeta = {
  value: string;
  label: string;
  icon: string;
  description: string;
};

export const EXPENSE_CATEGORIES: ExpenseCategoryMeta[] = [
  {
    value: "Travel",
    label: "Travel",
    icon: "flight",
    description: "Flights, trains, cabs and client travel",
  },
  {
    value: "Accommodation",
    label: "Accommodation",
    icon: "hotel",
    description: "Hotels and stays during work travel",
  },
  {
    value: "Meals",
    label: "Meals",
    icon: "restaurant",
    description: "Team meals, client dinners and coffee",
  },
  {
    value: "Equipment",
    label: "Equipment",
    icon: "devices",
    description: "Laptops, monitors and home-office kit",
  },
  {
    value: "Software",
    label: "Software",
    icon: "apps",
    description: "Subscriptions, seats and tools",
  },
  {
    value: "Training",
    label: "Training",
    icon: "school",
    description: "Courses, books and conferences",
  },
  {
    value: "Marketing",
    label: "Marketing",
    icon: "campaign",
    description: "Events, brand shoots and campaigns",
  },
  {
    value: "Other",
    label: "Other",
    icon: "category",
    description: "Anything that does not fit elsewhere",
  },
];

export const EXPENSE_CATEGORY_VALUES: string[] = EXPENSE_CATEGORIES.map(
  (category) => category.value,
);

const categoryMap = new Map(
  EXPENSE_CATEGORIES.map((category) => [category.value.toLowerCase(), category]),
);

const legacyCategories: Record<string, ExpenseCategoryMeta> = {
  food: {
    value: "Meals",
    label: "Meals",
    icon: "restaurant",
    description: "Team meals, client dinners and coffee",
  },
  transportation: {
    value: "Transportation",
    label: "Transportation",
    icon: "directions_car",
    description: "Local transport and airport transfers",
  },
  "office supplies": {
    value: "Office Supplies",
    label: "Office Supplies",
    icon: "inventory_2",
    description: "Studio stationery and supplies",
  },
};

export function expenseCategoryMeta(value: string): ExpenseCategoryMeta {
  return (
    categoryMap.get(value.toLowerCase()) ??
    legacyCategories[value.toLowerCase()] ?? {
      value,
      label: value,
      icon: "category",
      description: "Other business expense",
    }
  );
}

export const EXPENSE_STATUSES = [
  "draft",
  "pending",
  "approved",
  "rejected",
  "reimbursed",
] as const;

export type ExpenseStatus = (typeof EXPENSE_STATUSES)[number];

export function isExpenseStatus(value: string): value is ExpenseStatus {
  return (EXPENSE_STATUSES as readonly string[]).includes(value);
}
