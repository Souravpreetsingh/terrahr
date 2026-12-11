"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import type { StructureFormState } from "@/lib/actions/payroll";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, FormGrid, Input, Label, Select, Textarea } from "@/components/ui/form";
import { Icon } from "@/components/ui/icon";
import { formatINR } from "@/lib/utils";

export type StructureComponentDefaults = {
  name: string;
  type: "earning" | "deduction";
  calcType: "fixed" | "percent";
  amount: number;
  taxable: boolean;
};

export type StructureDefaults = {
  name?: string;
  description?: string | null;
  effectiveFrom?: string;
  isActive?: boolean;
  components?: StructureComponentDefaults[];
};

type Row = {
  key: number;
  name: string;
  type: "earning" | "deduction";
  calcType: "fixed" | "percent";
  amount: string;
  taxable: boolean;
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending ? (
        <Icon name="progress_activity" className="animate-spin !text-[18px]" />
      ) : (
        <Icon name="check_circle" className="!text-[18px]" />
      )}
      {pending ? "Saving…" : label}
    </Button>
  );
}

export function StructureForm({
  action,
  defaults = {},
  submitLabel,
  cancelHref,
}: {
  action: (state: StructureFormState, formData: FormData) => Promise<StructureFormState>;
  defaults?: StructureDefaults;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction] = useActionState<StructureFormState, FormData>(action, {});

  const initialRows: Row[] = defaults.components?.length
    ? defaults.components.map((component, index) => ({
        key: index,
        name: component.name,
        type: component.type,
        calcType: component.calcType,
        amount: String(component.amount),
        taxable: component.taxable,
      }))
    : [
        {
          key: 0,
          name: "",
          type: "earning",
          calcType: "fixed",
          amount: "",
          taxable: true,
        },
      ];

  const [rows, setRows] = useState<Row[]>(initialRows);
  const nextKey = useRef(initialRows.length);

  const addRow = () => {
    const key = nextKey.current;
    nextKey.current += 1;
    setRows((current) => [
      ...current,
      { key, name: "", type: "earning", calcType: "fixed", amount: "", taxable: true },
    ]);
  };

  const removeRow = (key: number) => {
    setRows((current) => (current.length <= 1 ? current : current.filter((row) => row.key !== key)));
  };

  const updateRow = (key: number, patch: Partial<Row>) => {
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, ...patch } : row)),
    );
  };

  const earnings = rows.filter((row) => row.type === "earning");
  const deductions = rows.filter((row) => row.type === "deduction");
  const fixedTotal = rows
    .filter((row) => row.calcType === "fixed")
    .reduce((total, row) => total + (Number(row.amount) || 0), 0);
  const percentTotal = rows
    .filter((row) => row.calcType === "percent")
    .reduce((total, row) => total + (Number(row.amount) || 0), 0);

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? <Alert tone="danger" title={state.error} /> : null}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
            <div className="mb-5 flex items-center gap-2.5 border-b border-outline-variant/25 pb-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-primary-fixed/50 text-primary">
                <Icon name="tune" className="!text-[20px]" />
              </span>
              <div>
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  Structure details
                </h2>
                <p className="text-xs text-on-surface-variant">
                  A reusable template for salary components and deductions.
                </p>
              </div>
            </div>

            <FormGrid>
              <Field
                label="Structure name"
                htmlFor="name"
                required
                error={state.fieldErrors?.name}
              >
                <Input
                  id="name"
                  name="name"
                  defaultValue={defaults.name}
                  placeholder="Standard — Full Time"
                />
              </Field>
              <Field
                label="Effective from"
                htmlFor="effectiveFrom"
                required
                error={state.fieldErrors?.effectiveFrom}
              >
                <Input
                  id="effectiveFrom"
                  name="effectiveFrom"
                  type="date"
                  defaultValue={defaults.effectiveFrom}
                />
              </Field>
              <Field
                label="Description"
                htmlFor="description"
                className="sm:col-span-2"
                hint="Explain who this structure is for and any statutory notes."
              >
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={defaults.description ?? ""}
                  placeholder="Core structure for most full-time roles."
                  className="min-h-20"
                />
              </Field>
            </FormGrid>

            <label className="mt-4 flex w-fit items-center gap-2.5 rounded-[10px] bg-surface-container-low px-3.5 py-2.5 text-sm font-semibold text-on-surface">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={defaults.isActive ?? true}
                className="h-4 w-4 accent-primary"
              />
              Active and available for assignment
            </label>
          </section>

          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/25 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-tertiary-fixed/60 text-tertiary">
                  <Icon name="account_balance_wallet" className="!text-[20px]" />
                </span>
                <div>
                  <h2 className="font-headline text-lg font-bold text-on-surface">
                    Components
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Earnings build the gross; deductions reduce the net.
                  </p>
                </div>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={addRow}>
                <Icon name="add" className="!text-[18px]" />
                Add component
              </Button>
            </div>

            {state.fieldErrors?.components ? (
              <p className="mb-3 rounded-[10px] border border-error/20 bg-error-container/50 px-3.5 py-2.5 text-xs font-semibold text-on-error-container">
                {state.fieldErrors.components}
              </p>
            ) : null}

            <div className="space-y-3">
              {rows.map((row, index) => (
                <div
                  key={row.key}
                  className="rounded-[12px] border border-outline-variant/30 bg-surface-container-low/60 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Component {index + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeRow(row.key)}
                      disabled={rows.length <= 1}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-on-surface-variant transition-colors hover:bg-error-container/50 hover:text-error disabled:pointer-events-none disabled:opacity-40"
                    >
                      <Icon name="delete" className="!text-[16px]" />
                      Remove
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                    <div className="lg:col-span-4">
                      <Label htmlFor={`componentName-${row.key}`} className="mb-1 text-[11px]">
                        Name
                      </Label>
                      <Input
                        id={`componentName-${row.key}`}
                        name="componentName"
                        value={row.name}
                        onChange={(event) => updateRow(row.key, { name: event.target.value })}
                        placeholder="Basic salary"
                        className="bg-surface-container-lowest"
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Label htmlFor={`componentType-${row.key}`} className="mb-1 text-[11px]">
                        Type
                      </Label>
                      <Select
                        id={`componentType-${row.key}`}
                        name="componentType"
                        value={row.type}
                        onChange={(event) =>
                          updateRow(row.key, {
                            type: event.target.value === "deduction" ? "deduction" : "earning",
                          })
                        }
                        className="bg-surface-container-lowest"
                      >
                        <option value="earning">Earning</option>
                        <option value="deduction">Deduction</option>
                      </Select>
                    </div>
                    <div className="lg:col-span-2">
                      <Label htmlFor={`componentCalcType-${row.key}`} className="mb-1 text-[11px]">
                        Calculation
                      </Label>
                      <Select
                        id={`componentCalcType-${row.key}`}
                        name="componentCalcType"
                        value={row.calcType}
                        onChange={(event) =>
                          updateRow(row.key, {
                            calcType: event.target.value === "percent" ? "percent" : "fixed",
                          })
                        }
                        className="bg-surface-container-lowest"
                      >
                        <option value="fixed">Fixed ₹</option>
                        <option value="percent">% of base</option>
                      </Select>
                    </div>
                    <div className="lg:col-span-2">
                      <Label htmlFor={`componentAmount-${row.key}`} className="mb-1 text-[11px]">
                        {row.calcType === "percent" ? "Percent" : "Amount (₹)"}
                      </Label>
                      <Input
                        id={`componentAmount-${row.key}`}
                        name="componentAmount"
                        type="number"
                        min={0}
                        step={1}
                        value={row.amount}
                        onChange={(event) => updateRow(row.key, { amount: event.target.value })}
                        placeholder={row.calcType === "percent" ? "50" : "1250"}
                        className="bg-surface-container-lowest"
                      />
                    </div>
                    <div className="flex items-end pb-1 lg:col-span-2">
                      <label className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
                        <input
                          type="checkbox"
                          name="componentTaxable"
                          value={index}
                          checked={row.taxable}
                          onChange={(event) =>
                            updateRow(row.key, { taxable: event.target.checked })
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        Taxable
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-5 xl:col-span-4">
          <section className="rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow">
            <h2 className="font-headline text-lg font-bold text-on-surface">Structure summary</h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Live totals from the rows above.
            </p>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-[10px] bg-surface-container-low px-3.5 py-3">
                <dt className="text-on-surface-variant">Components</dt>
                <dd className="font-bold text-on-surface">{rows.length}</dd>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-surface-container-low px-3.5 py-3">
                <dt className="text-on-surface-variant">Earnings / deductions</dt>
                <dd className="font-bold text-on-surface">
                  {earnings.length} / {deductions.length}
                </dd>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-surface-container-low px-3.5 py-3">
                <dt className="text-on-surface-variant">Fixed components</dt>
                <dd className="font-bold text-on-surface">{formatINR(fixedTotal)}</dd>
              </div>
              <div className="flex items-center justify-between rounded-[10px] bg-surface-container-low px-3.5 py-3">
                <dt className="text-on-surface-variant">Percent components</dt>
                <dd className="font-bold text-on-surface">{percentTotal}% of base</dd>
              </div>
            </dl>

            <div className="mt-5 rounded-[10px] border border-tertiary-container/40 bg-tertiary-fixed/30 p-4 text-xs leading-relaxed text-on-tertiary-fixed-variant">
              <p className="font-bold">How calculation works</p>
              <p className="mt-1">
                Percentage components are applied to the employee&apos;s monthly base
                salary. Fixed components are added as flat rupee amounts. Deductions
                are subtracted from gross to arrive at net pay.
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              <SubmitButton label={submitLabel} />
              <Link href={cancelHref} className={buttonClass("ghost", "lg", "w-full")}>
                Cancel
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </form>
  );
}
