import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ClipboardCheck,
  Megaphone,
  Palmtree,
  ShieldCheck,
  UserPlus,
  WalletCards,
} from "lucide-react";
import {
  fetchEmployeeNamesById,
  fetchLeaveRequests,
  fetchPayroll,
  fetchProjects,
  fetchTasks,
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

type ActivityRange = "7D" | "30D" | "90D";

function getProjectActivity(createdAtValues: string[], range: ActivityRange) {
  const days = range === "7D" ? 7 : range === "30D" ? 30 : 90;
  const bucketCount = range === "7D" ? 7 : range === "30D" ? 5 : 6;
  const dayInMs = 24 * 60 * 60 * 1000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - days + 1);

  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const bucketDate = new Date(start);
    bucketDate.setDate(start.getDate() + Math.floor((index * days) / bucketCount));
    return {
      label:
        range === "7D"
          ? bucketDate.toLocaleDateString(undefined, { weekday: "short" })
          : range === "30D"
            ? `Week ${index + 1}`
            : bucketDate.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      count: 0,
    };
  });

  for (const createdAt of createdAtValues) {
    const createdDate = new Date(createdAt);
    if (Number.isNaN(createdDate.getTime())) continue;
    const ageInDays = Math.floor((createdDate.getTime() - start.getTime()) / dayInMs);
    if (ageInDays < 0 || ageInDays >= days) continue;
    const bucketIndex = Math.min(bucketCount - 1, Math.floor((ageInDays / days) * bucketCount));
    const bucket = buckets[bucketIndex];
    if (bucket) bucket.count += 1;
  }

  return buckets;
}

