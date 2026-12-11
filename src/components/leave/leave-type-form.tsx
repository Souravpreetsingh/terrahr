"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import type { LeaveTypeFormState } from "@/lib/actions/leave";
import { Alert } from "@/components/ui/alert";
import { buttonClass } from "@/components/ui/button";
import {
  Field,
  FormGrid,
  Input,
  Label,
  Textarea,
} from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";

export type LeaveTypeDefaults = {
  name?: string;
  code?: string;
  annualQuota?: number;
  paid?: boolean;
  carryForward?: boolean;
  requiresApproval?: boolean;
  color?: string;
  description?: string | null;
};

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={buttonClass("primary", "md", "w-full")}
    >
      <Icon
        name={pending ? "progress_activity" : "save"}
        className={pending ? "animate-spin !text-[18px]" : "!text-[18px]"}
      />
      {pending ? "Saving…" : label}
    </button>
  );
}

function Toggle({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 h-4 w-4 rounded border-outline-variant"
        style={{ accentColor: "#4a7c59" }}
      />
      <span>
        <span className="block font-semibold text-on-surface">{label}</span>
        <span className="block text-[11px] text-on-surface-variant">{hint}</span>
      </span>
    </label>
  );
}

export function LeaveTypeForm({
  action,
  defaults = {},
  mode,
}: {
  action: (
    state: LeaveTypeFormState,
    formData: FormData,
  ) => Promise<LeaveTypeFormState>;
  defaults?: LeaveTypeDefaults;
  mode: "create" | "edit";
}) {
  const [state, formAction] = useActionState<LeaveTypeFormState, FormData>(
    action,
    {},
  );
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

      <Field
        label="Leave type name"
        htmlFor="leave-type-name"
        required
        error={errors.name}
      >
        <Input
          id="leave-type-name"
          name="name"
          defaultValue={defaults.name}
          placeholder="e.g. Wellness Leave"
          required
        />
      </Field>

      <FormGrid>
        <Field
          label="Code"
          htmlFor="leave-type-code"
          hint="A short unique identifier."
          error={errors.code}
          required
        >
          <Input
            id="leave-type-code"
            name="code"
            defaultValue={defaults.code}
            placeholder="WELLNESS"
            className="uppercase"
            required
          />
        </Field>
        <Field
          label="Annual quota"
          htmlFor="leave-type-quota"
          hint="Days per year. Use 0 for no limit."
          error={errors.annualQuota}
        >
          <Input
            id="leave-type-quota"
            name="annualQuota"
            type="number"
            min={0}
            max={365}
            step={1}
            defaultValue={defaults.annualQuota ?? 0}
          />
        </Field>
      </FormGrid>

      <Field
        label="Description"
        htmlFor="leave-type-description"
        hint="Shown to employees on policy cards."
      >
        <Textarea
          id="leave-type-description"
          name="description"
          rows={3}
          defaultValue={defaults.description ?? ""}
          placeholder="How and when this leave should be used…"
        />
      </Field>

      <div>
        <Label htmlFor="leave-type-color">Colour</Label>
        <div className="flex items-center gap-3">
          <input
            id="leave-type-color"
            name="color"
            type="color"
            defaultValue={defaults.color ?? "#4a7c59"}
            className="h-10 w-14 cursor-pointer rounded-[10px] border border-outline-variant/60 bg-surface-container-low p-1"
          />
          <p className="text-xs text-on-surface-variant">
            Used for calendar chips and distribution charts.
          </p>
        </div>
      </div>

      <div className="space-y-3 rounded-[12px] bg-surface-container-low p-4">
        <Toggle
          name="paid"
          label="Paid leave"
          hint="Salary continues during approved leave."
          defaultChecked={defaults.paid ?? true}
        />
        <Toggle
          name="carryForward"
          label="Carry forward"
          hint="Unused days can roll into the next year."
          defaultChecked={defaults.carryForward ?? false}
        />
        <Toggle
          name="requiresApproval"
          label="Requires approval"
          hint="Requests wait for an HR decision before they count as used."
          defaultChecked={defaults.requiresApproval ?? true}
        />
      </div>

      <div className="flex items-center gap-2.5 border-t border-outline-variant/20 pt-4">
        <Submit label={mode === "edit" ? "Save changes" : "Create leave type"} />
        <Link
          href="/leave/types"
          className={buttonClass("secondary", "md", "shrink-0")}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
