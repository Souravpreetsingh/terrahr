import { Tabs } from "@/components/ui/tabs";

export type RequestCounts = Record<string, number>;

export function RequestStatusTabs({
  basePath,
  active,
  counts,
  params,
  includeCancelled = false,
}: {
  basePath: string;
  active: string;
  counts: RequestCounts;
  params?: Record<string, string | undefined>;
  includeCancelled?: boolean;
}) {
  const statuses = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
    { value: "rejected", label: "Rejected" },
    ...(includeCancelled
      ? [{ value: "cancelled", label: "Cancelled" }]
      : []),
  ];

  const items = statuses.map((status) => {
    const search = new URLSearchParams();
    if (status.value !== "all") search.set("status", status.value);
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value) search.set(key, value);
    }
    const query = search.toString();
    return {
      ...status,
      href: query ? `${basePath}?${query}` : basePath,
      count: counts[status.value] ?? 0,
    };
  });

  return <Tabs items={items} active={active} />;
}
