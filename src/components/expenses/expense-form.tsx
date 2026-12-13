"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import type { ExpenseFormState } from "@/lib/actions/expenses";
import {
  EXPENSE_CATEGORIES,
  expenseCategoryMeta,
} from "@/components/expenses/expense-constants";
import {
  Field,
  FormGrid,
  FormSection,
  Input,
  Label,
  Textarea,
} from "@/components/ui/form";
import { buttonClass } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { formatDate, formatINR } from "@/lib/utils";

export type ExpenseFormDefaults = {
  title?: string;
  category?: string;
  amount?: number;
  expenseDate?: string;
  description?: string;
  receiptUrl?: string | null;
};

function SubmitExpense({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
      {pending ? (
        <Icon name="progress_activity" className="animate-spin !text-[18px]" />
      ) : (
        <Icon name="send" className="!text-[18px]" />
      )}
      {pending ? "Submitting…" : label}
    </button>
  );
}

export function ExpenseForm({
  action,
  defaults = {},
  defaultDate,
  submitLabel = "Submit claim",
  cancelHref,
  returnTo,
}: {
  action: (state: ExpenseFormState, formData: FormData) => Promise<ExpenseFormState>;
  defaults?: ExpenseFormDefaults;
  defaultDate: string;
  submitLabel?: string;
  cancelHref: string;
  returnTo: "hr" | "me";
}) {
  const [state, formAction] = useActionState<ExpenseFormState, FormData>(action, {});
  const [category, setCategory] = useState(defaults.category ?? "Travel");
  const [title, setTitle] = useState(defaults.title ?? "");
  const [amount, setAmount] = useState(
    defaults.amount ? String(defaults.amount) : "",
  );
  const [expenseDate, setExpenseDate] = useState(
    defaults.expenseDate ?? defaultDate,
  );

  const categoryMeta = expenseCategoryMeta(category);
  const parsedAmount = Number(amount.replace(/,/g, ""));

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
        <div className="space-y-5 xl:col-span-2">
          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
            <FormSection
              title="Claim details"
              description="Tell us what was spent, where it fits, and when it happened."
            >
              <Field
                label="Claim title"
                htmlFor="title"
                required
                error={state.fieldErrors?.title}
              >
                <Input
                  id="title"
                  name="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Client visit travel — Mumbai"
                  maxLength={140}
                />
              </Field>

              <div>
                <Label>
                  Expense category <span className="text-error">*</span>
                </Label>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {EXPENSE_CATEGORIES.map((option) => {
                    const active = category === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(option.value)}
                        className={
                          active
                            ? "flex items-center gap-2 rounded-[12px] border border-primary/30 bg-primary-fixed/50 px-3.5 py-2.5 text-left text-sm font-bold text-on-primary-fixed-variant transition-all"
                            : "flex items-center gap-2 rounded-[12px] border border-outline-variant/50 bg-surface-container-low px-3.5 py-2.5 text-left text-sm font-medium text-on-surface-variant transition-all hover:border-outline-variant hover:bg-surface-container hover:text-on-surface"
                        }
                      >
                        <Icon name={option.icon} className="!text-[18px]" />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                <input type="hidden" name="category" value={category} />
                {state.fieldErrors?.category ? (
                  <p className="mt-1 text-xs font-semibold text-error">
                    {state.fieldErrors.category}
                  </p>
                ) : null}
              </div>

              <FormGrid>
                <Field
                  label="Expense date"
                  htmlFor="expenseDate"
                  required
                  error={state.fieldErrors?.expenseDate}
                >
                  <Input
                    id="expenseDate"
                    name="expenseDate"
                    type="date"
                    value={expenseDate}
                    max={defaultDate}
                    onChange={(event) => setExpenseDate(event.target.value)}
                  />
                </Field>
                <Field
                  label="Amount in INR"
                  htmlFor="amount"
                  required
                  hint="Whole rupees only. No decimals."
                  error={state.fieldErrors?.amount}
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-on-surface-variant">
                      ₹
                    </span>
                    <Input
                      id="amount"
                      name="amount"
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      value={amount}
                      onChange={(event) => setAmount(event.target.value)}
                      placeholder="4500"
                      className="pl-8 font-semibold"
                    />
                  </div>
                </Field>
              </FormGrid>
            </FormSection>
          </section>

          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
            <FormSection
              title="Context & receipt"
              description="A little detail helps People & Operations review the claim quickly."
            >
              <Field
                label="Description"
                htmlFor="description"
                required
                error={state.fieldErrors?.description}
              >
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={defaults.description ?? ""}
                  placeholder="What was this expense for? Include the client, project or purpose so the approver has the full picture."
                  rows={5}
                  maxLength={2000}
                />
              </Field>
              <Field
                label="Receipt link"
                htmlFor="receiptUrl"
                hint="Optional. Paste a link to the receipt in Drive, Dropbox or your email."
                error={state.fieldErrors?.receiptUrl}
              >
                <Input
                  id="receiptUrl"
                  name="receiptUrl"
                  type="url"
                  defaultValue={defaults.receiptUrl ?? ""}
                  placeholder="https://drive.google.com/…"
                />
              </Field>
            </FormSection>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-low p-6 soft-shadow xl:sticky xl:top-24">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-surface-container-lowest text-primary">
                <Icon name={categoryMeta.icon} className="!text-[19px]" />
              </span>
              <div>
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  Claim summary
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  A quick look before you submit
                </p>
              </div>
            </div>

            <dl className="mt-5 space-y-3 border-t border-outline-variant/25 pt-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-on-surface-variant">Claim</dt>
                <dd className="max-w-[65%] text-right font-semibold text-on-surface">
                  {title.trim() || "Untitled claim"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-on-surface-variant">Category</dt>
                <dd className="font-semibold text-on-surface">{category}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-on-surface-variant">Date</dt>
                <dd className="font-semibold text-on-surface">
                  {expenseDate ? formatDate(expenseDate) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-outline-variant/25 pt-3">
                <dt className="font-semibold text-on-surface">Amount</dt>
                <dd className="font-headline text-2xl font-bold text-primary">
                  {Number.isFinite(parsedAmount) && parsedAmount > 0
                    ? formatINR(parsedAmount)
                    : "₹0"}
                </dd>
              </div>
            </dl>

            <div className="mt-5 rounded-[12px] bg-surface-container-lowest p-4">
              <p className="flex items-center gap-2 text-xs font-bold text-on-surface">
                <Icon name="info" className="!text-[16px] text-primary" />
                What happens next
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                Your claim joins the People &amp; Culture review queue. You can follow
                its status under My expenses, and withdraw it while it is still pending.
              </p>
            </div>
          </section>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={cancelHref} className={buttonClass("ghost", "lg")}>
          Cancel
        </Link>
        <SubmitExpense label={submitLabel} />
      </div>
    </form>
  );
}
