import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Bell, ChevronLeft, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { fetchEmployeeAnnouncements } from "@/lib/employee-announcements";
import { fetchOrganizationLogoUrl } from "@/lib/org-logo";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";
import { rememberPreferredLoginRole, rememberPreferredOrganizationId } from "@/lib/tenant-store";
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
  leave: "Leave",
  salary: "Salary",
};

type EmployeeHeaderProps = {
  activePage: EmployeePageKey;
  name: string;
  onNavigate: (page: EmployeePageKey) => void;
};

export function EmployeeHeader({ activePage, name, onNavigate }: EmployeeHeaderProps) {
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { activeOrganizationId } = useTenant();
  const userId = user?.id;
  const [hasNewNotif, setHasNewNotif] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [companyLogoUrl, setCompanyLogoUrl] = useState("");

  useEffect(() => {
    let active = true;
    if (!activeOrganizationId) {
      setCompanyLogoUrl("");
      return;
    }
    void fetchOrganizationLogoUrl(activeOrganizationId).then((url) => {
      if (active) setCompanyLogoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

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
        <div className="flex items-center gap-3">
          {companyLogoUrl && (
            <img
              src={companyLogoUrl}
              alt="Company logo"
              className="h-11 w-auto max-w-[160px] shrink-0 rounded-md border bg-card object-contain p-1"
            />
          )}
          <h3>{pageTitles[activePage]}</h3>
        </div>
        <p>{activePage === "dashboard" ? `Welcome back, ${name} · ${date}` : date}</p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <button
          type="button"
          className="relative shrink-0 rounded-lg p-2 hover:bg-muted"
          aria-label="Notifications"
          onClick={() => {
            setHasNewNotif(false);
            if (typeof window !== "undefined") {
              window.localStorage.setItem(
                "tenantos_emp_last_seen_notif_at",
                new Date().toISOString(),
              );
            }
            onNavigate("notifications");
          }}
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
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
        </button>
      </div>
    </header>
  );
}