export function OrganizationDashboard() {
  const { employees, loading: employeesLoading, error: employeesError } = useTenant();
  const { user } = useAuth();
  const notificationLastSeenKey = `tenantos_last_seen_notif_at:${user?.id ?? "anonymous"}`;
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [live, setLive] = useState({
    pendingLeaves: 0,
    completedTasks: 0,
    totalTasks: 0,
    totalProjects: 0,
    payrollPaid: 0,
    payrollLeft: 0,
    isDelayed: false,
    openRoles: 0,
  });
  const [projectCreatedAt, setProjectCreatedAt] = useState<string[]>([]);
  const [activityRange, setActivityRange] = useState<ActivityRange>("90D");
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
        const [leaves, projects, payroll, tasks, empRes, deptRes] = await Promise.all([
          fetchLeaveRequests(),
          fetchProjects(),
          fetchPayroll(),
          fetchTasks(),
          supabase.from("employees").select("id"),
          supabase.from("departments").select("open_roles"),
        ]);
        if (empRes.error) throw empRes.error;
        if (deptRes.error) throw deptRes.error;
        const pendingLeaveTotal = leaves.filter(
          (leave) => String(leave.status || "Pending").toLowerCase() === "pending",
        ).length;
        const completedTasks = tasks.filter((task) =>
          ["completed", "done"].includes(String(task.status || "").toLowerCase()),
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
          completedTasks,
          totalTasks: tasks.length,
          totalProjects: projects.length,
          payrollPaid,
          payrollLeft: Math.max(0, totalEmployees - payrollPaid),
          isDelayed: new Date().getDate() > payDay,
          openRoles,
        });
        setProjectCreatedAt(
          projects.flatMap((project) =>
            typeof project.created_at === "string" ? [project.created_at] : [],
          ),
        );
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
  const activeEmployees = employees.filter(
    (employee) => employee.status.toLowerCase() === "active",
  ).length;
  const projectActivity = useMemo(
    () => getProjectActivity(projectCreatedAt, activityRange),
    [activityRange, projectCreatedAt],
  );
  const maxActivity = Math.max(...projectActivity.map((bucket) => bucket.count), 1);
  const hasProjectActivity = projectActivity.some((bucket) => bucket.count > 0);
  const taskCompletionPercent =
    live.totalTasks > 0 ? Math.round((live.completedTasks / live.totalTasks) * 100) : null;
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
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {overviewError || "Unable to load organization employees. Please refresh the page."}
        </p>
      )}

      <section className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div>
            <h2 className="text-lg font-semibold">Organization Overview</h2>
            <p className="mt-1 text-sm text-muted-foreground">Live workspace · Your organization</p>
          </div>
          <div className="flex items-center gap-1 rounded-full border bg-background p-1">
            {(["7D", "30D", "90D"] as const).map((range) => (
              <button
                key={range}
                type="button"
                aria-pressed={activityRange === range}
                onClick={() => setActivityRange(range)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  activityRange === range ? "bg-muted text-foreground" : "text-muted-foreground"
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link
            to="/app/employees"
            className="rounded-xl border bg-background p-4 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-sm text-muted-foreground">Active Employees</span>
            <p className="mt-2 text-3xl font-semibold">
              {employeesLoading ? "Loading…" : employeesError ? "—" : activeEmployees}
            </p>
            <span className="mt-1 block text-xs text-muted-foreground">
              View employee directory
            </span>
          </Link>

          <Link
            to="/app/tasks"
            className="rounded-xl border bg-background p-4 transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">Tasks Completed</span>
              <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="mt-2 text-3xl font-semibold">
              {overviewLoading
                ? "Loading…"
                : overviewError
                  ? "—"
                  : taskCompletionPercent === null
                    ? "—"
                    : `${taskCompletionPercent}%`}
            </p>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Task completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={taskCompletionPercent ?? 0}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width]"
                style={{ width: `${taskCompletionPercent ?? 0}%` }}
              />
            </div>
            <span className="mt-1 block text-xs text-muted-foreground">
              {overviewLoading
                ? "Loading task data"
                : overviewError
                  ? "Task data unavailable"
                  : `${live.completedTasks} of ${live.totalTasks} tasks`}
            </span>
          </Link>

          <div
            data-dashboard-pointer-surface=""
            className="rounded-xl border bg-background p-4 transition-colors hover:border-primary/50 focus-within:border-primary/50"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4" />
              Tenant Isolation
            </div>
            <p className="mt-2 text-xl font-semibold">Organization-level</p>
            <span className="mt-1 block text-xs text-muted-foreground">
              Role-based workspace access
            </span>
          </div>
        </div>

        <div className="mt-4 rounded-xl border bg-background p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Project Activity</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Projects created in the selected period
              </p>
            </div>
            <span className="text-xs text-muted-foreground">
              {overviewLoading ? "Loading…" : `${live.totalProjects} total projects`}
            </span>
          </div>
          {overviewError ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              Project activity is unavailable. Please refresh the page.
            </p>
          ) : !overviewLoading && !hasProjectActivity ? (
            <p className="mt-4 flex h-36 items-center justify-center rounded-lg border border-dashed px-4 text-center text-sm text-muted-foreground">
              No projects were created during this period.
            </p>
          ) : (
            <div
              className="mt-4 flex h-40 items-end justify-between gap-2"
              role="img"
              aria-label={`Project activity for the last ${activityRange}`}
            >
              {projectActivity.map((bucket) => (
                <div
                  key={bucket.label}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${bucket.label}: ${bucket.count} project${bucket.count === 1 ? "" : "s"}`}
                >
                  <div className="flex h-full w-full items-end">
                    <div
                      className="w-full rounded-t-md bg-primary/70 transition-[height]"
                      style={{
                        height: hasProjectActivity
                          ? `${Math.max((bucket.count / maxActivity) * 100, bucket.count ? 8 : 0)}%`
                          : "0%",
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">{bucket.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <Link
          to="/app/departments"
          className="rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Open Roles</span>
            <UserPlus className="h-4 w-4 text-info" />
          </div>
          <p className="mt-2 text-2xl font-semibold">
            {overviewLoading ? "Loading…" : overviewError ? "—" : live.openRoles}
          </p>
          <p className="mt-1 text-xs text-primary">View departments →</p>
        </Link>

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
        <section className="rounded-xl border bg-card p-6 shadow-sm transition hover:border-primary/50">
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

        <section className="rounded-xl border bg-card p-6 shadow-sm transition hover:border-primary/50">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Unread notifications</h2>
            <Megaphone className="h-5 w-5 text-muted-foreground" />
          </div>
          <Link
            to="/app/notifications"
            className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            View all notifications <ArrowRight className="h-4 w-4" />
          </Link>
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
