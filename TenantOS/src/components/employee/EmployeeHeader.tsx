import { Bell, ChevronLeft } from "lucide-react";
import type { EmployeePageKey } from "./EmployeeSidebar";

const pageTitles: Record<EmployeePageKey, string> = {
  dashboard: "Dashboard",
  profile: "My Profile",
  tasks: "My Tasks",
  projects: "My Projects",
  team: "My Team",
  announcements: "Announcements",
  calendar: "Calendar",
  notifications: "Notifications",
  documents: "Documents",
  support: "Help & Support",
  settings: "Settings",
  attendance: "Attendance",
  leave: "Leave",
  salary: "Salary",
};

type EmployeeHeaderProps = {
  activePage: EmployeePageKey;
  name: string;
  onNavigate: (page: EmployeePageKey) => void;
};

export function EmployeeHeader({
  activePage,
  name,
  onNavigate,
}: EmployeeHeaderProps) {
  const date = new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <header className="emp-header">
      <div>
        <button
          type="button"
          className="emp-mobile-back"
          onClick={() => onNavigate("dashboard")}
          aria-label="Back to dashboard"
        >
          <ChevronLeft size={18} />
        </button>
        <h3>{pageTitles[activePage]}</h3>
        <p>{activePage === "dashboard" ? `Welcome back, ${name} · ${date}` : date}</p>
      </div>
      <div className="emp-header-right">
        <button
          type="button"
          className="emp-notification"
          aria-label="View notifications"
          onClick={() => onNavigate("notifications")}
        >
          <Bell size={18} />
        </button>
        <div className="emp-header-user">
          <strong>{name}</strong>
          <small>Employee</small>
        </div>
      </div>
    </header>
  );
}
