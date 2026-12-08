import {
  ArrowRight,
  CalendarCheck2,
  Clock3,
  ListTodo,
  Palmtree,
} from "lucide-react";
import type { Employee } from "@/lib/tenant-store";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";
import { EmployeeStatCard } from "@/components/employee/EmployeeStatCard";
import type { EmployeePageKey } from "@/components/employee/EmployeeSidebar";

type EmployeeDashboardProps = {
  employee: Employee | null;
  onNavigate: (page: EmployeePageKey) => void;
};

export function EmployeeDashboard({
  employee,
  onNavigate,
}: EmployeeDashboardProps) {
  const firstName = employee?.firstName || "there";
  const payDate = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));

  return (
    <>
      <section className="emp-welcome">
        <div>
          <h1>Good to see you, {firstName}!</h1>
          <p>Here’s a quick look at your employee workspace.</p>
        </div>
        <span>{employee?.department || "Your workspace"}</span>
      </section>

      <EmployeeDemoNotice />

      <div className="emp-stats">
        <EmployeeStatCard
          label="Attendance"
          value="96%"
          helper="On-time this month · sample"
          icon={CalendarCheck2}
        />
        <EmployeeStatCard
          label="Tasks"
          value="1 / 5"
          helper="Tasks completed · sample"
          icon={ListTodo}
        />
        <EmployeeStatCard
          label="Leave balance"
          value="12 days"
          helper="Annual leave remaining · sample"
          icon={Palmtree}
        />
        <EmployeeStatCard
          label="Next payday"
          value={payDate}
          helper="Monthly payroll · sample"
          icon={Clock3}
        />
      </div>

      <div className="emp-grid">
        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Today’s priorities</h2>
              <p>A quick view of your schedule and work.</p>
            </div>
          </div>
          <div className="emp-priority-list">
            <div className="emp-priority-item">
              <span className="emp-priority-dot purple" />
              <div><strong>Product sprint planning</strong><small>Team meeting · 10:00 AM</small></div>
              <span className="emp-status info">Today</span>
            </div>
            <div className="emp-priority-item">
              <span className="emp-priority-dot orange" />
              <div><strong>Review onboarding flow</strong><small>Due today · High priority</small></div>
              <span className="emp-status warning">Task</span>
            </div>
            <div className="emp-priority-item">
              <span className="emp-priority-dot green" />
              <div><strong>Submit weekly update</strong><small>Due tomorrow</small></div>
              <span className="emp-status success">Task</span>
            </div>
          </div>
          <button
            type="button"
            className="emp-text-link"
            onClick={() => onNavigate("tasks")}
          >
            View all tasks <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>

        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Quick links</h2>
              <p>Go straight to the information you need.</p>
            </div>
          </div>
          <div className="emp-quick-links">
            {(
              [
                ["profile", "View your profile"],
                ["tasks", "Review your tasks"],
                ["projects", "View your projects"],
                ["calendar", "Check your calendar"],
              ] as const
            ).map(([page, label]) => (
              <button
                type="button"
                className="emp-quick-link"
                key={page}
                onClick={() => onNavigate(page)}
              >
                <span>{label}</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Team announcement</h2>
              <p>People &amp; Culture · 2 days ago</p>
            </div>
          </div>
          <div className="emp-announcement">
            <strong>Quarterly town hall</strong>
            <p>
              Join the company town hall this Friday at 3:00 PM to hear team
              updates, celebrate wins, and ask leadership questions.
            </p>
            <span className="emp-status info">Company update · Sample</span>
          </div>
        </section>
      </div>
    </>
  );
}
