import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  Building2,
  FileText,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Settings,
  ShieldCheck,
  Sliders,
  UserCog,
  Users,
  ChartNoAxesCombined, 
  ClipboardCheck,
  Megaphone,
  WalletCards, 
  BriefcaseBusiness,
  Search,
  type LucideIcon,
} from "lucide-react";

import { CopilotWidget } from "@/components/tenant/CopilotWidget";
import { TenantMark } from "@/components/tenant/TenantMark";
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import {
  rememberPreferredLoginRole,
  rememberPreferredOrganizationId,
  useTenant,
  type Role,
} from "@/lib/tenant-store";
import { Input } from "@/components/ui/input";
import {
  clearDashboardPointer,
  triggerDashboardRipple,
  updateDashboardPointer,
} from "@/lib/dashboard-interactions";
import "@/styles/dashboard-page-transitions.css";
import "@/styles/interactive-effects.css";

export const Route = createFileRoute("/app")({ component: AppLayout });

type NavItem = { to: string; label: string; icon: LucideIcon };

const navByRole: Record<Role, NavItem[]> = {
  "Super Admin": [
    { to: "/app", label: "Dashboard", icon: LayoutGrid },
    { to: "/app/organizations", label: "Organizations & Users", icon: Building2 },
    { to: "/app/analytics", label: "Usage Analytics", icon: Activity },
    { to: "/app/audit-logs", label: "Audit Logs", icon: FileText },
    { to: "/app/support", label: "Support", icon: LifeBuoy },
    { to: "/app/settings", label: "System Settings", icon: Sliders },
    { to: "/app/profile", label: "Profile & Settings", icon: UserCog },
  ],
  "Organization Admin": [
    { to: "/app", label: "Overview", icon: LayoutGrid },
    { to: "/app/employees", label: "Employees", icon: Users },
    { to: "/app/departments", label: "Departments", icon: Building2 },
    { to: "/app/leaves", label: "Leave Management", icon: BriefcaseBusiness },
    { to: "/app/tasks", label: "Tasks & Projects", icon: ClipboardCheck },
    { to: "/app/payroll", label: "Payroll", icon: WalletCards },
    { to: "/app/reports", label: "Reports & Analytics", icon: ChartNoAxesCombined },
    { to: "/app/documents", label: "Documents", icon: FileText },
    { to: "/app/notifications", label: "Notifications", icon: Megaphone },
    { to: "/app/settings", label: "Organization Settings", icon: Settings },
    { to: "/app/profile", label: "Profile & Settings", icon: UserCog },
  ],
  Employee: [
    { to: "/app", label: "My Workspace", icon: LayoutGrid },
    { to: "/app/employees", label: "Employees", icon: Users },
    { to: "/app/profile", label: "Profile & Settings", icon: UserCog },
  ],
};


