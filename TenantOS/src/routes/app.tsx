import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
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
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/tenant/Logo";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app")({ component: AppLayout });

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutGrid, roles: ["Super Admin", "Organization Admin", "Employee"] },
  { to: "/app/organizations", label: "Organizations & Users", icon: Building2, roles: ["Super Admin"] },
  { to: "/app/analytics", label: "Usage Analytics", icon: Activity, roles: ["Super Admin"] },
  { to: "/app/audit-logs", label: "Audit Logs", icon: FileText, roles: ["Super Admin"] },
  { to: "/app/support", label: "Support", icon: LifeBuoy, roles: ["Super Admin"] },
  { to: "/app/settings", label: "System Settings", icon: Sliders, roles: ["Super Admin"] },
  { to: "/app/profile", label: "Profile & Settings", icon: UserCog, roles: ["Super Admin", "Organization Admin", "Employee"] },
  { to: "/app/employees", label: "Employees", icon: Users, roles: ["Organization Admin", "Employee"] },
  { to: "/app/members", label: "Members & Invites", icon: UserPlus, roles: ["Organization Admin"] },
  { to: "/app/roles", label: "Roles & Permissions", icon: ShieldCheck, roles: ["Organization Admin", "Employee"] },
] as const;

function AppLayout() {
  const { role } = useTenant();
  const path = useRouterState({ select: (s) => s.location.pathname });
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
          {nav.filter((n) => (n.roles as readonly string[]).includes(role)).map((n) => {
            const active = n.to === "/app" ? path === "/app" || path === "/app/" : path.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "hover:bg-sidebar-accent/60"}`}>
                <n.icon className="h-4 w-4" />{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 border-t border-sidebar-border p-3 text-sm">
          <span className="flex items-center gap-3 px-3 py-2 opacity-70"><Settings className="h-4 w-4" />Settings</span>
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
            <button aria-label="Notifications" className="relative rounded-lg p-2 hover:bg-muted"><Bell className="h-5 w-5" /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-warning" /></button>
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
