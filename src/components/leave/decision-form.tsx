import { Alert } from "@/components/ui/alert";
import { Field, Textarea } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { buttonClass } from "@/components/ui/button";

export function DecisionForm({
  action,
  redirectTo,
  error,
  title = "Administrator decision",
  description = "Approve the request or decline it with context for the employee.",
}: {
  action: (formData: FormData) => Promise<void>;
  redirectTo: string;
  error?: string;
  title?: string;
  description?: string;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-headline text-lg font-bold text-on-surface">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">{description}</p>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <form action={action} className="space-y-4">
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <Field
          label="Decision note"
          htmlFor="decision-note"
          hint="Optional when approving. A short reason helps when declining."
        >
          <Textarea
            id="decision-note"
            name="note"
            rows={4}
            placeholder="Add a note for the employee…"
          />
        </Field>

        <div className="rounded-[12px] border border-tertiary/20 bg-tertiary-fixed/30 px-4 py-3 text-xs leading-relaxed text-on-tertiary-fixed-variant">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <Icon name="info" className="!text-[16px]" />
            Before you decide
          </span>
          <p className="mt-1 opacity-90">
            Check team coverage and the request dates. Approving moves the
            reserved days into used leave; declining releases them back to the
            employee.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            name="decision"
            value="approved"
            className={buttonClass("primary", "md")}
          >
            <Icon name="check_circle" className="!text-[18px]" />
            Approve request
          </button>
          <button
            type="submit"
            name="decision"
            value="rejected"
            className={buttonClass("danger", "md")}
          >
            <Icon name="cancel" className="!text-[18px]" />
            Reject request
          </button>
        </div>
      </form>
    </div>
  );
}
