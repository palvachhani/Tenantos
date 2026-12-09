import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  FileText,
  FolderKanban,
  LifeBuoy,
  LayoutDashboard,
  Megaphone,
  Settings,
  Users,
  Wallet,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { TenantMark } from "@/components/tenant/TenantMark";
import { supabase } from "@/lib/supabase";

export type EmployeePageKey =
  | "dashboard"
  | "profile"
  | "tasks"
  | "projects"
  | "team"
  | "announcements"
  | "calendar"
  | "notifications"
  | "documents"
  | "support"
  | "settings"
  | "attendance"
  | "leave"
  | "salary";

const navigation: { id: EmployeePageKey; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: UserRound },
  { id: "tasks", label: "My Tasks", icon: ClipboardList },
  { id: "projects", label: "My Projects", icon: FolderKanban },
  { id: "team", label: "My Team", icon: Users },
  { id: "announcements", label: "Announcements", icon: Megaphone },
  { id: "calendar", label: "Calendar", icon: CalendarRange },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "support", label: "Help & Support", icon: LifeBuoy },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "attendance", label: "Attendance", icon: CalendarDays },
  { id: "leave", label: "Leave", icon: BriefcaseBusiness },
  { id: "salary", label: "Salary", icon: Wallet },
];

type EmployeeSidebarProps = {
  activePage: EmployeePageKey;
  onNavigate: (page: EmployeePageKey) => void;
  name: string;
  email: string;
};

export function EmployeeSidebar({
  activePage,
  onNavigate,
  name,
  email,
}: EmployeeSidebarProps) {
  const [hasNewNotif, setHasNewNotif] = useState(false);

  useEffect(() => {
    if (activePage === "notifications") {
      setHasNewNotif(false);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("tenantos_emp_last_seen_notif_at", new Date().toISOString());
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
          ? window.localStorage.getItem("tenantos_emp_last_seen_notif_at")
          : null;
      if (!lastSeen || new Date(data.created_at).getTime() > new Date(lastSeen).getTime()) {
        setHasNewNotif(true);
      }
    };
    checkNew();
  }, [activePage]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className="emp-sidebar">
      <Link
        className="emp-brand"
        to="/app"
        aria-label="TenantOS employee workspace"
      >
        <TenantMark className="h-16 w-20" />
        <span>TenantOS</span>
      </Link>

      <p className="emp-menu-title">WORKSPACE</p>
      <nav aria-label="Employee workspace">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`emp-menu-item${activePage === id ? " active" : ""}`}
            aria-current={activePage === id ? "page" : undefined}
            onClick={() => onNavigate(id)}
          >
            <Icon className="emp-menu-icon" size={18} aria-hidden="true" />
            <span className="flex-1 text-left">{label}</span>
            {id === "notifications" && hasNewNotif && (
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: "#f59e0b" }}
              />
            )}
          </button>
        ))}
      </nav>

      <div className="emp-sidebar-footer">
        <div className="emp-avatar" aria-hidden="true">
          {initials || "E"}
        </div>
        <div className="emp-sidebar-identity">
          <strong>{name}</strong>
          <small>{email || "Employee account"}</small>
        </div>
      </div>
    </aside>
  );
}
