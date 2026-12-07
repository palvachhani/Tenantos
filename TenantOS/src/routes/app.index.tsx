import { createFileRoute } from "@tanstack/react-router";
import { Building2, Users, UserCheck, ShieldCheck } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { useTenant } from "@/lib/tenant-store";
import { EmployeeWorkspace } from "@/pages/employee/EmployeeWorkspace";
import { OrganizationDashboard } from "@/pages/organization/OrganizationDashboard";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [{ title: "Overview — TenantOS" }, { name: "description", content: "Key metrics for your organizations and teams." }, { property: "og:title", content: "Overview — TenantOS" }, { property: "og:description", content: "Key metrics for your organizations and teams." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Overview,
});

const growth = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m, i) => ({ m, v: [18,22,19,30,42,38,50,61,57,70,78,86][i] ?? 0 }));
const dept = [{ d: "Engg", v: 18 }, { d: "Sales", v: 9 }, { d: "Design", v: 6 }, { d: "HR", v: 4 }, { d: "Finance", v: 5 }];

function Overview() {
  const { role, employees, orgs } = useTenant();
  if (role === "Employee") return <EmployeeWorkspace />;
  if (role === "Organization Admin") return <OrganizationDashboard />;
  const active = employees.filter((e) => e.status === "Active").length;
  const admins = employees.filter((e) => e.role === "Organization Admin").length;
  const stats = role === "Super Admin"
    ? [{ l: "Organizations", v: orgs.length, s: "+2 this month", i: Building2 }, { l: "Total members", v: orgs.reduce((a, o) => a + o.members, 0), s: "+12.4% MoM", i: Users }, { l: "On trial", v: orgs.filter((o) => o.status === "Trial").length, s: "1 this week", i: UserCheck }, { l: "MRR", v: "$" + orgs.reduce((a, o) => a + o.mrr, 0).toLocaleString(), s: "+8.1% MoM", i: ShieldCheck }]
    : [{ l: "Employees", v: employees.length, s: "Fellow Technology", i: Users }, { l: "Active", v: active, s: "Signed in this month", i: UserCheck }, { l: "Org admins", v: admins, s: "Can manage members", i: ShieldCheck }, { l: "Pending invites", v: employees.filter((e) => e.status === "Invited").length, s: "Awaiting acceptance", i: Building2 }];
  const pie = [{ n: "Admins", v: admins }, { n: "Employees", v: employees.length - admins }];
  return (
    <div>
      <PageHeader title="Overview" sub={role === "Super Admin" ? "Your command center — every tenant at a glance." : "Fellow Technology at a glance."} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.l} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">{s.l}<s.i className="h-4 w-4 text-primary" /></div>
            <p className="mt-3 text-3xl font-semibold">{s.v}</p>
            <p className="mt-1 text-xs text-success">{s.s}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border bg-card p-6 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-medium">Member growth</h2>
          <div className="mt-4 h-64"><ResponsiveContainer><AreaChart data={growth}><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.3} /><stop offset="100%" stopColor="var(--primary)" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="m" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Area type="monotone" dataKey="v" stroke="var(--primary)" fill="url(#g)" strokeWidth={2} /></AreaChart></ResponsiveContainer></div>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-medium">Roles split</h2>
          <div className="mt-4 h-52"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="v" nameKey="n" innerRadius={55} outerRadius={80} paddingAngle={3}>{pie.map((_, i) => <Cell key={i} fill={i ? "var(--primary)" : "var(--success)"} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
          <div className="flex justify-center gap-6 text-sm"><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-success" />Admins {admins}</span><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-primary" />Employees {employees.length - admins}</span></div>
        </div>
      </div>
      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-medium">Headcount by department</h2>
        <div className="mt-4 h-60"><ResponsiveContainer><BarChart data={dept}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="d" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Bar dataKey="v" fill="var(--primary)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
      </div>
    </div>
  );
}
