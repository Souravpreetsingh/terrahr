"use client";

import { useActionState } from "react";
import type { InterviewFormState } from "@/lib/actions/hiring";
import { Field, FormGrid, FormSection, Select, Textarea } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "./submit-button";

export function InterviewFeedbackForm({
  action,
  defaults = {},
}: {
  action: (state: InterviewFormState, formData: FormData) => Promise<InterviewFormState>;
  defaults?: {
    status?: string;
    rating?: number | null;
    feedback?: string | null;
  };
}) {
  const [state, formAction] = useActionState<InterviewFormState, FormData>(action, {});

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <div className="flex items-start gap-2.5 rounded-[12px] border border-error/20 bg-error-container/50 px-4 py-3 text-sm text-on-error-container">
          <Icon name="error" className="mt-0.5 !text-[18px]" />
          {state.error}
        </div>
      ) : null}

      <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
        <FormSection
          title="Evaluation form"
          description="Capture the panel's recommendation, score and notes for the hiring team."
        >
          <FormGrid>
            <Field
              label="Interview status"
              htmlFor="status"
              error={state.fieldErrors?.status}
            >
              <Select
                id="status"
                name="status"
                defaultValue={defaults.status ?? "completed"}
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </Field>
            <Field
              label="Overall rating"
              htmlFor="rating"
              hint="1 = not recommended, 5 = strongly recommended."
              error={state.fieldErrors?.rating}
            >
              <Select
                id="rating"
                name="rating"
                defaultValue={defaults.rating ? String(defaults.rating) : ""}
              >
                <option value="">No rating</option>
                <option value="1">1 — Not recommended</option>
                <option value="2">2 — Below bar</option>
                <option value="3">3 — Mixed</option>
                <option value="4">4 — Recommended</option>
                <option value="5">5 — Strongly recommended</option>
              </Select>
            </Field>
            <Field
              label="Feedback notes"
              htmlFor="feedback"
              className="sm:col-span-2"
              hint="Share strengths, concerns and anything the next round should probe."
              error={state.fieldErrors?.feedback}
            >
              <Textarea
                id="feedback"
                name="feedback"
                defaultValue={defaults.feedback ?? ""}
                placeholder="Strong systems thinking, clear communication, thoughtful trade-offs…"
                className="min-h-40"
              />
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-on-surface-variant">
          <Icon name="info" className="mr-1 align-middle !text-[16px]" />
          Feedback is visible on the candidate profile and offer workspace.
        </p>
        <SubmitButton label="Submit feedback" icon="rate_review" />
      </div>
    </form>
  );
}
