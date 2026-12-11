"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { decideExpenseAction } from "@/lib/actions/expenses";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

function SubmitButton({
  label,
  variant,
  icon,
}: {
  label: string;
  variant: "primary" | "danger";
  icon: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass(variant, "sm", "!h-8 !px-2.5")}
    >
      <Icon
        name={pending ? "progress_activity" : icon}
        className={pending ? "animate-spin !text-[15px]" : "!text-[15px]"}
      />
      {pending ? "Saving…" : label}
    </button>
  );
}

export function ClaimQuickActions({
  claimId,
  returnTo,
}: {
  claimId: number;
  returnTo: string;
}) {
  const [rejecting, setRejecting] = useState(false);

  return (
    <div className="min-w-[150px]">
      <div className="flex items-center justify-end gap-1.5">
        <form action={decideExpenseAction}>
          <input type="hidden" name="claimId" value={claimId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <input type="hidden" name="decision" value="approve" />
          <SubmitButton label="Approve" variant="primary" icon="check" />
        </form>
        <button
          type="button"
          onClick={() => setRejecting((value) => !value)}
          className={buttonClass("ghost", "sm", "!h-8 !px-2.5 text-error")}
          aria-expanded={rejecting}
        >
          <Icon name="close" className="!text-[15px]" />
          Reject
        </button>
      </div>

      {rejecting ? (
        <form
          action={decideExpenseAction}
          className="mt-2 rounded-[10px] border border-error/20 bg-error-container/20 p-2.5"
        >
          <input type="hidden" name="claimId" value={claimId} />
          <input type="hidden" name="returnTo" value={returnTo} />
          <input type="hidden" name="decision" value="reject" />
          <label
            htmlFor={`reject-note-${claimId}`}
            className="mb-1 block text-[11px] font-bold text-on-error-container"
          >
            Reason for rejection
          </label>
          <textarea
            id={`reject-note-${claimId}`}
            name="note"
            required
            rows={2}
            placeholder="Tell the employee what needs fixing…"
            className="w-full rounded-lg border border-error/20 bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:border-error focus:outline-none focus:ring-2 focus:ring-error/20"
          />
          <div className="mt-2 flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setRejecting(false)}
              className="rounded-lg px-2 py-1 text-[11px] font-bold text-on-surface-variant hover:bg-surface-container"
            >
              Cancel
            </button>
            <SubmitButton label="Confirm reject" variant="danger" icon="close" />
          </div>
        </form>
      ) : null}
    </div>
  );
}
