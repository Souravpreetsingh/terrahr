"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { TicketFormState } from "@/lib/actions/support";
import { Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

function SubmitReply() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
      <Icon
        name={pending ? "progress_activity" : "send"}
        className={pending ? "animate-spin !text-[17px]" : "!text-[17px]"}
      />
      {pending ? "Sending…" : "Send reply"}
    </button>
  );
}

export function ReplyForm({
  action,
  ticketId,
  returnTo,
  placeholder = "Write a reply to the requester…",
}: {
  action: (state: TicketFormState, formData: FormData) => Promise<TicketFormState>;
  ticketId: number;
  returnTo: string;
  placeholder?: string;
}) {
  const [state, formAction] = useActionState<TicketFormState, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="ticketId" value={ticketId} />
      <input type="hidden" name="returnTo" value={returnTo} />

      {state.error ? (
        <div className="flex items-start gap-2 rounded-[10px] border border-error/20 bg-error-container/50 px-3.5 py-2.5 text-xs font-semibold text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[16px]" />
          {state.error}
        </div>
      ) : null}

      <label htmlFor="reply-body" className="sr-only">
        Reply
      </label>
      <Textarea
        id="reply-body"
        name="body"
        rows={4}
        placeholder={placeholder}
        maxLength={4000}
        className="min-h-28"
      />
      {state.fieldErrors?.body ? (
        <p className="text-xs font-semibold text-error">{state.fieldErrors.body}</p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[11px] text-on-surface-variant">
          <Icon name="visibility" className="!text-[15px]" />
          Replies are visible to the requester and the People &amp; Culture team.
        </p>
        <SubmitReply />
      </div>
    </form>
  );
}
