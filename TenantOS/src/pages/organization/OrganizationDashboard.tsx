import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ClipboardCheck,
  Megaphone,
  Palmtree,
  UserPlus,
  Users,
  WalletCards,
} from "lucide-react";
import { EmployeeAvatar } from "@/components/employee/EmployeeAvatar";
import {
  fetchEmployeeNamesById,
  fetchLeaveRequests,
  fetchPayroll,
  fetchProjects,
} from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";
import { useAuth } from "@/lib/auth-context";

type PendingLeaveRequest = {
  id: string;
  name: string;
  detail: string;
  createdAt: string | null;
};

type DashboardNotification = {
  id: string;
  title: string;
  message: string;
  audience: string;
  createdAt: string | null;
  kind: "leave" | "announcement";
};

export function OrganizationDashboard() {
  const { employees, loading: employeesLoading, error: employeesError } = useTenant();
  const { user } = useAuth();
  const notificationLastSeenKey = `tenantos_last_seen_notif_at:${user?.id ?? "anonymous"}`;
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [live, setLive] = useState({
    pendingLeaves: 0,
    completedProjects: 0,
    totalProjects: 0,
    payrollPaid: 0,
    payrollLeft: 0,
    isDelayed: false,
    openRoles: 0,
  });
  const [pendingLeaves, setPendingLeaves] = useState<PendingLeaveRequest[]>([]);
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0);
  const [leavesLoading, setLeavesLoading] = useState(true);
  const [leaveLoadError, setLeaveLoadError] = useState<string | null>(null);
  const [unreadLeaveNotifications, setUnreadLeaveNotifications] = useState<DashboardNotification[]>(
    [],
  );
  const [unreadNotifications, setUnreadNotifications] = useState<DashboardNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);

  useEffect(() => {
    const loadOverviewMetrics = async () => {
      setOverviewLoading(true);
      setOverviewError(null);
      try {
        const [leaves, projects, payroll, empRes, deptRes] = await Promise.all([
          fetchLeaveRequests(),
          fetchProjects(),
          fetchPayroll(),
          supabase.from("employees").select("id"),
          supabase.from("departments").select("open_roles"),
        ]);
        if (empRes.error) throw empRes.error;
        if (deptRes.error) throw deptRes.error;
        const pendingLeaveTotal = leaves.filter(
          (leave) => String(leave.status || "Pending").toLowerCase() === "pending",
        ).length;
        const completedProjects = projects.filter((project) =>
          ["completed", "done"].includes(String(project.status || "").toLowerCase()),
        ).length;
        const paidEmployees = new Set(
          payroll
            .filter((entry) => String(entry.status || "").toLowerCase() === "paid")
            .map((entry) => String(entry.employee_id || entry.user_id || "")),
        );
        const totalEmployees = (empRes.data ?? []).length;
        const payrollPaid = (empRes.data ?? []).filter((employee) =>
          paidEmployees.has(String(employee.id)),
        ).length;
        const payDay =
          typeof window !== "undefined"
            ? Number(window.localStorage.getItem("tenantos_pay_day") || 1)
            : 1;
        const openRoles = (deptRes.data ?? []).reduce(
          (sum, department) =>
            sum + (typeof department.open_roles === "number" ? department.open_roles : 0),
          0,
        );

        setLive({
          pendingLeaves: pendingLeaveTotal,
          completedProjects,
          totalProjects: projects.length,
          payrollPaid,
          payrollLeft: Math.max(0, totalEmployees - payrollPaid),
          isDelayed: new Date().getDate() > payDay,
          openRoles,
        });
      } catch (error) {
        console.error("Failed to load organization overview metrics:", error);
        setOverviewError("Unable to load dashboard metrics. Please refresh the page.");
      } finally {
        setOverviewLoading(false);
      }
    };

    void loadOverviewMetrics();
  }, []);

  useEffect(() => {
    const loadPendingLeaveRequests = async () => {
      setLeavesLoading(true);
      setLeaveLoadError(null);

      try {
        const [leaves, employeeNames] = await Promise.all([
          fetchLeaveRequests(),
          fetchEmployeeNamesById(),
        ]);
        const pending = leaves.filter(
          (leave) => String(leave.status || "Pending").toLowerCase() === "pending",
        );

        setPendingLeaveCount(pending.length);
        const pendingItems = pending.map((leave) => {
          const employeeRecordId = leave.employee_record_id;
          const name =
            (employeeRecordId && employeeNames.get(String(employeeRecordId))) ||
            leave.employee_name ||
            "Employee";
          const leaveType = leave.leave_type || leave.type || "Leave";
          const startDate = leave.start_date ? new Date(leave.start_date).toLocaleDateString() : "";
          const days = Number(leave.days);
          const duration =
            Number.isFinite(days) && days > 0 ? ` · ${days} day${days === 1 ? "" : "s"}` : "";

          return {
            id: String(leave.id),
            name,
            detail: `${leaveType}${startDate ? ` · ${startDate}` : ""}${duration}`,
            createdAt: leave.created_at ?? null,
          };
        });
        setPendingLeaves(pendingItems.slice(0, 5));

        const lastSeenAt = window.localStorage.getItem(notificationLastSeenKey);
        const lastSeenMs = lastSeenAt ? new Date(lastSeenAt).getTime() : 0;
        setUnreadLeaveNotifications(
          pendingItems
            .filter((leave) => leave.createdAt && new Date(leave.createdAt).getTime() > lastSeenMs)
            .slice(0, 5)
            .map((leave) => ({
              id: `leave-${leave.id}`,
              title: `Pending leave request — ${leave.name}`,
              message: `${leave.detail} requested.`,
              audience: "Leave",
              createdAt: leave.createdAt,
              kind: "leave",
            })),
        );
      } catch (error) {
        console.error("Failed to load pending leave requests:", error);
        setLeaveLoadError(
          "Unable to load pending leave requests. Check your organization access, then refresh.",
        );
      } finally {
        setLeavesLoading(false);
      }
    };

    const refreshOnFocus = () => {
      void loadPendingLeaveRequests();
    };

    refreshOnFocus();
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [notificationLastSeenKey]);

  useEffect(() => {
    const loadUnreadNotifications = async () => {
      setNotificationsLoading(true);
      setNotificationsError(null);

      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, message, audience, created_at, is_read")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load unread organization notifications:", error);
        setNotificationsError("Unable to load notifications. Please refresh.");
        setNotificationsLoading(false);
        return;
      }

      const lastSeenAt =
        typeof window !== "undefined" ? window.localStorage.getItem(notificationLastSeenKey) : null;
      const lastSeenMs = lastSeenAt ? new Date(lastSeenAt).getTime() : 0;
      setUnreadNotifications(
        (data ?? [])
          .filter(
            (notification) =>
              !notification.is_read &&
              (!notification.created_at ||
                new Date(notification.created_at).getTime() > lastSeenMs),
          )
          .slice(0, 5)
          .map((notification) => ({
            id: String(notification.id),
            title: notification.title || "New update",
            message: notification.message || "",
            audience: notification.audience || "Organization",
            createdAt: notification.created_at,
            kind: "announcement" as const,
          })),
      );
      setNotificationsLoading(false);
    };

    const refreshOnFocus = () => {
      void loadUnreadNotifications();
    };

    refreshOnFocus();
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [notificationLastSeenKey]);

  const invited = employees.filter((employee) => employee.status === "Invited").length;
  const dashboardNotifications = [...unreadLeaveNotifications, ...unreadNotifications]
    .sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Fellow Technology</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Organization Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here is what is happening across your organization today.
          </p>
        </div>
      </header>
      {(overviewError || employeesError) && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {overviewError || "Unable to load organization employees. Please refresh the page."}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          {
            label: "Total employees",
            value: employeesLoading ? "Loading…" : employeesError ? "—" : employees.length,
            change: employeesLoading ? "Loading organization data" : "Current organization total",
            icon: Users,
            tone: "text-primary",
          },
          {
            label: "Open roles",
            value: overviewLoading ? "Loading…" : overviewError ? "—" : live.openRoles,
            change: "Across departments",
            icon: UserPlus,
            tone: "text-info",
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <stat.icon className={`h-5 w-5 ${stat.tone}`} />
            </div>
            <p className="mt-3 text-3xl font-semibold">{stat.value}</p>
            <p className="mt-1 text-xs font-medium text-success">{stat.change}</p>
          </div>
        ))}
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Team members</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              A quick look at people in your organization.
            </p>
          </div>
          <Link
            to="/app/employees"
            className="shrink-0 text-sm font-medium text-primary hover:underline"
          >
            View all
          </Link>
        </div>
        {employeesLoading ? (
          <p role="status" className="py-4 text-sm text-muted-foreground">
            Loading team members…
          </p>
        ) : employeesError ? (
          <p role="alert" className="py-4 text-sm text-destructive">
            Unable to load team members. Please refresh the page.
          </p>
        ) : employees.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            Add employees to see your team here.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {employees.slice(0, 6).map((employee) => (
              <div
                key={employee.id}
                className="flex min-w-0 items-center gap-3 rounded-xl border bg-muted/20 p-3"
              >
                <EmployeeAvatar
                  name={`${employee.firstName} ${employee.lastName}`}
                  avatarPath={employee.avatarPath}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {employee.firstName} {employee.lastName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {employee.department || employee.title || "Team member"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          to="/app/leaves"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">New Leave Requests</span>
            <Palmtree className="h-4 w-4 text-warning" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {overviewLoading ? "Loading…" : overviewError ? "—" : live.pendingLeaves}
          </p>
          <p className="mt-1 text-xs text-primary">Review pending requests →</p>
        </Link>

        <Link
          to="/app/tasks"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Projects Completed</span>
            <ClipboardCheck className="h-4 w-4 text-success" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {overviewLoading
              ? "Loading…"
              : overviewError
                ? "—"
                : `${live.completedProjects} / ${live.totalProjects}`}
          </p>
          <p className="mt-1 text-xs text-primary">View projects &amp; tasks →</p>
        </Link>

        <Link
          to="/app/payroll"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Payroll Update</span>
            <WalletCards className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {overviewLoading
              ? "Loading…"
              : overviewError
                ? "—"
                : `${live.payrollPaid} Paid · ${live.payrollLeft} ${
                    live.isDelayed && live.payrollLeft > 0 ? "Delayed" : "Left"
                  }`}
          </p>
          <p className="mt-1 text-xs text-primary">Manage payroll →</p>
        </Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palmtree className="h-5 w-5 text-warning" />
              <h2 className="text-lg font-semibold">Pending leave requests</h2>
            </div>
            <span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs font-semibold text-warning">
              {leavesLoading ? "…" : leaveLoadError ? "—" : pendingLeaveCount}
            </span>
          </div>
          <Link
            to="/app/leaves"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View all requests <ArrowRight className="h-4 w-4" />
          </Link>
          {leaveLoadError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {leaveLoadError}
            </p>
          )}
          <div className="mt-4 space-y-1">
            {leavesLoading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Loading pending requests…
              </p>
            ) : leaveLoadError ? null : pendingLeaves.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No pending leave requests.
              </p>
            ) : (
              pendingLeaves.map((leave) => (
                <div
                  key={leave.id}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-muted/50"
                >
                  <div>
                    <p className="text-sm font-medium">{leave.name}</p>
                    <p className="text-xs text-muted-foreground">{leave.detail}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning">
                    Pending
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Unread notifications</h2>
            <Megaphone className="h-5 w-5 text-muted-foreground" />
          </div>
          {notificationsLoading ? (
            <p className="mt-4 py-6 text-center text-sm text-muted-foreground">
              Loading new updates…
            </p>
          ) : notificationsError ? (
            <p role="alert" className="mt-4 py-6 text-center text-sm text-destructive">
              {notificationsError}
            </p>
          ) : dashboardNotifications.length === 0 ? (
            <p className="mt-4 py-6 text-center text-sm text-muted-foreground">No new updates.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {dashboardNotifications.map((notification) => (
                <article key={notification.id} className="rounded-lg border bg-muted/20 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {notification.kind === "leave" && (
                          <Palmtree className="h-4 w-4 shrink-0 text-warning" />
                        )}
                        <h3 className="truncate text-sm font-semibold">{notification.title}</h3>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {notification.createdAt
                          ? new Date(notification.createdAt).toLocaleString()
                          : notification.audience}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      Unread
                    </span>
                  </div>
                </article>
              ))}
              <Link
                to="/app/notifications"
                className="inline-flex items-center gap-1 pt-1 text-sm font-medium text-primary hover:underline"
              >
                View all notifications <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      </div>
      {invited > 0 && (
        <p className="mt-4 text-xs text-muted-foreground">{invited} employee invitation pending.</p>
      )}
    </div>
  );
}
