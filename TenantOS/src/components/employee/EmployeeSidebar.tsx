import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Wallet,
  UserRound,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export type EmployeePageKey =
  | "dashboard"
  | "profile"
  | "attendance"
  | "tasks"
  | "leave"
  | "salary"
  | "documents"
  | "notifications";

const navigation: { id: EmployeePageKey; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "profile", label: "My Profile", icon: UserRound },
  { id: "attendance", label: "Attendance", icon: CalendarDays },
  { id: "tasks", label: "My Tasks", icon: ClipboardList },
  { id: "leave", label: "Leave", icon: BriefcaseBusiness },
  { id: "salary", label: "Salary", icon: Wallet },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "notifications", label: "Notifications", icon: Bell },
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
        <span className="emp-logo">T</span>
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
            <span>{label}</span>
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
