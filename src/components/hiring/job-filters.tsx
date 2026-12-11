import Link from "next/link";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";

export function JobFilters({
  departments,
  q,
  department,
  status,
  type,
}: {
  departments: { id: number; name: string }[];
  q: string;
  department: string;
  status: string;
  type: string;
}) {
  return (
    <form
      action="/hiring/jobs"
      method="get"
      className="flex flex-col gap-3 lg:flex-row lg:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
        />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search by job title, location or department…"
          className="pl-10"
          aria-label="Search job openings"
        />
      </div>
      <Select
        name="department"
        defaultValue={department}
        aria-label="Filter by department"
        className="lg:w-48"
      >
        <option value="">All departments</option>
        {departments.map((dept) => (
          <option key={dept.id} value={dept.id}>
            {dept.name}
          </option>
        ))}
      </Select>
      <Select
        name="status"
        defaultValue={status}
        aria-label="Filter by status"
        className="lg:w-40"
      >
        <option value="">All statuses</option>
        <option value="open">Open</option>
        <option value="on_hold">On hold</option>
        <option value="closed">Closed</option>
        <option value="draft">Draft</option>
      </Select>
      <Select
        name="type"
        defaultValue={type}
        aria-label="Filter by employment type"
        className="lg:w-44"
      >
        <option value="">All employment types</option>
        <option value="full_time">Full time</option>
        <option value="part_time">Part time</option>
        <option value="contract">Contract</option>
        <option value="intern">Intern</option>
      </Select>
      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" size="md">
          <Icon name="filter_list" className="!text-[18px]" />
          Apply
        </Button>
        <Link href="/hiring/jobs" className={buttonClass("ghost", "md")}>
          Reset
        </Link>
      </div>
    </form>
  );
}
