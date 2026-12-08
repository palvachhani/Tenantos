import { useState, type FormEvent } from "react";
import { CalendarDays, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

type LeaveRequest = {
  id: number;
  type: string;
  dates: string;
  days: number;
  status: "Pending";
  note?: string;
};

export function EmployeeLeave() {
  const [requests, setRequests] = useState<LeaveRequest[]>([
    { id: 1, type: "Annual leave", dates: "Dec 19 – Dec 20", days: 2, status: "Pending" },
  ]);
  const [formOpen, setFormOpen] = useState(false);

  function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const type = String(formData.get("type"));
    const start = String(formData.get("start"));
    const end = String(formData.get("end"));
    const note = String(formData.get("note") || "").trim();
    if (end < start) {
      toast.error("The end date must be on or after the start date.");
      return;
    }

    const [startYear, startMonth, startDay] = start.split("-").map(Number);
    const [endYear, endMonth, endDay] = end.split("-").map(Number);
    if (
      startYear === undefined ||
      startMonth === undefined ||
      startDay === undefined ||
      endYear === undefined ||
      endMonth === undefined ||
      endDay === undefined
    ) {
      toast.error("Enter valid start and end dates.");
      return;
    }
    const startDate = Date.UTC(startYear, startMonth - 1, startDay);
    const endDate = Date.UTC(endYear, endMonth - 1, endDay);
    const days = Math.floor((endDate - startDate) / 86_400_000) + 1;
    const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
    const range = start === end
      ? dateFormat.format(new Date(`${start}T12:00:00`))
      : `${dateFormat.format(new Date(`${start}T12:00:00`))} – ${dateFormat.format(new Date(`${end}T12:00:00`))}`;

    setRequests((current) => [{ id: Date.now(), type, dates: range, days, status: "Pending", note }, ...current]);
    event.currentTarget.reset();
    setFormOpen(false);
    toast.success("Added to the demo request list. This was not sent to your manager.");
  }

  return (
    <>
      <div className="emp-page-heading">
        <div><h1>Leave</h1><p>Review your balance, plan time away, and track requests.</p></div>
        <button type="button" className="emp-primary-btn" onClick={() => setFormOpen((open) => !open)}>
          <Plus size={17} /> {formOpen ? "Close form" : "New request"}
        </button>
      </div>
      <EmployeeDemoNotice />

      <div className="emp-leave-balances">
        <article className="emp-leave-balance annual"><span>Annual leave</span><strong>12 <small>days left</small></strong><div className="emp-progress"><span style={{ width: "60%" }} /></div><small>18 days allowance · sample</small></article>
        <article className="emp-leave-balance sick"><span>Sick leave</span><strong>7 <small>days left</small></strong><div className="emp-progress"><span style={{ width: "70%" }} /></div><small>10 days allowance · sample</small></article>
        <article className="emp-leave-balance personal"><span>Personal days</span><strong>2 <small>days left</small></strong><div className="emp-progress"><span style={{ width: "66%" }} /></div><small>3 days allowance · sample</small></article>
      </div>

      {formOpen && (
        <section className="emp-card">
          <div className="emp-section-heading"><div><h2>Request time off</h2><p>Provide the dates and a short note for your manager.</p></div></div>
          <form className="emp-request-form" onSubmit={submitRequest}>
            <label>Leave type<select name="type" required><option>Annual leave</option><option>Sick leave</option><option>Personal day</option></select></label>
            <label>From<input type="date" name="start" min={new Date().toISOString().slice(0, 10)} required /></label>
            <label>To<input type="date" name="end" min={new Date().toISOString().slice(0, 10)} required /></label>
            <label className="emp-form-wide">Note for approver<textarea name="note" placeholder="Add context for your request (optional)" rows={3} /></label>
            <div className="emp-form-wide emp-form-actions"><small>This demo request stays in this browser session and is not submitted for approval.</small><button type="submit" className="emp-primary-btn">Add request</button></div>
          </form>
        </section>
      )}

      <div className="emp-grid">
        <section className="emp-card">
          <div className="emp-section-heading"><div><h2>Request history</h2><p>Recent and upcoming time off.</p></div></div>
          <div className="emp-leave-request-list">
            {requests.map((request) => (
              <div className="emp-leave-request" key={request.id}>
                <span className="emp-leave-icon"><CalendarDays size={18} /></span>
                <div><strong>{request.type}</strong><small>{request.dates} · {request.days} {request.days === 1 ? "day" : "days"}{request.note ? ` · ${request.note}` : ""}</small></div>
                <span className="emp-status warning">{request.status}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="emp-card">
          <div className="emp-section-heading"><div><h2>Upcoming holidays</h2><p>Company calendar · sample</p></div></div>
          <div className="emp-holiday"><span className="emp-holiday-date">DEC<strong>24</strong></span><div><strong>Winter break</strong><small>Thursday · Company holiday</small></div><Check size={17} /></div>
          <div className="emp-holiday"><span className="emp-holiday-date">JAN<strong>01</strong></span><div><strong>New Year’s Day</strong><small>Friday · Company holiday</small></div><Check size={17} /></div>
          <div className="emp-holiday"><span className="emp-holiday-date">JAN<strong>18</strong></span><div><strong>Community day</strong><small>Monday · Company holiday</small></div><Check size={17} /></div>
        </section>
      </div>
    </>
  );
}
