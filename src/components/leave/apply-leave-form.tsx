"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  applyLeaveAction,
  type LeaveFormState,
} from "@/lib/actions/leave";
import { cn, daysBetweenISO } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Field,
  Input,
  Textarea,
} from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";

export type LeaveTypeOption = {
  id: number;
  name: string;
  code: string;
  color: string;
  paid: boolean;
  annualQuota: number;
  requiresApproval: boolean;
  allocated: number;
  used: number;
  pending: number;
};

function iconForType(code: string) {
  const value = code.toUpperCase();
  if (value.includes("SICK")) return "medical_services";
  if (value.includes("CASUAL")) return "coffee";
  if (value.includes("PARENT")) return "family_restroom";
  if (value.includes("UNPAID")) return "savings";
  if (value.includes("ANNUAL")) return "beach_access";
  return "event_available";
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass("primary", "lg", "min-w-40")}
    >
      <Icon
        name={pending ? "progress_activity" : "send"}
        className={pending ? "animate-spin !text-[18px]" : "!text-[18px]"}
      />
      {pending ? "Submitting…" : "Submit request"}
    </button>
  );
}

export function ApplyLeaveForm({
  types,
  today,
}: {
  types: LeaveTypeOption[];
  today: string;
}) {
  const [state, formAction] = useActionState<LeaveFormState, FormData>(
    applyLeaveAction,
    {},
  );
  const [typeId, setTypeId] = useState(types[0]?.id ?? 0);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  const errors = state.fieldErrors ?? {};
  const selected = types.find((type) => type.id === typeId) ?? types[0];
  const days =
    start && end && end >= start ? daysBetweenISO(start, end) : 0;
  const unlimited = selected ? selected.annualQuota === 0 : false;
  const remaining = selected
    ? unlimited
      ? Infinity
      : Math.max(0, selected.allocated - selected.used - selected.pending)
    : 0;
  const sufficient = days > 0 && (unlimited || days <= remaining);

  if (!types.length) {
    return (
      <Alert tone="warning" title="No leave types configured">
        HR has not configured any leave policies yet. Please check back soon.
      </Alert>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <Card>
        <form action={formAction} className="space-y-6 p-6 sm:p-7">
          {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-base font-bold text-on-surface">
                  Leave type
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Your remaining balance is shown for each policy.
                </p>
              </div>
              {errors.leaveTypeId ? (
                <span className="text-xs font-semibold text-error">
                  {errors.leaveTypeId}
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {types.map((type) => {
                const active = type.id === typeId;
                const left =
                  type.annualQuota === 0
                    ? "No limit"
                    : `${Math.max(
                        0,
                        type.allocated - type.used - type.pending,
                      )} days left`;
                return (
                  <label
                    key={type.id}
                    className={cn(
                      "relative flex cursor-pointer flex-col gap-2 rounded-[12px] border p-3.5 transition-all",
                      active
                        ? "border-primary bg-primary-fixed/25 ring-1 ring-primary/20"
                        : "border-outline-variant/40 bg-surface-container-low hover:border-outline-variant",
                    )}
                  >
                    <input
                      type="radio"
                      name="leaveTypeId"
                      value={type.id}
                      checked={active}
                      onChange={() => setTypeId(type.id)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-[10px]"
                        style={{
                          backgroundColor: `${type.color}22`,
                          color: type.color,
                        }}
                      >
                        <Icon
                          name={iconForType(type.code)}
                          className="!text-[18px]"
                        />
                      </span>
                      {active ? (
                        <Icon
                          name="check_circle"
                          filled
                          className="text-primary"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-on-surface">
                        {type.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-on-surface-variant">
                        {left}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Start date"
                htmlFor="leave-start"
                required
                error={errors.startDate}
                hint="Past dates are disabled."
              >
                <Input
                  id="leave-start"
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
                htmlFor="leave-end"
                required
                error={errors.endDate}
              >
                <Input
                  id="leave-end"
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
                <Icon name="date_range" className="!text-[17px] text-primary" />
                {start && end && end >= start
                  ? `${days} calendar day${days === 1 ? "" : "s"} requested`
                  : "Choose a date range to see the duration"}
              </span>
              {selected ? (
                <span className="font-bold text-primary">
                  {selected.name}
                </span>
              ) : null}
            </div>
          </section>

          <Field
            label="Reason for leave"
            htmlFor="leave-reason"
            required
            error={errors.reason}
            hint="Share enough context for your approver — this is visible to HR."
          >
            <Textarea
              id="leave-reason"
              name="reason"
              rows={5}
              placeholder="e.g. Family wedding in Kochi, travelling from 18–20 December…"
              required
            />
          </Field>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-outline-variant/20 pt-5">
            <Link
              href="/me/leave"
              className={buttonClass("secondary", "lg")}
            >
              Cancel
            </Link>
            <Submit />
          </div>
        </form>
      </Card>

      <aside className="space-y-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-on-surface">
              Request summary
            </h2>
            <Icon name="receipt_long" className="text-primary" />
          </div>
          <dl className="mt-4 space-y-3.5 text-sm">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/15 pb-3">
              <dt className="text-on-surface-variant">Leave type</dt>
              <dd className="text-right font-bold text-on-surface">
                {selected?.name ?? "—"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant/15 pb-3">
              <dt className="text-on-surface-variant">Date range</dt>
              <dd className="text-right font-semibold text-on-surface">
                {start && end && end >= start
                  ? `${start} → ${end}`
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
              <dt className="text-on-surface-variant">Available</dt>
              <dd className="text-right font-bold text-on-surface">
                {selected
                  ? unlimited
                    ? "Unlimited"
                    : `${remaining} day${remaining === 1 ? "" : "s"}`
                  : "—"}
              </dd>
            </div>
          </dl>
        </Card>

        {selected && days > 0 ? (
          sufficient ? (
            <Alert tone="success" title="Policy check passed">
              Your balance covers this request. It will be reserved as pending
              until HR reviews it.
            </Alert>
          ) : (
            <Alert tone="danger" title="Not enough balance">
              This request needs {days} day{days === 1 ? "" : "s"} but only{" "}
              {unlimited ? "unlimited" : remaining} remain. Shorten the dates or
              choose another leave type.
            </Alert>
          )
        ) : (
          <Alert tone="info" title="How this works">
            Submitting reserves the days against your balance. If HR declines
            the request, those days are released automatically.
          </Alert>
        )}

        {selected && !selected.requiresApproval ? (
          <Alert tone="warning" title="Approval policy">
            {selected.name} normally does not require approval, but this
            workspace keeps every request in the review queue for a consistent
            audit trail.
          </Alert>
        ) : null}
      </aside>
    </div>
  );
}
