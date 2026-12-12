import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCheck,
  FolderKanban,
  MessageSquareText,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { formatAnnouncementAudience } from "@/lib/announcement-audience";
import { fetchEmployeeAnnouncements } from "@/lib/employee-announcements";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

type NotificationItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
  category: string;
  unread: boolean;
  icon: typeof Bell;
};

export function EmployeeNotifications() {
  const { user } = useAuth();
  const { activeOrganizationId } = useTenant();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<"All" | "Unread">("All");

  useEffect(() => {
    const loadNotifications = async () => {
      const feed: NotificationItem[] = [];

      const notifData =
        user?.email && activeOrganizationId
          ? await fetchEmployeeAnnouncements(user.email, activeOrganizationId)
          : [];

      for (const n of notifData ?? []) {
        feed.push({
          id: `notif-${n.id}`,
          title: String(n.title || "Announcement"),
          detail: String(n.message || ""),
          time: n.created_at ? new Date(n.created_at).toLocaleDateString() : "Recent",
          category: formatAnnouncementAudience(n.audience),
          unread: !n.is_read,
          icon: MessageSquareText,
        });
      }

      if (user?.email && activeOrganizationId) {
        const { data: emp } = await supabase
          .from("employees")
          .select("id")
          .eq("email", user.email)
          .eq("organization_id", activeOrganizationId)
          .limit(1)
          .maybeSingle();

        if (emp?.id) {
          const [{ data: tasks }, { data: leaves }, { data: payroll }] = await Promise.all([
            supabase
              .from("employee_tasks")
              .select("id, title, project_id, priority, status, created_at")
              .eq("employee_id", emp.id)
              .order("created_at", { ascending: false }),
            supabase
              .from("leave_requests")
              .select("id, leave_type, status, start_date, end_date")
              .eq("employee_id", user.id),
            supabase.from("employee_payroll").select("id, status").eq("employee_id", emp.id),
          ]);

          const pIds = Array.from(new Set((tasks ?? []).map((t) => t.project_id).filter(Boolean)));
          if (pIds.length > 0) {
            const { data: projData } = await supabase
              .from("projects")
              .select("id, name, status")
              .in("id", pIds);
            for (const p of projData ?? []) {
              feed.push({
                id: `proj-${p.id}`,
                title: `Project assigned: ${p.name || "Untitled"}`,
                detail: `Status: ${p.status || "Active"}`,
                time: "Active",
                category: "Projects",
                unread: true,
                icon: FolderKanban,
              });
            }
          }

          for (const t of tasks ?? []) {
            feed.push({
              id: `task-${t.id}`,
              title: `Task assigned: ${t.title || "Untitled"}`,
              detail: `Priority: ${t.priority || "Medium"} · Status: ${t.status || "Pending"}`,
              time: t.created_at ? new Date(t.created_at).toLocaleDateString() : "Recent",
              category: "Tasks",
              unread: String(t.status || "").toLowerCase() !== "done",
              icon: CheckCheck,
            });
          }

          for (const l of leaves ?? []) {
            const status = String(l.status || "Pending");
            feed.push({
              id: `leave-${l.id}`,
              title: `Leave request ${status.toLowerCase()}`,
              detail: `${l.leave_type || "Leave"}${
                l.start_date ? ` · ${new Date(l.start_date).toLocaleDateString()}` : ""
              }`,
              time: "Leave",
              category: "Leave",
              unread: true,
              icon: CalendarDays,
            });
          }

          const payDay =
            typeof window !== "undefined"
              ? Number(window.localStorage.getItem("tenantos_pay_day") || 1)
              : 1;
          const isPaid = (payroll ?? []).some(
            (p) => String(p.status || "").toLowerCase() === "paid",
          );
          if (typeof window !== "undefined" && window.localStorage.getItem("tenantos_pay_day")) {
            feed.push({
              id: "pay-day-schedule",
              title: `Monthly pay day: Day ${payDay}`,
              detail: `Organization admin set the monthly pay day to day ${payDay} of every month.`,
              time: "Schedule",
              category: "Payroll",
              unread: false,
              icon: CalendarDays,
            });
          }
          if (new Date().getDate() > payDay && !isPaid) {
            feed.push({
              id: "salary-delayed",
              title: "Salary payment delayed",
              detail: `Monthly pay day (${payDay}) has passed and your salary is still pending.`,
              time: "Today",
              category: "Payroll",
              unread: true,
              icon: AlertTriangle,
            });
          }
        }
      }

      const readIds = new Set<string>(
        typeof window !== "undefined"
          ? JSON.parse(window.localStorage.getItem("tenantos_emp_read_notifs") || "[]")
          : [],
      );
      setNotifications(
        feed.map((item) => (readIds.has(item.id) ? { ...item, unread: false } : item)),
      );
    };

    const refreshOnFocus = () => {
      void loadNotifications().catch((error) => {
        console.error("Failed to load employee notifications:", error);
      });
    };

    refreshOnFocus();
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [activeOrganizationId, user?.email, user?.id]);

  const unreadCount = notifications.filter((notification) => notification.unread).length;
  const visible =
    filter === "Unread"
      ? notifications.filter((notification) => notification.unread)
      : notifications;

  return (
    <>
      <div className="emp-page-heading">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated on projects, tasks, salary, leave requests, and announcements.</p>
        </div>
        <button
          type="button"
          className="emp-outline-btn"
          disabled={unreadCount === 0}
          onClick={() =>
            setNotifications((current) => {
              const next = current.map((item) => ({ ...item, unread: false }));
              if (typeof window !== "undefined") {
                window.localStorage.setItem(
                  "tenantos_emp_read_notifs",
                  JSON.stringify(next.map((i) => i.id)),
                );
              }
              return next;
            })
          }
        >
          <CheckCheck size={16} /> Mark all read
        </button>
      </div>

      <section className="emp-card emp-notifications-card">
        <div className="emp-notification-toolbar">
          <div className="emp-task-filters" role="group" aria-label="Filter notifications">
            {(["All", "Unread"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={filter === value ? "active" : ""}
                onClick={() => setFilter(value)}
              >
                {value}
                {value === "Unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
              </button>
            ))}
          </div>
          <span className="emp-muted-line">{unreadCount} unread</span>
        </div>
        <div className="emp-notification-list">
          {visible.map((notification) => {
            const Icon = notification.icon;
            return (
              <article
                className={`emp-notification-row ${notification.unread ? "unread" : ""}`}
                key={notification.id}
              >
                <span className="emp-notification-icon">
                  <Icon size={18} />
                </span>
                <div className="emp-notification-copy">
                  <div>
                    <strong>{notification.title}</strong>
                    {notification.unread && <span className="emp-unread-dot" />}
                  </div>
                  <p>{notification.detail}</p>
                  <small>
                    {notification.time} · {notification.category}
                  </small>
                </div>
                {notification.unread && (
                  <button
                    className="emp-mark-read"
                    type="button"
                    onClick={() =>
                      setNotifications((current) => {
                        const next = current.map((item) =>
                          item.id === notification.id ? { ...item, unread: false } : item,
                        );
                        if (typeof window !== "undefined") {
                          const existing: string[] = JSON.parse(
                            window.localStorage.getItem("tenantos_emp_read_notifs") || "[]",
                          );
                          if (!existing.includes(notification.id)) {
                            window.localStorage.setItem(
                              "tenantos_emp_read_notifs",
                              JSON.stringify([...existing, notification.id]),
                            );
                          }
                        }
                        return next;
                      })
                    }
                  >
                    Mark read
                  </button>
                )}
              </article>
            );
          })}
          {visible.length === 0 && (
            <div className="emp-no-results">
              <Bell size={22} />
              <strong>You’re all caught up</strong>
              <span>No unread notifications.</span>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
