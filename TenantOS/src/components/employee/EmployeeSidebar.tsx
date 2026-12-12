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
import { fetchEmployeeAnnouncements } from "@/lib/employee-announcements";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";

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
  photoUrl?: string | null;
};

export function EmployeeSidebar({ activePage, onNavigate, name, email, photoUrl }: EmployeeSidebarProps) {
  const [hasNewNotif, setHasNewNotif] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const { user } = useAuth();
  const { activeOrganizationId } = useTenant();
  const userId = user?.id;

  useEffect(() => {
    setSidebarExpanded(false);
  }, [activePage]);

  useEffect(() => {
    if (activePage === "notifications") {
      setHasNewNotif(false);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("tenantos_emp_last_seen_notif_at", new Date().toISOString());
      }
      return;
    }
    const checkNew = async () => {
      try {
        const [announcements, leaveResult] = await Promise.all([
          user?.email && activeOrganizationId
            ? fetchEmployeeAnnouncements(user.email, activeOrganizationId)
            : Promise.resolve([]),
          userId
            ? supabase
                .from("leave_requests")
                .select("created_at")
                .eq("employee_id", userId)
                .order("created_at", { ascending: false })
                .limit(1)
                .maybeSingle()
            : Promise.resolve({ data: null, error: null }),
        ]);
        const lastSeen =
          typeof window !== "undefined"
            ? window.localStorage.getItem("tenantos_emp_last_seen_notif_at")
            : null;
        const lastSeenMs = lastSeen ? new Date(lastSeen).getTime() : 0;
        const announcementCreatedAt = announcements[0]?.created_at;
        const newAnnouncement =
          announcementCreatedAt && new Date(announcementCreatedAt).getTime() > lastSeenMs;
        const newLeaveRequest =
          leaveResult.data?.created_at &&
          new Date(leaveResult.data.created_at).getTime() > lastSeenMs;
        setHasNewNotif(Boolean(newAnnouncement || newLeaveRequest));
      } catch (error) {
        console.error("Failed to check employee notification updates:", error);
      }
    };
    void checkNew();
  }, [activeOrganizationId, activePage, user?.email, userId]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      data-expanded={sidebarExpanded}
      className={`app-sidebar-shell emp-sidebar${sidebarExpanded ? " expanded" : ""}`}
      onMouseEnter={() => setSidebarExpanded(true)}
      onMouseLeave={() => setSidebarExpanded(false)}
      onFocusCapture={() => setSidebarExpanded(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
          setSidebarExpanded(false);
        }
      }}
    >
      <Link className="emp-brand" to="/app" aria-label="TenantOS employee workspace">
        <TenantMark className="h-10 w-10" />
        <span>TenantOS</span>
      </Link>

      <p className="emp-menu-title">WORKSPACE</p>
      <nav aria-label="Employee workspace">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            className={`app-sidebar-nav-item emp-menu-item${activePage === id ? " active" : ""}`}
            aria-current={activePage === id ? "page" : undefined}
            onClick={() => onNavigate(id)}
          >
            <Icon className="emp-menu-icon" size={24} aria-hidden="true" />
            <span className="emp-menu-label">{label}</span>
            {id === "notifications" && hasNewNotif && (
              <span className="emp-notification-dot" style={{ backgroundColor: "#f59e0b" }} />
            )}
          </button>
        ))}
      </nav>

      <button
        type="button"
        className="emp-sidebar-footer"
        aria-label="My Profile"
        title="My Profile"
        onClick={() => onNavigate("profile")}
      >
        <Avatar className="emp-avatar" aria-hidden="true">
          <AvatarImage src={photoUrl ?? undefined} alt="" className="object-cover" />
          <AvatarFallback className="bg-[#e9e6ff] text-[#6558e8]">{initials || "E"}</AvatarFallback>
        </Avatar>
        <div className="emp-sidebar-identity">
          <strong>{name}</strong>
          <small>{email || "Employee account"}</small>
        </div>
      </button>
    </aside>
  );
}
