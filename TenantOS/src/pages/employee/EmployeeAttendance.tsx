import { useState } from "react";
import { CalendarDays, Clock3, LogIn, LogOut, Timer } from "lucide-react";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

const attendanceHistory = [
  { dayOffset: 1, checkIn: "08:57 AM", checkOut: "05:42 PM", hours: "8h 45m", status: "Present" },
  { dayOffset: 2, checkIn: "09:04 AM", checkOut: "05:51 PM", hours: "8h 47m", status: "Present" },
  { dayOffset: 3, checkIn: "08:51 AM", checkOut: "05:36 PM", hours: "8h 45m", status: "Present" },
  { dayOffset: 4, checkIn: "09:12 AM", checkOut: "05:46 PM", hours: "8h 34m", status: "Late" },
  { dayOffset: 5, checkIn: "09:00 AM", checkOut: "05:39 PM", hours: "8h 39m", status: "Present" },
];

function getPreviousWorkday(daysBack: number) {
  const date = new Date();
  let workdays = 0;
  while (workdays < daysBack) {
    date.setDate(date.getDate() - 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) workdays += 1;
  }
  return date;
}

export function EmployeeAttendance() {
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [lastCheckOut, setLastCheckOut] = useState<Date | null>(null);
  const today = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
  const formatTime = (date: Date) =>
    new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date);

  return (
    <>
      <div className="emp-page-heading">
        <div><h1>Attendance</h1><p>Track your workday and review recent hours.</p></div>
        <span className="emp-status info"><CalendarDays size={14} /> {today}</span>
      </div>

      <EmployeeDemoNotice />

      <div className="emp-attendance-layout">
        <section className="emp-card emp-attendance-checkin">
          <div className="emp-section-heading">
            <div><h2>Today’s time</h2><p>Standard shift · 9:00 AM – 5:30 PM</p></div>
            <span className={`emp-status ${checkIn ? "success" : "warning"}`}>
              <span className="emp-live-dot" /> {checkIn ? "On the clock" : "Not checked in"}
            </span>
          </div>
          <div className="emp-clock-time">{checkIn ? formatTime(checkIn) : "— — : — —"}</div>
          <p className="emp-muted-line">
            {checkIn
              ? `You checked in at ${formatTime(checkIn)}. Remember to check out when you finish.`
              : lastCheckOut
                ? `Last check-out recorded at ${formatTime(lastCheckOut)}. Have a great day!`
                : "Check in when you start your workday."}
          </p>
          <button
            className={checkIn ? "emp-secondary-btn" : "emp-primary-btn"}
            type="button"
            onClick={() => {
              if (checkIn) {
                setLastCheckOut(new Date());
                setCheckIn(null);
              } else {
                setCheckIn(new Date());
              }
            }}
          >
            {checkIn ? <LogOut size={17} /> : <LogIn size={17} />}
            {checkIn ? "Check out" : "Check in"}
          </button>
          <div className="emp-checkin-details">
            <span><Clock3 size={16} /> {checkIn ? `Started ${formatTime(checkIn)}` : "No check-in yet"}</span>
            <span><Timer size={16} /> Breaks: 1h total</span>
          </div>
        </section>

        <section className="emp-attendance-metrics">
          <article className="emp-metric-card"><span>Days present</span><strong>18 <small>/ 20</small></strong><div className="emp-progress"><span style={{ width: "90%" }} /></div><small>This month · sample</small></article>
          <article className="emp-metric-card"><span>Hours worked</span><strong>142h 30m</strong><small>Of 160h expected · sample</small></article>
          <article className="emp-metric-card"><span>On-time rate</span><strong>96%</strong><small>Across the last 30 days · sample</small></article>
        </section>
      </div>

      <section className="emp-card emp-table-card">
        <div className="emp-section-heading">
          <div><h2>Recent attendance</h2><p>Your last five workdays · sample records</p></div>
          <button className="emp-outline-btn" type="button">This week <CalendarDays size={15} /></button>
        </div>
        <div className="emp-table-wrap">
          <table className="emp-table">
            <thead><tr><th>Date</th><th>Check in</th><th>Check out</th><th>Total hours</th><th>Status</th></tr></thead>
            <tbody>{attendanceHistory.map((entry) => {
              const date = getPreviousWorkday(entry.dayOffset);
              const label = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(date);
              return <tr key={entry.dayOffset}><td><strong>{label}</strong></td><td>{entry.checkIn}</td><td>{entry.checkOut}</td><td>{entry.hours}</td><td><span className={`emp-status ${entry.status === "Late" ? "warning" : "success"}`}>{entry.status}</span></td></tr>;
            })}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
