<<<<<<< HEAD
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, CheckCircle2, Megaphone, Palmtree } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
=======
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, Megaphone, Palmtree } from "lucide-react";
import { useEffect, useState } from "react";
import { useTenant } from "@/lib/tenant-store";
>>>>>>> origin/member/pal
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildAnnouncementAudienceValue,
  formatAnnouncementAudience,
  type AnnouncementAudienceType,
} from "@/lib/announcement-audience";
import {
  createNotification,
<<<<<<< HEAD
  fetchProjects,
  fetchEmployeeNamesById,
=======
  fetchEmployeeNameMap,
>>>>>>> origin/member/pal
  fetchLeaveRequests,
  fetchNotifications,
  fetchPayroll,
} from "@/lib/org-api";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/notifications")({ component: Notifications });

type AlertItem = {
  id: string;
  kind: "leave" | "payroll" | "project" | "announcement" | "task";
  title: string;
  message: string;
  badge: string;
};

type AudienceOption = {
  id: string;
  name: string;
};

function Notifications() {
<<<<<<< HEAD
  const { activeOrganizationId } = useTenant();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
=======
  const { role, loading: tenantLoading } = useTenant();
>>>>>>> origin/member/pal
  const [items, setItems] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
<<<<<<< HEAD
  const [audienceType, setAudienceType] = useState<AnnouncementAudienceType | "">("");
  const [selectedTarget, setSelectedTarget] = useState("");
  const [departments, setDepartments] = useState<AudienceOption[]>([]);
  const [projects, setProjects] = useState<AudienceOption[]>([]);
=======
  const [audience, setAudience] = useState(
    role === "Super Admin" ? "Organizations" : "All Employees"
  );
>>>>>>> origin/member/pal
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadAudienceTargets = async () => {
      if (!activeOrganizationId) {
        setDepartments([]);
        setProjects([]);
        return;
      }

      try {
        const [{ data: departmentRows, error: departmentError }, projectRows] = await Promise.all([
          supabase.from("departments").select("id, name").order("name", { ascending: true }),
          fetchProjects(),
        ]);
        if (departmentError) throw departmentError;

        setDepartments(
          (departmentRows ?? [])
            .filter((department) => typeof department.name === "string" && department.name.trim())
            .map((department) => ({
              id: String(department.id),
              name: department.name.trim(),
            })),
        );
        setProjects(
          projectRows
            .filter((project) => project.id && project.name)
            .map((project) => ({ id: String(project.id), name: String(project.name) })),
        );
      } catch (error) {
        console.error("Failed to load announcement audience targets:", error);
        toast.error(
          error instanceof Error ? error.message : "Failed to load announcement targets.",
        );
      }
    };

    void loadAudienceTargets();
  }, [activeOrganizationId]);

  const loadAllNotifications = useCallback(async () => {
    try {
      setLoading(true);
<<<<<<< HEAD
      const [notifData, leaveData, projData, payData, empMap, empRes] = await Promise.all([
        fetchNotifications(),
        fetchLeaveRequests().catch((error) => {
          console.error("Failed to load leave notifications:", error);
          return [];
        }),
        fetchProjects().catch((error) => {
          console.error("Failed to load project notifications:", error);
          return [];
        }),
        fetchPayroll().catch((error) => {
          console.error("Failed to load payroll notifications:", error);
          return [];
        }),
        fetchEmployeeNamesById().catch((error) => {
          console.error("Failed to load employee names for notifications:", error);
          return new Map<string, string>();
        }),
        supabase.from("employees").select("id, first_name, last_name, email, department"),
      ]);
=======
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
>>>>>>> origin/member/pal

      const alerts: AlertItem[] = [];

      for (const n of notifData) {
        const isTaskCompletion = String(n.title || "").startsWith("Task completed:");
        alerts.push({
          id: `notif-${n.id}`,
          kind: isTaskCompletion ? "task" : "announcement",
          title: n.title || "Announcement",
          message: n.message || "",
          badge: isTaskCompletion ? "Task completion" : formatAnnouncementAudience(n.audience),
        });
      }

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
            .map((p) => String(p.employee_id || p.user_id || "")),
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
            title: diff < 0 ? `Project overdue — ${p.name}` : `Project due soon — ${p.name}`,
            message: `Due date: ${new Date(p.due_date).toLocaleDateString()}`,
            badge: diff < 0 ? "Overdue" : "Due soon",
          });
        }
      }

      setItems(alerts);
    } catch (err) {
      console.error("Failed to load notifications:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (pathname !== "/app/notifications") return;
    void loadAllNotifications();
  }, [loadAllNotifications, pathname]);

  useEffect(() => {
<<<<<<< HEAD
    const refreshOnFocus = () => {
      void loadAllNotifications();
    };

    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [loadAllNotifications]);
=======
    if (tenantLoading) return;
    loadAllNotifications();
  }, [role, tenantLoading]);
>>>>>>> origin/member/pal

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Enter an announcement title.");
      return;
    }
    if (!message.trim()) {
      toast.error("Enter an announcement message.");
      return;
    }
    if (!audienceType) {
      toast.error("Choose who should receive the announcement.");
      return;
    }
    if (!activeOrganizationId) {
      toast.error("No active organization was selected. Please sign in again.");
      return;
    }
    if ((audienceType === "department" || audienceType === "project") && !selectedTarget) {
      toast.error(`Select a ${audienceType} before sending the announcement.`);
      return;
    }

    const audience = buildAnnouncementAudienceValue(
      audienceType,
      activeOrganizationId,
      selectedTarget,
    );
    const audienceLabel =
      audienceType === "department"
        ? `department ${selectedTarget}`
        : audienceType === "project"
          ? `project ${projects.find((project) => project.id === selectedTarget)?.name ?? ""}`
          : audienceType === "managers"
            ? "managers"
            : "all employees";

    try {
      setSaving(true);
      await createNotification({
        title: title.trim(),
        message: message.trim(),
        audience,
      });
      toast.success(`Announcement sent to ${audienceLabel}.`);
      setTitle("");
      setMessage("");
      setAudienceType("");
      setSelectedTarget("");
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
    if (kind === "task") return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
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
              <Select
                value={audienceType}
                onValueChange={(value) => {
                  setAudienceType(value as AnnouncementAudienceType | "");
                  setSelectedTarget("");
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose an audience" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Employees</SelectItem>
                  <SelectItem value="managers">Managers</SelectItem>
                  <SelectItem value="department">Department</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(audienceType === "department" || audienceType === "project") && (
              <div>
                <label className="mb-1.5 block text-sm font-medium">Select {audienceType}</label>
                <Select
                  value={selectedTarget}
                  onValueChange={setSelectedTarget}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        audienceType === "department" ? "Choose a department" : "Choose a project"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {(audienceType === "department" ? departments : projects).map((target) => (
                      <SelectItem
                        key={target.id}
                        value={audienceType === "department" ? target.name : target.id}
                      >
                        {target.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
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
