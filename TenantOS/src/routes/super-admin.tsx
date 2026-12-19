import { createFileRoute, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Activity,
  Building2,
  FileText,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sun,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { TenantMark } from "@/components/tenant/TenantMark";
import { useAuth } from "@/lib/auth-context";
import {
  clearDashboardPointer,
  triggerDashboardRipple,
  updateDashboardPointer,
} from "@/lib/dashboard-interactions";
import { isSuperAdminEmail } from "@/lib/super-admin";
import { getTenantTheme, toggleTenantTheme, type TenantTheme } from "@/lib/theme";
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

type SuperAdminNavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
};

const superAdminNav: SuperAdminNavItem[] = [
  { to: "/super-admin", label: "Dashboard", icon: LayoutGrid },
  { to: "/app/organizations", label: "Organizations & Users", icon: Building2 },
  { to: "/app/analytics", label: "Usage Analytics", icon: Activity },
  { to: "/app/audit-logs", label: "Audit Logs", icon: FileText },
  { to: "/app/support", label: "Support", icon: LifeBuoy },
  { to: "/app/settings", label: "System Settings", icon: Sliders },
  { to: "/app/profile", label: "Profile & Settings", icon: UserCog },
];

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
  const { user, loading } = useAuth();
  const path = useRouterState({ select: (state) => state.location.pathname });

  const [organizations, setOrganizations] = useState<OrganizationRow[]>([]);
  const [memberCount, setMemberCount] = useState<number>(0);
  const [fetching, setFetching] = useState(true);
  const [theme, setTheme] = useState<TenantTheme>(() => getTenantTheme());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(getErrorMessage(error, "Failed to sign out."));
      return;
    }
    navigate({ to: "/login" });
  };
  const fullName = user?.user_metadata?.["full_name"];
  const firstName = user?.user_metadata?.["first_name"];
  const lastName = user?.user_metadata?.["last_name"];
  const profileName =
    (typeof fullName === "string" && fullName.trim()) ||
    [firstName, lastName]
      .filter((part): part is string => typeof part === "string" && Boolean(part.trim()))
      .join(" ") ||
    user?.email?.split("@")[0] ||
    "Super Admin";
  const profileInitials = profileName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    setSidebarExpanded(false);
  }, [path]);

  useEffect(() => {
    if (!loading && !isSuperAdminEmail(user?.email)) {
      navigate({ to: "/login" });
    }
  }, [loading, user, navigate]);

  const loadDashboardData = async () => {
    setLoadError(null);
    try {
      setFetching(true);

      const [orgsRes, membersRes] = await Promise.all([
        supabase
          .from("organizations")
          .select("id, name, slug, status, created_at")
          .order("created_at", { ascending: false }),
        supabase.from("organization_members").select("id", { count: "exact", head: true }),
      ]);

      if (orgsRes.error) throw orgsRes.error;
      if (membersRes.error) throw membersRes.error;

      setOrganizations(orgsRes.data ?? []);
      setMemberCount(membersRes.count ?? 0);
    } catch (error) {
      console.error("Super Admin load error:", error);
      const message = getErrorMessage(error, "Failed to load dashboard data.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (!loading && isSuperAdminEmail(user?.email)) {
      loadDashboardData();
    }
  }, [loading, user]);

  if (loading || !isSuperAdminEmail(user?.email)) {
    return null;
  }

  return (
    <div
      className="dashboard-interactive flex min-h-screen bg-sky"
      onPointerMove={updateDashboardPointer}
      onPointerLeave={clearDashboardPointer}
      onPointerDownCapture={triggerDashboardRipple}
    >
      <div className="sticky top-0 z-20 hidden h-screen w-20 shrink-0 md:block">
        <aside
          data-expanded={sidebarExpanded}
          onMouseEnter={() => setSidebarExpanded(true)}
          onMouseLeave={() => setSidebarExpanded(false)}
          onFocusCapture={() => setSidebarExpanded(true)}
          onBlurCapture={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
              setSidebarExpanded(false);
            }
          }}
          className={`group absolute inset-y-0 left-0 z-20 flex h-full flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${
            sidebarExpanded ? "w-64 border-primary/20 shadow-2xl" : "w-20 shadow-sm"
          }`}
        >
          <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-5">
            <TenantMark className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:scale-105 group-focus-within:scale-105" />
            <span className="w-0 flex-none translate-x-[-6px] overflow-hidden whitespace-nowrap text-lg font-semibold tracking-tight opacity-0 transition-[opacity,transform] duration-200 group-data-[expanded=true]:w-auto group-data-[expanded=true]:translate-x-0 group-data-[expanded=true]:opacity-100">
              TenantOS
            </span>
          </div>
          <nav className="admin-sidebar-nav mt-4 min-h-0 flex-1 space-y-1 overflow-y-auto px-4">
            {superAdminNav.map((item) => {
              const active =
                item.to === "/super-admin"
                  ? path === "/super-admin"
                  : path === item.to || path.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to as never}
                  aria-label={item.label}
                  className={`group/nav-item relative flex w-full items-center justify-start gap-3 rounded-xl px-3 py-3 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                    active
                      ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-sm"
                      : "hover:bg-sidebar-accent/70"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                    />
                  )}
                  <item.icon className="h-6 w-6 shrink-0 transition-transform duration-200 group-hover/nav-item:scale-110 group-hover/nav-item:-rotate-3 motion-reduce:transition-none" />
                  <span className="w-0 flex-none translate-x-[-6px] overflow-hidden whitespace-nowrap opacity-0 transition-[opacity,transform] duration-200 group-data-[expanded=true]:w-auto group-data-[expanded=true]:flex-1 group-data-[expanded=true]:translate-x-0 group-data-[expanded=true]:opacity-100">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto border-t border-sidebar-border px-3 py-4">
            <Link
              to="/app/profile"
              aria-label="Profile & Settings"
              title="Profile & Settings"
              className="flex items-center justify-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 group-data-[expanded=true]:justify-start"
            >
              <span
                aria-hidden="true"
                className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary"
              >
                {profileInitials || "S"}
              </span>
              <div className="w-0 flex-none overflow-hidden whitespace-nowrap opacity-0 transition-[opacity,transform] duration-200 group-data-[expanded=true]:w-auto group-data-[expanded=true]:flex-1 group-data-[expanded=true]:opacity-100">
                <strong className="block overflow-hidden text-ellipsis text-sm font-semibold">
                  {profileName}
                </strong>
                <small className="block overflow-hidden text-ellipsis text-xs text-sidebar-foreground/70">
                  {user?.email || "Super Admin"}
                </small>
              </div>
            </Link>
          </div>
        </aside>
      </div>
      <main className="min-w-0 flex-1 px-6 py-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-card px-6 py-4 shadow-sm">
            <div className="flex items-center gap-4">
              <TenantMark className="h-9 w-9 md:hidden" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium">
                <ShieldCheck className="h-3.5 w-3.5" />
                Super Admin
              </span>
              <div className="flex items-center gap-2 md:hidden">
                <Link
                  to="/app/profile"
                  aria-label="Profile & Settings"
                  title="Profile & Settings"
                  className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                >
                  {profileInitials || "S"}
                </Link>
                <span className="max-w-36 truncate text-sm font-medium">{profileName}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-muted-foreground sm:inline">{user?.email}</span>
              <Button
                variant="outline"
                size="sm"
                aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                onClick={() => setTheme(toggleTenantTheme())}
              >
                {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="sm" onClick={loadDashboardData} disabled={fetching}>
                <RefreshCw className={`mr-1.5 h-4 w-4 ${fetching ? "animate-spin" : ""}`} />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={handleSignOut}>
                <LogOut className="mr-1.5 h-4 w-4" />
                Sign out
              </Button>
            </div>
          </header>
          {loadError && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              Unable to load dashboard data: {loadError}
            </p>
          )}

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Organizations</span>
                <Building2 className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="mt-3 text-3xl font-semibold">
                {fetching || loadError ? "—" : organizations.length}
              </p>
            </div>

            <div className="rounded-2xl border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Members</span>
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="mt-3 text-3xl font-semibold">
                {fetching || loadError ? "—" : memberCount}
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
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        Loading organizations...
                      </td>
                    </tr>
                  ) : loadError ? (
                    <tr>
                      <td colSpan={4} role="alert" className="py-8 text-center text-destructive">
                        Unable to load organizations. Use Refresh to try again.
                      </td>
                    </tr>
                  ) : organizations.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">
                        No organizations yet.
                      </td>
                    </tr>
                  ) : (
                    organizations.map((org) => (
                      <tr key={org.id} className="border-b last:border-0">
                        <td className="py-3 pr-4 font-medium">{org.name || "Untitled"}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{org.slug || "—"}</td>
                        <td className="py-3 pr-4">
                          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                            {org.status || "Active"}
                          </span>
                        </td>
                        <td className="py-3 text-muted-foreground">
                          {org.created_at ? new Date(org.created_at).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
