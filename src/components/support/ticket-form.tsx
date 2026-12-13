"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import type { TicketFormState } from "@/lib/actions/support";
import {
  PRIORITY_META,
  SUPPORT_CATEGORIES,
} from "@/components/support/support-constants";
import { Field, FormSection, Input, Label, Select, Textarea } from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

function SubmitTicket({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
      <Icon
        name={pending ? "progress_activity" : "send"}
        className={pending ? "animate-spin !text-[18px]" : "!text-[18px]"}
      />
      {pending ? "Raising ticket…" : label}
    </button>
  );
}

export function TicketForm({
  action,
  submitLabel = "Raise ticket",
  cancelHref,
  returnTo,
}: {
  action: (state: TicketFormState, formData: FormData) => Promise<TicketFormState>;
  submitLabel?: string;
  cancelHref: string;
  returnTo: "hr" | "me";
}) {
  const [state, formAction] = useActionState<TicketFormState, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="returnTo" value={returnTo} />

      {state.error ? (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-error/20 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[18px]" />
          {state.error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow xl:col-span-2">
          <FormSection
            title="Ticket details"
            description="Give the team enough context to help without a back-and-forth."
          >
            <Field
              label="Subject"
              htmlFor="subject"
              required
              error={state.fieldErrors?.subject}
            >
              <Input
                id="subject"
                name="subject"
                placeholder="e.g., Unable to download the November payslip"
                maxLength={160}
              />
            </Field>

            <Field
              label="Category"
              htmlFor="category"
              required
              error={state.fieldErrors?.category}
            >
              <Select id="category" name="category" defaultValue="">
                <option value="" disabled>
                  Select a category
                </option>
                {SUPPORT_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </Select>
            </Field>

            <div>
              <Label>
                Priority <span className="text-error">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(["low", "medium", "high", "urgent"] as const).map((priority) => {
                  const meta = PRIORITY_META[priority];
                  return (
                    <label key={priority} className="cursor-pointer">
                      <input
                        type="radio"
                        name="priority"
                        value={priority}
                        defaultChecked={priority === "medium"}
                        className="peer sr-only"
                      />
                      <span className="flex items-center justify-center gap-1.5 rounded-[12px] border border-outline-variant/60 bg-surface-container-low px-3 py-2.5 text-sm font-medium text-on-surface-variant transition-all peer-checked:border-primary/40 peer-checked:bg-primary-fixed/50 peer-checked:font-bold peer-checked:text-on-primary-fixed-variant hover:bg-surface-container">
                        <Icon name={meta.icon} className="!text-[16px]" />
                        {meta.label}
                      </span>
                    </label>
                  );
                })}
              </div>
              {state.fieldErrors?.priority ? (
                <p className="mt-1 text-xs font-semibold text-error">
                  {state.fieldErrors.priority}
                </p>
              ) : null}
            </div>

            <Field
              label="Description"
              htmlFor="description"
              required
              hint="Include dates, error messages or links that will help us understand the request."
              error={state.fieldErrors?.description}
            >
              <Textarea
                id="description"
                name="description"
                rows={7}
                maxLength={4000}
                placeholder="Please describe your issue or request in detail…"
              />
            </Field>
          </FormSection>
        </section>

        <aside className="space-y-5">
          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-low p-6 soft-shadow xl:sticky xl:top-24">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-surface-container-lowest text-primary">
                <Icon name="support_agent" className="!text-[19px]" />
              </span>
              <div>
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  What happens next
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  A clear path from question to resolution
                </p>
              </div>
            </div>

            <ol className="mt-5 space-y-4">
              {[
                {
                  icon: "inbox",
                  title: "Triage",
                  copy: "The ticket lands in the People & Operations queue with your chosen priority.",
                },
                {
                  icon: "forum",
                  title: "Conversation",
                  copy: "Replies arrive in this thread, and the status moves from open to in progress.",
                },
                {
                  icon: "task_alt",
                  title: "Resolution",
                  copy: "When it is resolved, the team closes the loop and you can still read the history.",
                },
              ].map((step) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-lowest text-primary">
                    <Icon name={step.icon} className="!text-[17px]" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-on-surface">{step.title}</p>
                    <p className="text-xs leading-relaxed text-on-surface-variant">
                      {step.copy}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-5 rounded-[12px] bg-surface-container-lowest p-4">
              <p className="flex items-center gap-2 text-xs font-bold text-on-surface">
                <Icon name="lightbulb" className="!text-[16px] text-tertiary" />
                A good ticket
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                One request per ticket, a specific subject, and the context someone
                would need if they picked it up cold.
              </p>
            </div>
          </section>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={cancelHref} className={buttonClass("ghost", "lg")}>
          Cancel
        </Link>
        <SubmitTicket label={submitLabel} />
      </div>
    </form>
  );
}
