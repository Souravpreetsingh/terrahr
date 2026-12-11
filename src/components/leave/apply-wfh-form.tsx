"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { applyWfhAction, type WfhFormState } from "@/lib/actions/wfh";
import { daysBetweenISO, formatDate } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";

export type BookedWfhRange = {
  id: number;
  startDate: string;
  endDate: string;
  status: string;
};

function Submit({ blocked }: { blocked: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || blocked}
      className={buttonClass("primary", "lg", "min-w-44")}
    >
      <Icon
        name={pending ? "progress_activity" : "send"}
        className={pending ? "animate-spin !text-[18px]" : "!text-[18px]"}
      />
      {pending ? "Submitting…" : "Submit request"}
    </button>
  );
}

export function ApplyWfhForm({
  today,
  booked,
}: {
  today: string;
  booked: BookedWfhRange[];
}) {
  const [state, formAction] = useActionState<WfhFormState, FormData>(
    applyWfhAction,
    {},
  );
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const errors = state.fieldErrors ?? {};
  const days = start && end && end >= start ? daysBetweenISO(start, end) : 0;
  const overlap =
    start && end && end >= start
      ? booked.find(
          (range) => range.startDate <= end && range.endDate >= start,
        )
      : undefined;

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Card>
        <form action={formAction} className="space-y-6 p-6 sm:p-7">
          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Start date"
              htmlFor="wfh-start"
              required
              error={errors.startDate}
              hint="Past dates are disabled."
            >
              <Input
                id="wfh-start"
                name="startDate"
                type="date"
                min={today}
                value={start}
                onChange={(event) => {
                  const value = event.target.value;
                  setStart(value);
                  if (value && end && end < value) setEnd(value);
                }}
                required
              />
            </Field>
            <Field
              label="End date"
              htmlFor="wfh-end"
              required
              error={errors.endDate}
            >
              <Input
                id="wfh-end"
                name="endDate"
                type="date"
                min={start || today}
                value={end}
                onChange={(event) => setEnd(event.target.value)}
                required
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-surface-container-low px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-on-surface-variant">
              <Icon name="home_work" className="!text-[17px] text-primary" />
              {start && end && end >= start
                ? `${days} remote day${days === 1 ? "" : "s"} requested`
                : "Choose a date range to see the duration"}
            </span>
            <span className="rounded-full bg-primary-fixed/50 px-2.5 py-1 font-bold text-on-primary-fixed-variant">
              Tracked separately from leave
            </span>
          </div>

          {overlap ? (
            <Alert tone="warning" title="Overlapping WFH request">
              You already have {overlap.status} work-from-home on{" "}
              {formatDate(overlap.startDate)} – {formatDate(overlap.endDate)}.
              Choose dates outside that range.
            </Alert>
          ) : null}

          <Field
            label="Reason for working from home"
            htmlFor="wfh-reason"
            required
            error={errors.reason}
            hint="Share the context your approver needs — home maintenance, focus time, commute disruption…"
          >
            <Textarea
              id="wfh-reason"
              name="reason"
              rows={5}
              placeholder="e.g. Home internet installation is scheduled between 10 AM and 1 PM…"
              required
            />
          </Field>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-outline-variant/20 pt-5">
            <Link href="/me/wfh" className={buttonClass("secondary", "lg")}>
              Cancel
            </Link>
            <Submit blocked={Boolean(overlap)} />
          </div>
        </form>
      </Card>

      <aside className="space-y-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Request summary
            </h2>
            <Icon name="home_work" className="text-primary" />
          </div>
          <dl className="mt-4 space-y-3.5 text-sm">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/15 pb-3">
              <dt className="text-on-surface-variant">Date range</dt>
              <dd className="text-right font-semibold text-on-surface">
                {start && end && end >= start
                  ? `${formatDate(start)} → ${formatDate(end)}`
                  : "Not selected"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/15 pb-3">
              <dt className="text-on-surface-variant">Total days</dt>
              <dd className="font-headline text-2xl font-bold text-primary">
                {days || "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-on-surface-variant">Approval</dt>
              <dd className="text-right font-bold text-on-surface">
                HR review required
              </dd>
            </div>
          </dl>
        </Card>

        {booked.length ? (
          <Card className="p-5">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Already on your calendar
            </h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Pending and approved remote days.
            </p>
            <ul className="mt-3 space-y-2">
              {booked.slice(0, 4).map((range) => (
                <li
                  key={range.id}
                  className="flex items-center justify-between gap-3 rounded-[10px] bg-surface-container-low px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-on-surface">
                    {formatDate(range.startDate)}
                    {range.endDate !== range.startDate
                      ? ` – ${formatDate(range.endDate)}`
                      : ""}
                  </span>
                  <span className="capitalize text-on-surface-variant">
                    {range.status}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        <Alert tone="info" title="Good to know">
          WFH requests are tracked separately from leave. Once approved, the
          dates appear in your remote-work history and HR&apos;s schedule.
        </Alert>
      </aside>
    </div>
  );
}
