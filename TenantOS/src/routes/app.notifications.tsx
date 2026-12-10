import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, Megaphone, Palmtree } from "lucide-react";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-store";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  createNotification,
  fetchEmployeeNameMap,
  fetchLeaveRequests,
  fetchNotifications,
  fetchPayroll,
  fetchProjects,
} from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/notifications")({ component: Notifications });

type AlertItem = {
  id: string;
  kind: "leave" | "payroll" | "project" | "announcement";
  title: string;
  message: string;
  badge: string;
};

function Notifications() {
  const { role, loading: tenantLoading } = useTenant();
  const [items, setItems] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState(
    role === "Super Admin" ? "Organizations" : "All Employees"
  );
  const [saving, setSaving] = useState(false);

  const loadAllNotifications = async () => {
    try {
      setLoading(true);
      if (role === "Super Admin") {
        setItems([]);
        return;
      }

      const [notifData, leaveData, projData, payData, empMap, empRes] =
        await Promise.all([
          fetchNotifications().catch(() => []),
          fetchLeaveRequests().catch(() => []),
          fetchProjects().catch(() => []),
          fetchPayroll().catch(() => []),
          fetchEmployeeNameMap().catch(() => new Map<string, string>()),
          supabase.from("employees").select("id, first_name, last_name, email, department"),
        ]);

      const alerts: AlertItem[] = [];

      for (const r of leaveData) {
        if (String(r.status || "Pending").toLowerCase() === "pending") {
          const empKey = r.employee_id || r.user_id;
          const empName =
            (empKey && empMap.get(empKey)) || r.employee_name || empKey || "An employee";
          alerts.push({
            id: `leave-${r.id}`,
            kind: "leave",
            title: `Pending leave request — ${empName}`,
            message: `${r.leave_type || r.type || "Leave"} requested${
              r.start_date ? ` from ${new Date(r.start_date).toLocaleDateString()}` : ""
            }.`,
            badge: "Leave",
          });
        }
      }

      const payDay =
        typeof window !== "undefined"
          ? Number(window.localStorage.getItem("tenantos_pay_day") || 1)
          : 1;
      const today = new Date();
      if (today.getDate() > payDay) {
        const paidEmpIds = new Set(
          payData
            .filter((p) => String(p.status || "").toLowerCase() === "paid")
            .map((p) => String(p.employee_id || p.user_id || ""))
        );
        for (const emp of empRes.data ?? []) {
          if (!paidEmpIds.has(String(emp.id))) {
            const name =
              [emp.first_name, emp.last_name].filter(Boolean).join(" ").trim() ||
              emp.email ||
              "Employee";
            alerts.push({
              id: `pay-${emp.id}`,
              kind: "payroll",
              title: `Delayed payment — ${name}`,
              message: `Monthly pay day (${payDay}) has passed and salary is still unpaid (${emp.department || "General"}).`,
              badge: "Payroll",
            });
          }
        }
      }

      const nowMs = today.getTime();
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      for (const p of projData) {
        if (!p.due_date || String(p.status || "").toLowerCase() === "completed") continue;
        const dueMs = new Date(p.due_date).getTime();
        const diff = dueMs - nowMs;
        if (diff <= sevenDaysMs) {
          alerts.push({
            id: `proj-${p.id}`,
            kind: "project",
            title:
              diff < 0
                ? `Project overdue — ${p.name}`
                : `Project due soon — ${p.name}`,
            message: `Due date: ${new Date(p.due_date).toLocaleDateString()}`,
            badge: diff < 0 ? "Overdue" : "Due soon",
          });
        }
      }

      for (const n of notifData) {
        alerts.push({
          id: `notif-${n.id}`,
          kind: "announcement",
          title: n.title || "Announcement",
          message: n.message || "",
          badge: n.audience || "All",
        });
      }

      setItems(alerts);
    } catch (err) {
      console.error("Failed to load notifications:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tenantLoading) return;
    loadAllNotifications();
  }, [role, tenantLoading]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    try {
      setSaving(true);
      await createNotification({
        title: title.trim(),
        message: message.trim(),
        audience,
      });
      toast.success(`Announcement sent to ${audience}.`);
      setTitle("");
      setMessage("");
      setAudience("All Employees");
      setOpen(false);
      await loadAllNotifications();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send announcement.");
    } finally {
      setSaving(false);
    }
  };

  const renderIcon = (kind: AlertItem["kind"]) => {
    if (kind === "leave") return <Palmtree className="h-4 w-4 text-warning" />;
    if (kind === "payroll") return <AlertTriangle className="h-4 w-4 text-destructive" />;
    if (kind === "project") return <CalendarClock className="h-4 w-4 text-info" />;
    return <Megaphone className="h-4 w-4 text-primary" />;
  };

  return (
    <OrganizationSection
      title="Notifications"
      description="Live alerts for pending leaves, delayed payroll, upcoming project due dates, and announcements."
      action="Send announcement"
      onAction={() => setOpen(true)}
    >
      {loading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Loading notifications...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          All caught up! No pending leaves, delayed payments, or upcoming project deadlines.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-lg bg-muted p-2">{renderIcon(n.kind)}</div>
                  <div>
                    <h2 className="font-semibold">{n.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                  {n.badge}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send announcement</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Office closed Friday"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Message</label>
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your announcement..."
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Send to</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                <option value="All Employees">All Employees</option>
                <option value="Organization Admins">Organization Admins</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Sending..." : "Send"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </OrganizationSection>
  );
}
