import { Link } from "@tanstack/react-router";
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
import { toast } from "sonner";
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
  const active = employees.filter((employee) => employee.status === "Active").length;
  const invited = employees.filter((employee) => employee.status === "Invited").length;

  function downloadEmployeeReport() {
    if (employees.length === 0) {
      toast.info("There are no employee records to export.");
      return;
    }

    const csvCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const rows = [
      ["First name", "Last name", "Email", "Department", "Role", "Status", "Joined"],
      ...employees.map((employee) => [
        employee.firstName,
        employee.lastName,
        employee.email,
        employee.department,
        employee.role,
        employee.status,
        employee.joined,
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `organization-employees-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Employee report downloaded.");
  }

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Fellow Technology</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Organization Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here is what is happening across your organization today.</p>
        </div>
        <button
          type="button"
          onClick={downloadEmployeeReport}
          className="rounded-lg border bg-card px-4 py-2 text-sm font-medium shadow-sm hover:bg-muted"
        >
          Download report
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total employees", value: employees.length || 248, change: "+12 this month", icon: Users, tone: "text-primary" },
          { label: "Present today", value: active || 232, change: "93.5% attendance", icon: CalendarCheck2, tone: "text-success" },
          { label: "On leave", value: 8, change: "3 pending requests", icon: Palmtree, tone: "text-warning" },
          { label: "Open positions", value: 14, change: "38 candidates", icon: UserPlus, tone: "text-info" },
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

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.7fr)]">
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Attendance overview</h2>
              <p className="text-sm text-muted-foreground">Last 7 days</p>
            </div>
            <select className="rounded-md border bg-background px-3 py-2 text-sm" aria-label="Attendance period">
              <option>This week</option>
              <option>Last week</option>
            </select>
          </div>
          <div className="mt-5 h-64">
            <ResponsiveContainer>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="attendance" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="present" stroke="var(--primary)" fill="url(#attendance)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Today at a glance</h2>
            <Clock3 className="h-5 w-5 text-muted-foreground" />
          </div>
          <div className="mt-5 space-y-4">
            {[
              ["Clocked in", 232, "bg-success"],
              ["Late arrivals", 6, "bg-warning"],
              ["On leave", 8, "bg-info"],
              ["Pending requests", 5, "bg-primary"],
            ].map(([label, value, tone]) => (
              <div key={String(label)} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                <span className="flex items-center gap-3 text-sm"><i className={`h-2.5 w-2.5 rounded-full ${tone}`} />{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Quick actions</h2>
          <Link to="/app/employees" className="flex items-center gap-1 text-sm font-medium text-primary">Manage team <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((item) => (
            <Link key={item.label} to={item.to} className="group rounded-xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <span className={`grid h-10 w-10 place-items-center rounded-lg ${item.tone}`}><item.icon className="h-5 w-5" /></span>
              <p className="mt-4 font-semibold">{item.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent leave requests</h2>
            <Link to="/app/leaves" className="text-sm text-primary">View all</Link>
          </div>
          <div className="mt-4 space-y-1">
            {[
              ["Arjun Mehta", "Annual leave · Dec 12–14", "Pending"],
              ["Sara Khan", "Sick leave · Dec 10", "Approved"],
              ["Riya Shah", "Casual leave · Dec 15", "Pending"],
            ].map(([name, detail, status]) => (
              <div key={name} className="flex items-center justify-between rounded-lg px-2 py-3 hover:bg-muted/50">
                <div><p className="text-sm font-medium">{name}</p><p className="text-xs text-muted-foreground">{detail}</p></div>
                <span className={`rounded-full px-2.5 py-1 text-xs ${status === "Approved" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{status}</span>
              </div>
            ))}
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
