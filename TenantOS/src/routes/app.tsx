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
import { Logo } from "@/components/tenant/Logo";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import { useTenant, type Role } from "@/lib/tenant-store";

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
  const { signOut } = useAuth();
  const { role } = useTenant();

  const [notifSeen, setNotifSeen] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("tenantos_notifications_seen") === "true";
  });

  const handleSignOut = async () => {
    await signOut();
    await navigate({ to: "/login" });
  };

  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (path === "/app/notifications" && !notifSeen) {
      setNotifSeen(true);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("tenantos_notifications_seen", "true");
      }
    }
  }, [path, notifSeen]);
  if (role === "Employee" && (path === "/app" || path === "/app/")) {
    return <Outlet />;
  }
  const initials = role.split(" ").map((w) => w[0]).join("");
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="border-b border-sidebar-border px-5 py-5"><Logo light /></div>
        <div className="mx-3 mt-4 rounded-lg bg-sidebar-accent px-3 py-2 text-xs">
          <p className="opacity-70">Tenant</p>
          <p className="font-medium text-sidebar-accent-foreground">{role === "Super Admin" ? "Platform (all tenants)" : "Fellow Technology"}</p>
        </div>
        <nav className="mt-4 flex-1 space-y-1 px-3">
          {navByRole[role].map((n) => {
            const active =
              n.to === "/app"
                ? path === "/app" || path === "/app/"
                : path === n.to || path.startsWith(`${n.to}/`);
            return (
              <Link key={n.to} to={n.to as never} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60"}`}>
                <n.icon className="h-4 w-4" />{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-sidebar-border p-3 text-sm">
          <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-sidebar-accent/60"><LogOut className="h-4 w-4" />Sign out</Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-4 border-b bg-background/90 px-6 py-3 backdrop-blur">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search employees, organizations…" className="bg-card pl-9" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setNotifSeen(true);
                if (typeof window !== "undefined") {
                  window.localStorage.setItem("tenantos_notifications_seen", "true");
                }
                navigate({ to: "/app/notifications" });
              }}
              className="relative rounded-lg p-2 hover:bg-muted"
            >
              <Bell className="h-5 w-5" />
              {!notifSeen && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-warning" />
              )}
            </button>
            <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">{initials}</span>
              <span className="font-medium">{role}</span>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
