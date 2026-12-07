import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Building2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/tenant/Logo";
import { useAuth } from "@/lib/auth-context";
import { isSuperAdminEmail } from "@/lib/super-admin";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/super-admin")({
  head: () => ({
    meta: [{ title: "Super Admin Dashboard — TenantOS" }],
  }),
  component: SuperAdminDashboard,
});

type OrganizationRow = {
  id: string;
  name?: string | null;
  slug?: string | null;
  status?: string | null;
  created_at?: string | null;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;

  if (
    error !== null &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return fallback;
}

function SuperAdminDashboard() {
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();

  const [organizations, setOrganizations] = useState<OrganizationRow[]>([]);
  const [memberCount, setMemberCount] = useState<number>(0);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && !isSuperAdminEmail(user?.email)) {
      navigate({ to: "/login" });
    }
  }, [loading, user, navigate]);

  const loadDashboardData = async () => {
    try {
      setFetching(true);

      const [orgsRes, membersRes] = await Promise.all([
        supabase
          .from("organizations")
          .select("id, name, slug, status, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("organization_members")
          .select("id", { count: "exact", head: true }),
      ]);

      if (orgsRes.error) throw orgsRes.error;
      if (membersRes.error) throw membersRes.error;

      setOrganizations(orgsRes.data ?? []);
      setMemberCount(membersRes.count ?? 0);
    } catch (error) {
      console.error("Super Admin load error:", error);
      toast.error(
        getErrorMessage(error, "Failed to load dashboard data.")
      );
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (!loading && isSuperAdminEmail(user?.email)) {
      loadDashboardData();
    }
  }, [loading, user]);

  const handleSignOut = async () => {
    try {
      await signOut();
      await navigate({ to: "/login" });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to sign out."
      );
    }
  };

  if (loading || !isSuperAdminEmail(user?.email)) {
    return null;
  }

  return (
    <div className="min-h-screen bg-sky px-6 py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-card px-6 py-4 shadow-sm">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium">
              <ShieldCheck className="h-3.5 w-3.5" />
              Super Admin
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={loadDashboardData}
              disabled={fetching}
            >
              <RefreshCw
                className={`mr-1.5 h-4 w-4 ${fetching ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="mr-1.5 h-4 w-4" />
              Sign out
            </Button>
          </div>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Total Organizations
              </span>
              <Building2 className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-3xl font-semibold">
              {fetching ? "—" : organizations.length}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Total Members
              </span>
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-3xl font-semibold">
              {fetching ? "—" : memberCount}
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Access</span>
              <ShieldCheck className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-lg font-medium">Platform Super Admin</p>
          </div>
        </section>

        <section className="rounded-3xl border bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Organizations</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            All registered tenant workspaces in TenantOS.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-3 pr-4 font-medium">Name</th>
                  <th className="py-3 pr-4 font-medium">Slug</th>
                  <th className="py-3 pr-4 font-medium">Status</th>
                  <th className="py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {fetching ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-muted-foreground"
                    >
                      Loading organizations...
                    </td>
                  </tr>
                ) : organizations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No organizations found.
                    </td>
                  </tr>
                ) : (
                  organizations.map((org) => (
                    <tr key={org.id} className="border-b last:border-0">
                      <td className="py-3 pr-4 font-medium">
                        {org.name || "Untitled"}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {org.slug || "—"}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                          {org.status || "Active"}
                        </span>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {org.created_at
                          ? new Date(org.created_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
