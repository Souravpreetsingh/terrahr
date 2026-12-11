"use client";

import { useRef } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export function DirectoryFilters({
  departments,
  q,
  department,
  status,
}: {
  departments: { id: number; name: string }[];
  q?: string;
  department?: string;
  status?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const submit = () => formRef.current?.requestSubmit();

  return (
    <form ref={formRef} action="/employees" className="flex flex-wrap items-center gap-2.5">
      <div className="relative min-w-[220px] flex-1">
        <Icon
          name="search"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
        />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, role, email…"
          className="h-10 w-full rounded-[12px] border border-outline-variant/50 bg-surface-container-lowest pl-10 pr-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <select
        name="department"
        defaultValue={department ?? ""}
        onChange={submit}
        className="h-10 rounded-[12px] border border-outline-variant/50 bg-surface-container-lowest px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <option value="">All departments</option>
        {departments.map((dept) => (
          <option key={dept.id} value={dept.id}>{dept.name}</option>
        ))}
      </select>
      <select
        name="status"
        defaultValue={status ?? ""}
        onChange={submit}
        className="h-10 rounded-[12px] border border-outline-variant/50 bg-surface-container-lowest px-3 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      >
        <option value="">All statuses</option>
        <option value="active">Active</option>
        <option value="probation">Probation</option>
        <option value="on_leave">On leave</option>
      </select>
      <button
        type="submit"
        className="flex h-10 items-center gap-2 rounded-[12px] bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-on-primary-fixed-variant"
      >
        <Icon name="filter_list" className="!text-[18px]" />
        Filter
      </button>
      {q || department || status ? (
        <Link
          href="/employees"
          className={cn(
            "flex h-10 items-center gap-1.5 rounded-[12px] px-3 text-sm font-semibold text-on-surface-variant hover:bg-surface-container",
          )}
        >
          <Icon name="close" className="!text-[16px]" />
          Clear
        </Link>
      ) : null}
    </form>
  );
}
