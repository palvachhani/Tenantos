import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  fetchEmployeeNameMap,
  fetchLeaveRequests,
  fetchPayroll,
  fetchProjects,
} from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import {
  ArrowRight,
  CalendarCheck2,
  ClipboardCheck,
  Clock3,
  Megaphone,
  Palmtree,
  UserPlus,
  Users,
  WalletCards,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useTenant } from "@/lib/tenant-store";

const trend = [
  { day: "Mon", present: 38, absent: 4 },
  { day: "Tue", present: 40, absent: 2 },
  { day: "Wed", present: 39, absent: 3 },
  { day: "Thu", present: 41, absent: 1 },
  { day: "Fri", present: 37, absent: 5 },
  { day: "Sat", present: 22, absent: 0 },
  { day: "Sun", present: 18, absent: 0 },
];

const shortcuts = [
  { to: "/app/employees", label: "Employees", detail: "Manage team", icon: Users, tone: "bg-primary/10 text-primary" },
  { to: "/app/departments", label: "Departments", detail: "View structure", icon: Users, tone: "bg-info/10 text-info" },
  { to: "/app/attendance", label: "Attendance", detail: "Track presence", icon: CalendarCheck2, tone: "bg-success/10 text-success" },
  { to: "/app/leaves", label: "Leave requests", detail: "Review requests", icon: Palmtree, tone: "bg-warning/10 text-warning" },
  { to: "/app/tasks", label: "Projects", detail: "Monitor work", icon: ClipboardCheck, tone: "bg-primary/10 text-primary" },
  { to: "/app/payroll", label: "Payroll", detail: "Run payroll", icon: WalletCards, tone: "bg-success/10 text-success" },
  { to: "/app/recruitment", label: "Recruitment", detail: "Open positions", icon: UserPlus, tone: "bg-info/10 text-info" },
];

export function OrganizationDashboard() {
  const { employees } = useTenant();
  const [recentLeaves, setRecentLeaves] = useState<
    { id: string; name: string; detail: string; status: string }[]
  >([]);
  const [live, setLive] = useState({
    pendingLeaves: 0,
    completedProjects: 0,
    totalProjects: 0,
    payrollPaid: 0,
    payrollLeft: 0,
    isDelayed: false,
    openRoles: 0,
  });

  useEffect(() => {
    const loadOverview = async () => {
      try {
        const [leaves, projects, payroll, empRes, deptRes, empMap] = await Promise.all([
          fetchLeaveRequests().catch(() => []),
          fetchProjects().catch(() => []),
          fetchPayroll().catch(() => []),
          supabase.from("employees").select("id"),
          supabase.from("departments").select("open_roles"),
          fetchEmployeeNameMap().catch(() => new Map<string, string>()),
        ]);

        setRecentLeaves(
          leaves.slice(0, 5).map((r) => {
            const empKey = r.employee_id || r.user_id;
            const name =
              (empKey && empMap.get(empKey)) || r.employee_name || empKey || "Unknown";
            const type = r.leave_type || r.type || "Leave";
            const dateStr = r.start_date
              ? new Date(r.start_date).toLocaleDateString()
              : "";
            return {
              id: String(r.id),
              name,
              detail: dateStr ? `${type} · ${dateStr}` : type,
              status: String(r.status || "Pending"),
            };
          })
        );

        const pendingLeaves = leaves.filter(
          (l) => String(l.status || "Pending").toLowerCase() === "pending"
        ).length;
        const completedProjects = projects.filter((p) =>
          ["completed", "done"].includes(String(p.status || "").toLowerCase())
        ).length;

        const paidSet = new Set(
          payroll
            .filter((p) => String(p.status || "").toLowerCase() === "paid")
            .map((p) => String(p.employee_id || p.user_id || ""))
        );
        const totalEmps = (empRes.data ?? []).length;
        const payrollPaid = (empRes.data ?? []).filter((e) =>
          paidSet.has(String(e.id))
        ).length;
        const payDay =
          typeof window !== "undefined"
            ? Number(window.localStorage.getItem("tenantos_pay_day") || 1)
            : 1;

        const openRoles = (deptRes.data ?? []).reduce(
          (sum, d) => sum + (typeof d.open_roles === "number" ? d.open_roles : 0),
          0
        );

        setLive({
          pendingLeaves,
          completedProjects,
          totalProjects: projects.length,
          payrollPaid,
          payrollLeft: Math.max(0, totalEmps - payrollPaid),
          isDelayed: new Date().getDate() > payDay,
          openRoles,
        });
      } catch {
        // ignore overview fetch errors
      }
    };
    loadOverview();
  }, []);
  const active = employees.filter((employee) => employee.status === "Active").length;
  const invited = employees.filter((employee) => employee.status === "Invited").length;

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Fellow Technology</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Organization Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here is what is happening across your organization today.</p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { label: "Total employees", value: employees.length || 248, change: "+12 this month", icon: Users, tone: "text-primary" },
          { label: "Open roles", value: live.openRoles, change: "Across departments", icon: UserPlus, tone: "text-info" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <stat.icon className={`h-5 w-5 ${stat.tone}`} />
            </div>
            <p className="mt-3 text-3xl font-semibold">{stat.value}</p>
            <p className="mt-1 text-xs font-medium text-success">{stat.change}</p>
          </div>
        ))}
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          to="/app/leaves"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              New Leave Requests
            </span>
            <Palmtree className="h-4 w-4 text-warning" />
          </div>
          <p className="mt-2 text-2xl font-semibold">{live.pendingLeaves}</p>
          <p className="mt-1 text-xs text-primary">Review pending requests →</p>
        </Link>

        <Link
          to="/app/tasks"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Projects Completed
            </span>
            <ClipboardCheck className="h-4 w-4 text-success" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {live.completedProjects} / {live.totalProjects}
          </p>
          <p className="mt-1 text-xs text-primary">View projects & tasks →</p>
        </Link>

        <Link
          to="/app/payroll"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">
              Payroll Update
            </span>
            <WalletCards className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {live.payrollPaid} Paid · {live.payrollLeft}{" "}
            {live.isDelayed && live.payrollLeft > 0 ? "Delayed" : "Left"}
          </p>
          <p className="mt-1 text-xs text-primary">Manage payroll →</p>
        </Link>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent leave requests</h2>
            <Link to="/app/leaves" className="text-sm text-primary">View all</Link>
          </div>
          <div className="mt-4 space-y-1">
            {recentLeaves.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No leave requests yet.
              </p>
            ) : (
              recentLeaves.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg px-2 py-3 hover:bg-muted/50"
                >
                  <div>
                    <p className="text-sm font-medium">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.detail}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs ${
                      r.status.toLowerCase() === "approved"
                        ? "bg-success/10 text-success"
                        : "bg-warning/10 text-warning"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Announcements</h2>
            <Megaphone className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="mt-4 rounded-lg border-l-4 border-primary bg-primary/5 p-4">
            <p className="font-medium">Quarterly town hall</p>
            <p className="mt-1 text-sm text-muted-foreground">Friday, 3:00 PM · All employees</p>
          </div>
          <div className="mt-3 rounded-lg border-l-4 border-success bg-success/5 p-4">
            <p className="font-medium">December payroll</p>
            <p className="mt-1 text-sm text-muted-foreground">Review closes on December 20</p>
          </div>
        </section>
      </div>
      {invited > 0 && <p className="mt-4 text-xs text-muted-foreground">{invited} employee invitation pending.</p>}
    </div>
  );
}
