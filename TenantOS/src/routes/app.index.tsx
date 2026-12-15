import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Building2, Megaphone, Users, UserCheck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";
import { EmployeeWorkspace } from "@/pages/employee/EmployeeWorkspace";
import { OrganizationDashboard } from "@/pages/organization/OrganizationDashboard";

export const Route = createFileRoute("/app/")({
  head: () => ({
    meta: [
      { title: "Overview — TenantOS" },
      { name: "description", content: "Key metrics for your organizations and teams." },
      { property: "og:title", content: "Overview — TenantOS" },
      { property: "og:description", content: "Key metrics for your organizations and teams." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Overview,
});

interface OrgSummary {
  id: string;
  name: string;
  status: string | null;
  plan: string | null;
  created_at: string | null;
}

interface MemberSummary {
  organization_id: string;
  role: string | null;
  status: string | null;
}

function Overview() {
  const { role, employees } = useTenant();
  const [liveOrgs, setLiveOrgs] = useState<OrgSummary[]>([]);
  const [liveMembers, setLiveMembers] = useState<MemberSummary[]>([]);
  const [announcementTitle, setAnnouncementTitle] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  useEffect(() => {
    if (role !== "Super Admin") {
      setDashboardLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      setDashboardLoading(true);
      setDashboardError(null);
      try {
        const [orgsResult, membersResult] = await Promise.all([
          supabase.from("organizations").select("id, name, status, plan, created_at"),
          supabase.from("organization_members").select("organization_id, role, status"),
        ]);
        if (orgsResult.error) throw orgsResult.error;
        if (membersResult.error) throw membersResult.error;
        if (!active) return;
        setLiveOrgs(orgsResult.data ?? []);
        setLiveMembers(membersResult.data ?? []);
      } catch (error) {
        console.error("Failed to load Super Admin overview:", error);
        if (active) {
          setLiveOrgs([]);
          setLiveMembers([]);
          setDashboardError("Unable to load platform overview. Please refresh the page.");
        }
      } finally {
        if (active) setDashboardLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [role]);

  if (role === "Employee") return <EmployeeWorkspace />;
  if (role === "Organization Admin") return <OrganizationDashboard />;
  const active = employees.filter((e) => e.status === "Active").length;
  const admins =
    role === "Super Admin"
      ? liveMembers.filter((m) => (m.role || "").toLowerCase().includes("admin")).length
      : employees.filter((e) => e.role === "Organization Admin").length;

  const totalMembers = role === "Super Admin" ? liveMembers.length : employees.length;
  const activeTenants = liveOrgs.filter(
    (o) => (o.status || "active").toLowerCase() === "active"
  ).length;
  const trialTenants = liveOrgs.filter(
    (o) => (o.status || "").toLowerCase() === "trial"
  ).length;

  const mrr = liveOrgs.reduce((sum, o) => {
    const plan = (o.plan || "").toLowerCase();
    if (plan === "enterprise") return sum + 299;
    if (plan === "pro") return sum + 99;
    if (plan === "starter") return sum + 29;
    return sum;
  }, 0);

  const stats =
    role === "Super Admin"
      ? [
          { l: "Total organizations", v: liveOrgs.length, s: `${trialTenants} on trial`, i: Building2 },
          { l: "Employees", v: liveMembers.length, s: "Across all tenants", i: Users },
          { l: "Revenue (MRR)", v: "$" + mrr.toLocaleString(), s: "Based on active plans", i: ShieldCheck },
          { l: "Active tenants", v: activeTenants, s: `${liveOrgs.length - activeTenants} inactive`, i: UserCheck },
        ]
      : [
          { l: "Employees", v: employees.length, s: "Organization total", i: Users },
          { l: "Active", v: active, s: "Signed in this month", i: UserCheck },
          { l: "Org admins", v: admins, s: "Can manage members", i: ShieldCheck },
          { l: "Pending invites", v: employees.filter((e) => e.status === "Invited").length, s: "Awaiting acceptance", i: Building2 },
        ];

  const pie = [
    { n: "Admins", v: admins },
    { n: "Employees", v: Math.max(totalMembers - admins, 0) },
  ];

  const orgChartData = liveOrgs.map((o) => ({
    d: o.name,
    v: liveMembers.filter((m) => m.organization_id === o.id).length,
  }));

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim() || !announcementMessage.trim()) {
      toast.error("Please enter both a title and message.");
      return;
    }

    try {
      setSendingAnnouncement(true);
      const { error } = await supabase.from("notifications").insert({
        title: announcementTitle.trim(),
        message: announcementMessage.trim(),
        audience: "Organizations",
      });
      if (error) throw error;
      toast.success("Announcement sent to organizations.");
      setAnnouncementTitle("");
      setAnnouncementMessage("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send announcement."
      );
    } finally {
      setSendingAnnouncement(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Overview"
        sub={
          role === "Super Admin"
            ? "Your command center — every tenant at a glance."
            : "Organization overview at a glance."
        }
      />
      {dashboardError && (
        <p role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {dashboardError}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.l}
            className="group rounded-2xl border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {s.l}
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <s.i className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold">
              {role === "Super Admin" && dashboardLoading
                ? "Loading…"
                : role === "Super Admin" && dashboardError
                  ? "—"
                  : s.v}
            </p>
            <p className="mt-1 text-xs text-success">
              {role === "Super Admin" && dashboardLoading
                ? "Loading data…"
                : role === "Super Admin" && dashboardError
                  ? "Data unavailable"
                  : s.s}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Members per organization</h2>
              <p className="text-xs text-muted-foreground">Active headcount distribution across tenants</p>
            </div>
          </div>
          <div className="mt-4 h-64">
            {role === "Super Admin" && dashboardLoading ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading organization data…
              </p>
            ) : role === "Super Admin" && dashboardError ? (
              <p role="alert" className="text-sm text-destructive">
                Unable to load organization data.
              </p>
            ) : orgChartData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No organization data yet.</p>
            ) : (
              <ResponsiveContainer>
                <BarChart data={orgChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="d" fontSize={12} />
                  <YAxis fontSize={12} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="v" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold tracking-tight">Roles split</h2>
          <p className="text-xs text-muted-foreground">Admins vs. employees</p>
          <div className="mt-4 h-52">
            {role === "Super Admin" && dashboardLoading ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading member data…
              </p>
            ) : role === "Super Admin" && dashboardError ? (
              <p role="alert" className="text-sm text-destructive">
                Unable to load member data.
              </p>
            ) : totalMembers === 0 ? (
              <p className="text-sm text-muted-foreground">No member data yet.</p>
            ) : (
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="v" nameKey="n" innerRadius={55} outerRadius={80} paddingAngle={3}>
                    {pie.map((_, i) => (
                      <Cell key={i} fill={i ? "var(--primary)" : "var(--success)"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          {totalMembers > 0 && !dashboardError && !dashboardLoading && (
            <div className="flex justify-center gap-6 text-sm">
              <span className="flex items-center gap-2">
                <i className="h-2.5 w-2.5 rounded-full bg-success" />
                Admins {admins}
              </span>
              <span className="flex items-center gap-2">
                <i className="h-2.5 w-2.5 rounded-full bg-primary" />
                Employees {Math.max(totalMembers - admins, 0)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold tracking-tight">Tenant growth</h2>
        <p className="text-xs text-muted-foreground">Member volume trend across organizations</p>
        <div className="mt-4 h-60">
        {role === "Super Admin" && dashboardLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading tenant data…
          </p>
        ) : role === "Super Admin" && dashboardError ? (
          <p role="alert" className="text-sm text-destructive">
            Unable to load tenant data.
          </p>
        ) : orgChartData.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tenant data yet.</p>
          ) : (
            <ResponsiveContainer>
              <AreaChart data={orgChartData}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="d" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="v" stroke="var(--primary)" fill="url(#g)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
      {role === "Super Admin" && (
        <div className="mt-6 rounded-2xl border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <Megaphone className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Send Announcement to Organizations</h2>
              <p className="text-xs text-muted-foreground">
                Broadcast platform-wide updates directly to organization admins.
              </p>
            </div>
          </div>
          <form onSubmit={handleSendAnnouncement} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ann-title">Title</Label>
              <Input
                id="ann-title"
                value={announcementTitle}
                onChange={(e) => setAnnouncementTitle(e.target.value)}
                placeholder="Announcement title"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ann-msg">Message</Label>
              <Input
                id="ann-msg"
                value={announcementMessage}
                onChange={(e) => setAnnouncementMessage(e.target.value)}
                placeholder="Write your announcement for organizations…"
              />
            </div>
            <Button type="submit" disabled={sendingAnnouncement}>
              <Megaphone className="mr-2 h-4 w-4" />
              {sendingAnnouncement ? "Sending…" : "Send Announcement"}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
