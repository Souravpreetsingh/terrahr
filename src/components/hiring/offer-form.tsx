"use client";

import { useActionState } from "react";
import type { OfferFormState } from "@/lib/actions/hiring";
import {
  Field,
  FormGrid,
  FormSection,
  Input,
  Select,
  Textarea,
} from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { SubmitButton } from "./submit-button";

export function OfferForm({
  action,
  defaults = {},
}: {
  action: (state: OfferFormState, formData: FormData) => Promise<OfferFormState>;
  defaults?: {
    designation?: string;
    employmentType?: string;
    joiningDate?: string;
    salary?: number | null;
    notes?: string | null;
  };
}) {
  const [state, formAction] = useActionState<OfferFormState, FormData>(action, {});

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
          title="Offer details"
          description="Finalise compensation and joining terms before sending the offer."
        >
          <FormGrid>
            <Field
              label="Offered designation"
              htmlFor="designation"
              required
              error={state.fieldErrors?.designation}
            >
              <Input
                id="designation"
                name="designation"
                defaultValue={defaults.designation}
                placeholder="Senior Product Designer"
              />
            </Field>
            <Field label="Employment type" htmlFor="employmentType">
              <Select
                id="employmentType"
                name="employmentType"
                defaultValue={defaults.employmentType ?? "full_time"}
              >
                <option value="full_time">Full time</option>
                <option value="part_time">Part time</option>
                <option value="contract">Contract</option>
                <option value="intern">Intern</option>
              </Select>
            </Field>
            <Field
              label="Annual CTC (INR)"
              htmlFor="salary"
              required
              hint="Use the annual gross salary in rupees."
              error={state.fieldErrors?.salary}
            >
              <Input
                id="salary"
                name="salary"
                type="number"
                min={0}
                step={1000}
                defaultValue={defaults.salary ?? ""}
                placeholder="1800000"
              />
            </Field>
            <Field
              label="Proposed joining date"
              htmlFor="joiningDate"
              required
              error={state.fieldErrors?.joiningDate}
            >
              <Input
                id="joiningDate"
                name="joiningDate"
                type="date"
                defaultValue={defaults.joiningDate}
              />
            </Field>
            <Field
              label="Offer notes"
              htmlFor="notes"
              className="sm:col-span-2"
              hint="Anything that should travel with the offer — flexibility, joining bonus, probation terms."
            >
              <Textarea
                id="notes"
                name="notes"
                defaultValue={defaults.notes ?? ""}
                placeholder="Includes annual wellness stipend and hybrid work flexibility…"
              />
            </Field>
          </FormGrid>
        </FormSection>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-on-surface-variant">
          <Icon name="info" className="mr-1 align-middle !text-[16px]" />
          Sending the offer records it on the candidate timeline and moves them to Offer.
        </p>
        <SubmitButton
          label="Save & mark offer sent"
          pendingLabel="Sending…"
          icon="send"
        />
      </div>
    </form>
  );
}
