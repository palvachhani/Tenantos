import { Download, FileText, Wallet } from "lucide-react";
import { toast } from "sonner";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

export function EmployeeSalary() {
  const today = new Date();
  const payDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const payDateLabel = new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(payDate);
  const payPeriods = [1, 2, 3].map((monthsAgo) => {
    const period = new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1);
    const payDate = new Date(period.getFullYear(), period.getMonth() + 1, 0);
    const monthYear = new Intl.DateTimeFormat("en", {
      month: "long",
      year: "numeric",
    }).format(period);
    const dateLabel = new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(payDate);
    return { monthYear, dateLabel };
  });

  return (
    <>
      <div className="emp-page-heading">
        <div><h1>Salary &amp; payroll</h1><p>Compensation overview and payslip history.</p></div>
        <span className="emp-status info"><Wallet size={14} /> Sample payroll</span>
      </div>
      <EmployeeDemoNotice />

      <section className="emp-salary-box emp-payroll-hero">
        <div><span>Estimated monthly take-home</span><h1>$4,850.00</h1><p>Sample payroll data · USD</p></div>
        <div className="emp-pay-date"><span>Next pay date</span><strong>{payDateLabel}</strong><small>Monthly · Last business day</small></div>
      </section>

      <div className="emp-grid emp-salary-grid">
        <section className="emp-card">
          <div className="emp-section-heading"><div><h2>Monthly breakdown</h2><p>Illustrative figures · sample</p></div></div>
          <div className="emp-salary-row"><span>Base salary</span><strong>$6,200.00</strong></div>
          <div className="emp-salary-row"><span>Performance bonus</span><strong>$450.00</strong></div>
          <div className="emp-salary-row"><span>Benefits allowance</span><strong>$250.00</strong></div>
          <div className="emp-salary-row deduction"><span>Estimated deductions</span><strong>−$2,050.00</strong></div>
          <div className="emp-salary-row total"><span>Estimated take-home</span><strong>$4,850.00</strong></div>
          <p className="emp-payroll-disclaimer">These example amounts are not your actual compensation or tax calculation.</p>
        </section>

        <section className="emp-card">
          <div className="emp-section-heading"><div><h2>Pay details</h2><p>Sample employee payroll profile</p></div></div>
          <dl className="emp-pay-details">
            <div><dt>Pay frequency</dt><dd>Monthly</dd></div>
            <div><dt>Payment method</dt><dd>Bank transfer</dd></div>
            <div><dt>Currency</dt><dd>USD</dd></div>
            <div><dt>Tax documents</dt><dd>Managed by payroll</dd></div>
          </dl>
          <div className="emp-payroll-help"><FileText size={18} /><span>Questions about compensation? Contact your People team.</span></div>
        </section>
      </div>

      <section className="emp-card emp-table-card">
        <div className="emp-section-heading"><div><h2>Payslip history</h2><p>Recent payroll statements · sample</p></div></div>
        <div className="emp-table-wrap">
          <table className="emp-table">
            <thead><tr><th>Pay period</th><th>Pay date</th><th>Gross pay</th><th>Net pay</th><th>Status</th><th /></tr></thead>
            <tbody>{payPeriods.map(({ monthYear, dateLabel }, index) => {
              const amounts = [
                ["$6,900.00", "$4,850.00"],
                ["$6,650.00", "$4,710.00"],
                ["$6,800.00", "$4,790.00"],
              ][index] ?? ["$0.00", "$0.00"];
              return <tr key={monthYear}><td><strong>{monthYear}</strong></td><td>{dateLabel}</td><td>{amounts[0]}</td><td>{amounts[1]}</td><td><span className="emp-status success">Paid</span></td><td><button className="emp-icon-btn" type="button" aria-label={`Download ${monthYear} payslip`} onClick={() => toast.info("Payslip downloads are not connected in this demo.")}><Download size={16} /></button></td></tr>;
            })}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
