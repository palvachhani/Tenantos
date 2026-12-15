import { useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarCheck2,
  Clock3,
  ListTodo,
  Palmtree,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import type { Employee } from "@/lib/tenant-store";
import { EmployeeStatCard } from "@/components/employee/EmployeeStatCard";
import type { EmployeePageKey } from "@/components/employee/EmployeeSidebar";

type EmployeeDashboardProps = {
  employee: Employee | null;
  onNavigate: (page: EmployeePageKey) => void;
};

type LeaveUpdate = {
  id: string;
  leave_type: string;
  status: string;
  start_date: string | null;
};

export function EmployeeDashboard({
  employee,
  onNavigate,
}: EmployeeDashboardProps) {
  const { user } = useAuth();
  const [taskStats, setTaskStats] = useState({ done: 0, total: 0 });
  const [leaveUpdates, setLeaveUpdates] = useState<LeaveUpdate[]>([]);
  const [leaveLoadError, setLeaveLoadError] = useState(false);
  const [priorityTasks, setPriorityTasks] = useState<
    { id: string; title: string; priority: string; due_date?: string | null }[]
  >([]);

  useEffect(() => {
    if (!user?.email) return;
    const loadStats = async () => {
      const { data: leaveData, error: leaveError } = await supabase
        .from("leave_requests")
        .select("id, leave_type, status, start_date")
        .eq("employee_id", user.id)
        .order("created_at", { ascending: false })
        .limit(3);
      if (leaveError) {
        console.error("Failed to load employee leave updates:", leaveError);
        setLeaveLoadError(true);
      } else {
        setLeaveLoadError(false);
        setLeaveUpdates(leaveData ?? []);
      }

      const { data: emp } = await supabase
        .from("employees")
        .select("id")
        .eq("email", user.email)
        .limit(1)
        .maybeSingle();
      if (!emp?.id) return;
      const { data: tasks } = await supabase
        .from("employee_tasks")
        .select("id, title, priority, due_date, status")
        .eq("employee_id", emp.id);
      const total = (tasks ?? []).length;
      const done = (tasks ?? []).filter((t) =>
        ["done", "completed"].includes(String(t.status || "").toLowerCase())
      ).length;
      setTaskStats({ done, total });

      const rank = (p: unknown) => {
        const s = String(p || "Medium").toLowerCase();
        if (s === "high") return 0;
        if (s === "medium") return 1;
        return 2;
      };
      const sorted = [...(tasks ?? [])]
        .filter((t) => !["done", "completed"].includes(String(t.status || "").toLowerCase()))
        .sort((a, b) => rank(a.priority) - rank(b.priority))
        .slice(0, 5)
        .map((t) => ({
          id: String(t.id),
          title: String(t.title || "Untitled task"),
          priority: String(t.priority || "Medium"),
          due_date: t.due_date ?? null,
        }));
      setPriorityTasks(sorted);
    };
    loadStats();
  }, [user?.email, user?.id]);

  const firstName = employee?.firstName || "there";
  const payDate = new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  const today = new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date());
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <>
      <section className="emp-welcome">
        <div className="emp-welcome-copy">
          <span className="emp-welcome-eyebrow">EMPLOYEE OVERVIEW</span>
          <h1>{greeting}, {firstName}!</h1>
          <p>Here’s a quick look at your employee workspace.</p>
        </div>
        <div className="emp-welcome-summary">
          <CalendarCheck2 size={21} aria-hidden="true" />
          <div>
            <small>Today</small>
            <strong>{today}</strong>
          </div>
          <span>{employee?.department || "Your workspace"}</span>
        </div>
      </section>

      <div className="emp-stats">
        <EmployeeStatCard
          label="Tasks"
          value={`${taskStats.done} / ${taskStats.total}`}
          helper="Tasks completed"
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
            {priorityTasks.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No active tasks assigned yet.
              </p>
            ) : (
              priorityTasks.map((t) => {
                const pLower = t.priority.toLowerCase();
                const dotClass =
                  pLower === "high"
                    ? "orange"
                    : pLower === "medium"
                      ? "purple"
                      : "green";
                const badgeClass =
                  pLower === "high"
                    ? "warning"
                    : pLower === "medium"
                      ? "info"
                      : "success";
                return (
                  <div className="emp-priority-item" key={t.id}>
                    <span className={`emp-priority-dot ${dotClass}`} />
                    <div>
                      <strong>{t.title}</strong>
                      <small>
                        {t.due_date
                          ? `Due ${new Date(t.due_date).toLocaleDateString()}`
                          : "No due date"}
                      </small>
                    </div>
                    <span className={`emp-status ${badgeClass}`}>{t.priority}</span>
                  </div>
                );
              })
            )}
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

        <section className="emp-card">
          <div className="emp-section-heading">
            <div>
              <h2>Leave notifications</h2>
              <p>Updates on your leave requests.</p>
            </div>
          </div>
          {leaveLoadError ? (
            <p role="alert" className="py-4 text-sm text-destructive">
              Unable to load your leave updates. Please refresh the page.
            </p>
          ) : leaveUpdates.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">
              No leave updates yet.
            </p>
          ) : (
            <div className="space-y-3">
              {leaveUpdates.map((leave) => (
                <div key={leave.id} className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">
                      {leave.leave_type || "Leave"} request
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {leave.start_date
                        ? new Date(leave.start_date).toLocaleDateString()
                        : "Date not set"}
                    </p>
                  </div>
                  <span className="emp-status info">
                    {leave.status || "Pending"}
                  </span>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            className="emp-text-link"
            onClick={() => onNavigate("notifications")}
          >
            View all notifications <ArrowRight size={15} aria-hidden="true" />
          </button>
        </section>
      </div>
    </>
  );
}
