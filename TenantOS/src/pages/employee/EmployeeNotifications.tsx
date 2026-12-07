import { useState } from "react";
import { Bell, CalendarDays, CheckCheck, CircleCheck, FileText, MessageSquareText } from "lucide-react";
import { EmployeeDemoNotice } from "@/components/employee/EmployeeDemoNotice";

type NotificationItem = {
  id: number;
  title: string;
  detail: string;
  time: string;
  category: string;
  unread: boolean;
  icon: typeof Bell;
};

const initialNotifications: NotificationItem[] = [
  { id: 1, title: "New task assigned to you", detail: "Review onboarding flow · Employee experience", time: "15 minutes ago", category: "Tasks", unread: true, icon: CheckCheck },
  { id: 2, title: "Town hall this Friday", detail: "Quarterly company update at 3:00 PM.", time: "2 hours ago", category: "Company", unread: true, icon: MessageSquareText },
  { id: 3, title: "Your leave request is pending", detail: "Annual leave · Dec 19 – Dec 20", time: "Yesterday", category: "Leave", unread: false, icon: CalendarDays },
  { id: 4, title: "Employee handbook updated", detail: "A new version is available in Documents.", time: "Dec 1, 2026", category: "Documents", unread: false, icon: FileText },
];

export function EmployeeNotifications() {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [filter, setFilter] = useState<"All" | "Unread">("All");
  const unreadCount = notifications.filter((notification) => notification.unread).length;
  const visible = filter === "Unread" ? notifications.filter((notification) => notification.unread) : notifications;

  return (
    <>
      <div className="emp-page-heading">
        <div><h1>Notifications</h1><p>Stay updated on tasks, requests, and company news.</p></div>
        <button type="button" className="emp-outline-btn" disabled={unreadCount === 0} onClick={() => setNotifications((current) => current.map((item) => ({ ...item, unread: false })))}><CheckCheck size={16} /> Mark all read</button>
      </div>
      <EmployeeDemoNotice />

      <section className="emp-card emp-notifications-card">
        <div className="emp-notification-toolbar">
          <div className="emp-task-filters" role="group" aria-label="Filter notifications">
            {(["All", "Unread"] as const).map((value) => <button key={value} type="button" className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{value}{value === "Unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}</button>)}
          </div>
          <span className="emp-muted-line">{unreadCount} unread</span>
        </div>
        <div className="emp-notification-list">
          {visible.map((notification) => {
            const Icon = notification.icon;
            return (
              <article className={`emp-notification-row ${notification.unread ? "unread" : ""}`} key={notification.id}>
                <span className="emp-notification-icon"><Icon size={18} /></span>
                <div className="emp-notification-copy"><div><strong>{notification.title}</strong>{notification.unread && <span className="emp-unread-dot" />}</div><p>{notification.detail}</p><small>{notification.time} · {notification.category}</small></div>
                {notification.unread && <button className="emp-mark-read" type="button" onClick={() => setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, unread: false } : item))}>Mark read</button>}
              </article>
            );
          })}
          {visible.length === 0 && <div className="emp-no-results"><Bell size={22} /><strong>You’re all caught up</strong><span>No unread notifications.</span></div>}
        </div>
      </section>
    </>
  );
}
