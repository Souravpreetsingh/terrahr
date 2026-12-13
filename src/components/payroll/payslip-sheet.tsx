import { formatDate, formatINR, monthName } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Icon } from "@/components/ui/icon";
import {
  amountInWords,
  normalizeDate,
  payPeriodLabel,
  type BreakdownItem,
} from "@/components/payroll/utils";

export type PayslipSheetProps = {
  payslip: {
    baseSalary: number;
    gross: number;
    deductions: number;
    net: number;
    breakdown: BreakdownItem[];
    status: string;
    paidOn: string | null;
  };
  employee: {
    firstName: string;
    lastName: string;
    code: string;
    jobTitle: string;
  };
  department: string | null;
  run: {
    month: string;
    name: string;
  };
};

const printStyles = `
@media print {
  body * { visibility: hidden; }
  .payslip-sheet, .payslip-sheet * { visibility: visible; }
  .payslip-sheet {
    position: absolute;
    inset: 0 auto auto 0;
    width: 100%;
    max-width: none;
    margin: 0;
    border: 0;
    box-shadow: none;
    padding: 0;
  }
  .no-print { display: none !important; }
  @page { size: A4; margin: 14mm; }
}
`;

export function PayslipSheet({ payslip, employee, department, run }: PayslipSheetProps) {
  const earnings = payslip.breakdown.filter((item) => item.type === "earning");
  const deductions = payslip.breakdown.filter((item) => item.type === "deduction");
  const earningRows = earnings.length
    ? earnings
    : [{ name: "Basic salary", type: "earning" as const, amount: payslip.baseSalary }];
  const month = normalizeDate(run.month);

  return (
    <>
      <style>{printStyles}</style>
      <article className="payslip-sheet mx-auto max-w-4xl space-y-8 rounded-lg border border-outline-variant/20 bg-surface-container-lowest p-6 soft-shadow sm:p-10">
        <header className="flex flex-col justify-between gap-6 border-b border-outline-variant/40 pb-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-primary text-on-primary">
              <Icon name="eco" filled className="!text-[26px]" />
            </div>
            <div>
              <h1 className="font-headline text-2xl font-bold tracking-tight text-on-surface">
                FreelancersBix
              </h1>
              <p className="mt-0.5 text-sm text-on-surface-variant">
                Remote-first team · India
              </p>
              <p className="text-sm text-on-surface-variant">
                info@freelancersbix.com · +91 98159 22206
              </p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
                Accounting · Research · Data · Writing · Academic · Admin
              </p>
            </div>
          </div>
          <div className="sm:text-right">
            <span className="inline-block rounded-full bg-surface-container px-3 py-1 text-xs font-semibold tracking-wide text-on-surface-variant">
              PAYSLIP
            </span>
            <p className="mt-2 font-headline text-lg font-bold text-on-surface">
              {monthName(month)}
            </p>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Confidential — employee copy
            </p>
          </div>
        </header>

        <section
          aria-label="Employee details"
          className="rounded-[12px] bg-surface-container-low p-5 sm:p-6"
        >
          <h2 className="mb-4 font-headline text-sm font-bold text-on-surface-variant">
            Employee details
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-on-surface-variant">Employee name</p>
              <p className="mt-0.5 font-semibold text-on-surface">
                {employee.firstName} {employee.lastName}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Employee ID</p>
              <p className="mt-0.5 font-semibold text-on-surface">{employee.code}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Department</p>
              <p className="mt-0.5 font-semibold text-on-surface">
                {department ?? "Unassigned"}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Designation</p>
              <p className="mt-0.5 font-semibold text-on-surface">{employee.jobTitle}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Payroll month</p>
              <p className="mt-0.5 font-semibold text-on-surface">{monthName(month)}</p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Salary period</p>
              <p className="mt-0.5 font-semibold text-on-surface">
                {payPeriodLabel(month)}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Payment date</p>
              <p className="mt-0.5 font-semibold text-on-surface">
                {payslip.paidOn ? formatDate(payslip.paidOn) : "Awaiting payout"}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Monthly base</p>
              <p className="mt-0.5 font-semibold text-on-surface">
                {formatINR(payslip.baseSalary)}
              </p>
            </div>
            <div>
              <p className="text-xs text-on-surface-variant">Run</p>
              <p className="mt-0.5 font-semibold text-on-surface">{run.name}</p>
            </div>
          </div>
        </section>

        <section
          aria-label="Earnings and deductions"
          className="grid grid-cols-1 gap-6 md:grid-cols-2"
        >
          <div className="overflow-hidden rounded-[12px] border border-outline-variant/40">
            <div className="flex items-center justify-between bg-surface-container px-5 py-3">
              <h3 className="font-headline text-base font-bold text-on-surface">Earnings</h3>
              <span className="text-xs font-semibold text-on-surface-variant">
                Amount (INR)
              </span>
            </div>
            <div className="divide-y divide-outline-variant/25 px-5">
              {earningRows.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className="flex items-center justify-between gap-4 py-3.5 text-sm"
                >
                  <span className="text-on-surface-variant">{item.name}</span>
                  <span className="tabular font-semibold text-on-surface">
                    {formatINR(item.amount)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-outline-variant/40 bg-primary-fixed/40 px-5 py-3.5">
              <span className="text-sm font-bold text-on-primary-fixed">
                Gross earnings
              </span>
              <span className="tabular text-base font-bold text-on-primary-fixed">
                {formatINR(payslip.gross)}
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-[12px] border border-outline-variant/40">
            <div className="flex items-center justify-between bg-surface-container px-5 py-3">
              <h3 className="font-headline text-base font-bold text-on-surface">
                Deductions
              </h3>
              <span className="text-xs font-semibold text-on-surface-variant">
                Amount (INR)
              </span>
            </div>
            <div className="divide-y divide-outline-variant/25 px-5">
              {deductions.length === 0 ? (
                <div className="py-6 text-center text-sm text-on-surface-variant">
                  No deductions this cycle.
                </div>
              ) : (
                deductions.map((item, index) => (
                  <div
                    key={`${item.name}-${index}`}
                    className="flex items-center justify-between gap-4 py-3.5 text-sm"
                  >
                    <span className="text-on-surface-variant">{item.name}</span>
                    <span className="tabular font-semibold text-error">
                      −{formatINR(item.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between border-t border-outline-variant/40 bg-surface-container-low px-5 py-3.5">
              <span className="text-sm font-bold text-on-surface">Total deductions</span>
              <span className="tabular text-base font-bold text-on-surface">
                {formatINR(payslip.deductions)}
              </span>
            </div>
          </div>
        </section>

        <section
          aria-label="Net salary"
          className="flex flex-col justify-between gap-4 rounded-[12px] bg-surface-container p-6 md:flex-row md:items-center"
        >
          <div className="space-y-1">
            <p className="text-xs font-semibold text-on-surface-variant">
              Net salary payable
            </p>
            <p className="tabular font-headline text-3xl font-bold text-primary">
              {formatINR(payslip.net)}
            </p>
            <p className="text-xs text-on-surface-variant">
              Amount in words:{" "}
              <span className="font-semibold text-on-surface">
                {amountInWords(payslip.net)}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-center">
            <span className="mr-1 text-xs text-on-surface-variant">Payment status:</span>
            <StatusBadge status={payslip.status} />
          </div>
        </section>

        <footer className="flex flex-col justify-between gap-2 border-t border-outline-variant/30 pt-4 text-xs text-on-surface-variant sm:flex-row sm:items-center">
          <p>This is a computer-generated payslip and does not require a physical signature.</p>
          <p>Generated via FreelancersBix · People &amp; Operations</p>
        </footer>
      </article>
    </>
  );
}
