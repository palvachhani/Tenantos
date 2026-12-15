import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Bell,
  Building2,
  FileText,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  UserCog,
  Users,
  UserPlus,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  Megaphone,
  WalletCards,
  BriefcaseBusiness,
  type LucideIcon,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { TenantMark } from "@/components/tenant/TenantMark";
import { ThemeToggle } from "@/components/tenant/ThemeToggle";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";
import {
  rememberPreferredLoginRole,
  rememberPreferredOrganizationId,
  useTenant,
  type Role,
} from "@/lib/tenant-store";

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
    { to: "/app/attendance", label: "Attendance", icon: CalendarDays },
    { to: "/app/leaves", label: "Leave Management", icon: BriefcaseBusiness },
    { to: "/app/tasks", label: "Tasks & Projects", icon: ClipboardCheck },
    { to: "/app/payroll", label: "Payroll", icon: WalletCards },
    { to: "/app/recruitment", label: "Recruitment", icon: UserPlus },
    { to: "/app/performance", label: "Performance", icon: ChartNoAxesCombined },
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
  const { signOut, user } = useAuth();
  const { role } = useTenant();
  const notificationLastSeenKey = `tenantos_last_seen_notif_at:${user?.id ?? "anonymous"}`;
  const [signingOut, setSigningOut] = useState(false);
  const metadataFullName = user?.user_metadata?.["full_name"];
  const metadataFirstName = user?.user_metadata?.["first_name"];
  const metadataLastName = user?.user_metadata?.["last_name"];
  const profileName =
    (typeof metadataFullName === "string" && metadataFullName.trim()) ||
    [metadataFirstName, metadataLastName]
      .filter((part): part is string => typeof part === "string" && Boolean(part.trim()))
      .join(" ") ||
    user?.email?.split("@")[0] ||
    role;
  const profileInitials = profileName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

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
  const [sidebarExpanded, setSidebarExpanded] = useState(false);

  useEffect(() => {
    setSidebarExpanded(false);
  }, [path]);

  useEffect(() => {
    if (path === "/app/notifications") {
      setHasNewNotif(false);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(notificationLastSeenKey, new Date().toISOString());
      }
      return;
    }
    const checkNew = async () => {
      const [notificationResult, leaveResult] = await Promise.all([
        supabase
          .from("notifications")
          .select("created_at")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        role === "Organization Admin"
          ? supabase
              .from("leave_requests")
              .select("created_at, status")
              .ilike("status", "pending")
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
      ]);
      const lastSeen =
        typeof window !== "undefined" ? window.localStorage.getItem(notificationLastSeenKey) : null;
      const lastSeenMs = lastSeen ? new Date(lastSeen).getTime() : 0;
      const newAnnouncement =
        notificationResult.data?.created_at &&
        new Date(notificationResult.data.created_at).getTime() > lastSeenMs;
      const newLeaveRequest =
        leaveResult.data?.created_at &&
        new Date(leaveResult.data.created_at).getTime() > lastSeenMs;
      setHasNewNotif(Boolean(newAnnouncement || newLeaveRequest));
    };
    void checkNew();
  }, [path, role, notificationLastSeenKey]);
  if (role === "Employee" && (path === "/app" || path === "/app/")) {
    return <Outlet />;
  }
  const initials = role
    .split(" ")
    .map((w) => w[0])
    .join("");
  return (
    <div className="flex min-h-screen">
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
            {navByRole[role].map((n) => {
              const active =
                n.to === "/app"
                  ? path === "/app" || path === "/app/"
                  : path === n.to || path.startsWith(`${n.to}/`);
              return (
                <Link
                  key={n.to}
                  to={n.to as never}
                  aria-label={n.label}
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
                  <n.icon className="h-6 w-6 shrink-0 transition-transform duration-200 group-hover/nav-item:scale-110 group-hover/nav-item:-rotate-3 motion-reduce:transition-none" />
                  <span className="w-0 flex-none translate-x-[-6px] overflow-hidden whitespace-nowrap opacity-0 transition-[opacity,transform] duration-200 group-data-[expanded=true]:w-auto group-data-[expanded=true]:flex-1 group-data-[expanded=true]:translate-x-0 group-data-[expanded=true]:opacity-100">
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
                className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-[#e9e6ff] text-sm font-bold text-[#6558e8]"
              >
                {profileInitials || "A"}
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
        <header className="sticky top-0 z-10 flex items-center gap-4 border-b bg-background/90 px-6 py-3 backdrop-blur">
          {role !== "Super Admin" && (
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search employees, organizations…" className="bg-card pl-9" />
            </div>
          )}
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <ThemeToggle />
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setHasNewNotif(false);
                if (typeof window !== "undefined") {
                  window.localStorage.setItem(notificationLastSeenKey, new Date().toISOString());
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
            <div className="hidden items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm sm:flex">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {initials}
              </span>
              <span className="whitespace-nowrap font-medium">{role}</span>
            </div>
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
        <main className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
