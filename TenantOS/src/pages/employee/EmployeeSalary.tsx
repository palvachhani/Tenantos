import { Download, FileText, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";

export function EmployeeSalary() {
  const { user } = useAuth();
  const employeeName =
    String(
      user?.user_metadata?.full_name ||
        [user?.user_metadata?.first_name, user?.user_metadata?.last_name]
          .filter(Boolean)
          .join(" ") ||
        user?.email ||
        "Employee"
    );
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
      <section className="emp-salary-box emp-payroll-hero">
        <div><span>Estimated monthly take-home</span><h1>$4,850.00</h1><p>Sample payroll data · USD</p></div>
        <div className="emp-pay-date"><span>Next pay date</span><strong>{payDateLabel}</strong><small>Monthly · Last business day</small></div>
      </section>

      <div className="emp-grid emp-salary-grid">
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
              return <tr key={monthYear}><td><strong>{monthYear}</strong></td><td>{dateLabel}</td><td>{amounts[0]}</td><td>{amounts[1]}</td><td><span className="emp-status success">Paid</span></td><td><button className="emp-icon-btn" type="button" aria-label={`Download ${monthYear} payslip`} onClick={() => {
                const win = window.open("", "_blank", "width=760,height=680");
                if (!win) {
                  toast.error("Please allow pop-ups to download the PDF payslip.");
                  return;
                }
                win.document.write(`<!doctype html>
<html>
<head>
  <title>Payslip - ${monthYear}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111827; padding: 40px; max-width: 700px; margin: auto; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e5e7eb; padding-bottom: 20px; margin-bottom: 24px; }
    .brand { font-size: 20px; font-weight: 700; color: #111827; }
    .badge { background: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 28px; font-size: 14px; }
    .meta div { background: #f9fafb; padding: 12px; border-radius: 8px; }
    .meta span { display: block; font-size: 12px; color: #6b7280; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px; }
    th, td { text-align: left; padding: 12px; border-bottom: 1px solid #e5e7eb; }
    th { color: #6b7280; font-size: 12px; text-transform: uppercase; }
    .total { font-weight: 700; font-size: 16px; background: #f9fafb; }
    .footer { font-size: 12px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">TenantOS · Official Payslip</div>
      <div style="color:#6b7280;font-size:13px;margin-top:4px;">Pay Period: ${monthYear}</div>
    </div>
    <span class="badge">PAID</span>
  </div>
  <div class="meta">
    <div><span>Employee Name</span><strong>${employeeName}</strong></div>
    <div><span>Pay Date</span><strong>${dateLabel}</strong></div>
    <div><span>Payment Method</span><strong>Bank Transfer (USD)</strong></div>
    <div><span>Pay Period</span><strong>${monthYear}</strong></div>
  </div>
  <table>
    <thead><tr><th>Description</th><th style="text-align:right;">Amount</th></tr></thead>
    <tbody>
      <tr><td>Gross Pay</td><td style="text-align:right;">${amounts[0]}</td></tr>
      <tr class="total"><td>Net Pay</td><td style="text-align:right;">${amounts[1]}</td></tr>
    </tbody>
  </table>
  <div class="footer">Generated by TenantOS Payroll · Save as PDF from the print dialog.</div>
</body>
</html>`);
                win.document.close();
                win.focus();
                win.print();
              }}><Download size={16} /></button></td></tr>;
            })}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