function AppLayout() {
  const navigate = useNavigate();
  const { signOut, user, loading: authLoading } = useAuth();
  const { role } = useTenant();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const target = role === "Super Admin" ? "/app/organizations" : "/app/employees";
    const query = searchQuery.trim();
    navigate({ to: target, search: query ? { q: query } : undefined } as never);
  };

  useEffect(() => {
    if (!authLoading && !user) {
      navigate({ to: "/login" });
    }
  }, [authLoading, user, navigate]);
  const [signingOut, setSigningOut] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [companyLogoUrl, setCompanyLogoUrl] = useState("");

  const avatarPath =
    typeof user?.user_metadata?.["avatar_path"] === "string"
      ? user.user_metadata["avatar_path"]
      : "";
  const companyLogoPath =
    typeof user?.user_metadata?.["company_logo_path"] === "string"
      ? user.user_metadata["company_logo_path"]
      : "";

  useEffect(() => {
    let active = true;
    if (!avatarPath) {
      setAvatarUrl("");
      return;
    }
    const loadAvatar = async () => {
      const { data, error } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(avatarPath, 60 * 60);
      if (error) {
        console.error("Failed to load profile photo:", error);
        return;
      }
      if (active) setAvatarUrl(data.signedUrl);
    };
    void loadAvatar();
    return () => {
      active = false;
    };
  }, [avatarPath]);

  useEffect(() => {
    let active = true;
    if (!companyLogoPath) {
      setCompanyLogoUrl("");
      return;
    }
    const loadLogo = async () => {
      const { data, error } = await supabase.storage
        .from("employee-avatars")
        .createSignedUrl(companyLogoPath, 60 * 60);
      if (error) {
        console.error("Failed to load company logo:", error);
        return;
      }
      if (active) setCompanyLogoUrl(data.signedUrl);
    };
    void loadLogo();
    return () => {
      active = false;
    };
  }, [companyLogoPath]);

  const handleSignOut = async () => {
    if (signingOut) return;
    try {
      setSigningOut(true);
      rememberPreferredOrganizationId(null);
      rememberPreferredLoginRole(null);
      await signOut();
    } catch (err) {
      console.error("Sign out error:", err);
    } finally {
      setSigningOut(false);
      await navigate({ to: "/login" });
    }
  };
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [hasNewNotif, setHasNewNotif] = useState(false);
  const currentFeature =
    navByRole[role].find(
      (item) =>
        item.to === path ||
        (item.to !== "/app" && path.startsWith(`${item.to}/`)),
    )?.label ?? navByRole[role][0]?.label ?? "Dashboard";

  useEffect(() => {
    if (path === "/app/notifications") {
      setHasNewNotif(false);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("tenantos_last_seen_notif_at", new Date().toISOString());
      }
      return;
    }
    const checkNew = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("created_at")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!data?.created_at) return;
      const lastSeen =
        typeof window !== "undefined"
          ? window.localStorage.getItem("tenantos_last_seen_notif_at")
          : null;
      if (!lastSeen || new Date(data.created_at).getTime() > new Date(lastSeen).getTime()) {
        setHasNewNotif(true);
      }
    };
    void checkNew();

    const channel = supabase
      .channel("app-notifications-dot")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        () => {
          setHasNewNotif(true);
        }
      )
      .subscribe();

    const interval = window.setInterval(() => {
      void checkNew();
    }, 15000);

    return () => {
      window.clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [path]);

  if (role === "Employee" && (path === "/app" || path === "/app/")) {
    return (
      <div
        key={path}
        className="dashboard-interactive dashboard-route-content"
        onPointerDownCapture={triggerDashboardRipple}
      >
        <Outlet />
      </div>
    );
  }

  const profileName =
    typeof user?.user_metadata?.["full_name"] === "string"
      ? user.user_metadata["full_name"]
      : user?.email?.split("@")[0] || role;
  const profileInitials = profileName
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (authLoading || !user) {
    return null;
  }

  return (
    <div
      className="dashboard-interactive flex min-h-screen"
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
          className="app-sidebar-shell group absolute inset-y-0 left-0 z-20 flex h-full flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground"
        >
          <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-5">
            <TenantMark className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:scale-105 group-focus-within:scale-105" />
            <span className="w-0 flex-none translate-x-[-6px] overflow-hidden whitespace-nowrap text-lg font-semibold tracking-tight opacity-0 transition-[opacity,transform] duration-300 group-data-[expanded=true]:w-auto group-data-[expanded=true]:translate-x-0 group-data-[expanded=true]:opacity-100">
              TenantOS
            </span>
          </div>
          <nav className="admin-sidebar-nav mt-4 min-h-0 flex-1 space-y-1 overflow-y-auto px-4">
            {navByRole[role].map((n) => {
              const active =
                n.to === "/app"
                  ? path === "/app" || path === "/app/"
                  : path === n.to || path.startsWith(`${n.to}/`);
              if (authLoading || !user) {
    return null;
  }

  return (
                <Link
                  key={n.to}
                  to={n.to as never}
                  activeOptions={{ exact: n.to === "/app" }}
                  aria-label={n.label}
                  className={`app-sidebar-nav-item group/nav-item ${active ? "active" : ""}`}
                >
                  <n.icon className="h-7 w-7 shrink-0" />
                  <span className="w-0 flex-none translate-x-[-6px] overflow-hidden whitespace-nowrap opacity-0 transition-[opacity,transform] duration-300 group-data-[expanded=true]:w-auto group-data-[expanded=true]:flex-1 group-data-[expanded=true]:translate-x-0 group-data-[expanded=true]:opacity-100">
                    {n.label}
                  </span>
                  {n.to === "/app/notifications" && hasNewNotif && (
                    <span
                      className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full shadow-[0_0_0_3px_var(--sidebar)] group-data-[expanded=true]:static group-data-[expanded=true]:ml-auto"
                      style={{ backgroundColor: "#f59e0b" }}
                    />
                  )}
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
                className="grid h-[42px] w-[42px] shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold text-primary"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  profileInitials || "A"
                )}
              </span>
              <div className="w-0 flex-none overflow-hidden whitespace-nowrap opacity-0 transition-[opacity,transform] duration-200 group-data-[expanded=true]:w-auto group-data-[expanded=true]:flex-1 group-data-[expanded=true]:opacity-100">
                <strong className="block overflow-hidden text-ellipsis text-sm font-semibold">
                  {profileName}
                </strong>
                <small className="block overflow-hidden text-ellipsis text-xs text-sidebar-foreground/70">
                  {user?.email || role}
                </small>
              </div>
            </Link>
          </div>
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background/90 px-6 py-3 backdrop-blur">
          {(role === "Super Admin" || role === "Organization Admin") && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              {role === "Organization Admin" && companyLogoUrl && (
                <img
                  src={companyLogoUrl}
                  alt="Company logo"
                  className="h-12 w-auto max-w-[180px] shrink-0 rounded-md border bg-card object-contain p-1"
                />
              )}
              <h1 className="truncate text-base font-semibold">{currentFeature}</h1>
            </div>
          )}
          {role !== "Organization Admin" && (
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  const target =
                    role === "Super Admin" ? "/app/organizations" : "/app/employees";
                  navigate({
                    to: target,
                    search: val.trim() ? { q: val.trim() } : undefined,
                  } as never);
                }}
                placeholder="Search employees, organizations…"
                className="bg-card pl-9"
              />
            </form>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setHasNewNotif(false);
                if (typeof window !== "undefined") {
                  window.localStorage.setItem("tenantos_last_seen_notif_at", new Date().toISOString());
                }
                navigate({ to: "/app/notifications" });
              }}
              className="relative shrink-0 rounded-lg p-2 hover:bg-muted"
            >
              <Bell className="h-5 w-5" />
              {hasNewNotif && (
                <span
                  className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: "#f59e0b" }}
                />
              )}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border bg-card px-3 py-1.5 text-sm font-medium transition hover:bg-muted disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              <span>{signingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </header>
        <main className="dashboard-app-content flex-1 p-6 lg:p-8">
          <div key={path} className="dashboard-route-content">
            <Outlet />
          </div>
        </main>
        <CopilotWidget />
      </div>
    </div>
  );
}