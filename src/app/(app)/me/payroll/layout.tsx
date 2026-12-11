import { PayrollNav } from "@/components/payroll/payroll-nav";

export default function MyPayrollLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PayrollNav scope="me" />
      {children}
    </div>
  );
}
