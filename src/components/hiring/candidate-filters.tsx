import Link from "next/link";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";

export function CandidateFilters({
  jobs,
  q,
  job,
  stage,
}: {
  jobs: { id: number; title: string }[];
  q: string;
  job: string;
  stage: string;
}) {
  return (
    <form
      action="/hiring/candidates"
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
          placeholder="Search by name, email or role…"
          className="pl-10"
          aria-label="Search candidates"
        />
      </div>
      <Select name="job" defaultValue={job} aria-label="Filter by job" className="lg:w-56">
        <option value="">All job openings</option>
        {jobs.map((opening) => (
          <option key={opening.id} value={opening.id}>
            {opening.title}
          </option>
        ))}
      </Select>
      <Select name="stage" defaultValue={stage} aria-label="Filter by stage" className="lg:w-44">
        <option value="">All stages</option>
        <option value="applied">Applied</option>
        <option value="screening">Screening</option>
        <option value="interview">Interview</option>
        <option value="offer">Offer</option>
        <option value="hired">Hired</option>
        <option value="rejected">Rejected</option>
      </Select>
      <div className="flex items-center gap-2">
        <Button type="submit" variant="primary" size="md">
          <Icon name="filter_list" className="!text-[18px]" />
          Apply
        </Button>
        <Link href="/hiring/candidates" className={buttonClass("ghost", "md")}>
          Reset
        </Link>
      </div>
    </form>
  );
}
