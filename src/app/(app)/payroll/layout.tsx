import { PayrollNav } from "@/components/payroll/payroll-nav";

export default function PayrollLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <PayrollNav />
      {children}
    </div>
  );
}
