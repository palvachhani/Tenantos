import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Activity, Building2, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/analytics copy")({
  head: () => ({ meta: [{ title: "Usage Analytics — TenantOS" }] }),
  component: UsageAnalyticsPage,
});

interface TenantUsageRow {
  id: string;
  name: string;
  plan: string;
  status: string;
  members: number;
}

function UsageAnalyticsPage() {
  const { role } = useTenant();
  const [rows, setRows] = useState<TenantUsageRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (role !== "Super Admin") return;

    const load = async () => {
      try {
        setLoading(true);
        const [{ data: orgs, error: orgErr }, { data: members, error: memErr }] =
          await Promise.all([
            supabase.from("organizations").select("id, name, plan, status"),
            supabase.from("organization_members").select("organization_id"),
          ]);

        if (orgErr) throw orgErr;
        if (memErr) throw memErr;

        const counts = new Map<string, number>();
        for (const m of members ?? []) {
          counts.set(m.organization_id, (counts.get(m.organization_id) ?? 0) + 1);
        }

        setRows(
          (orgs ?? []).map((o) => ({
            id: o.id,
            name: o.name,
            plan: o.plan || "Starter",
            status: o.status || "Active",
            members: counts.get(o.id) ?? 0,
          }))
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load analytics.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [role]);

  if (role !== "Super Admin") {
    return <PageHeader title="Usage Analytics" sub="Super Admin access required." />;
  }

  const totalMembers = rows.reduce((acc, r) => acc + r.members, 0);
  const activeOrgs = rows.filter((r) => r.status.toLowerCase() === "active").length;

  return (
    <div>
      <PageHeader
        title="Usage Analytics"
        sub="Live tenant footprint and member distribution from your database."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Total Tenants
            <Building2 className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-semibold">{rows.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">{activeOrgs} active</p>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Total Members
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-semibold">{totalMembers}</p>
          <p className="mt-1 text-xs text-muted-foreground">Across all organizations</p>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Avg Members / Tenant
            <Activity className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 text-3xl font-semibold">
            {(totalMembers / Math.max(rows.length, 1)).toFixed(1)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Live ratio</p>
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="text-lg font-medium">Members by Tenant</h2>
        <div className="mt-4 h-64">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading chart…</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">No organizations yet.</p>
          ) : (
            <ResponsiveContainer>
              <BarChart data={rows}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="members" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
