import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/notifications")({ component: Notifications });

type LeaveNotification = {
  id: string;
  leave_type: string;
  start_date: string;
  status: string;
  created_at: string;
};

const demoNotifications: LeaveNotification[] = [
  { id: "demo-notification-1", leave_type: "Annual leave", start_date: "2026-12-12", status: "Pending", created_at: "2026-12-08T08:30:00Z" },
  { id: "demo-notification-2", leave_type: "Sick leave", start_date: "2026-12-05", status: "Approved", created_at: "2026-12-04T10:15:00Z" },
  { id: "demo-notification-3", leave_type: "Casual leave", start_date: "2026-12-18", status: "Pending", created_at: "2026-12-03T13:45:00Z" },
];

function Notifications() {
  const { activeOrganizationId } = useTenant();
  const [items, setItems] = useState<LeaveNotification[]>([]);
  const [emailLeaveRequests, setEmailLeaveRequests] = useState(true);
  const [emailAttendanceAlerts, setEmailAttendanceAlerts] = useState(true);
  const [emailPayrollUpdates, setEmailPayrollUpdates] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      if (!activeOrganizationId) {
        setItems([]);
        setErrorMessage("No active organization is selected.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage(null);
      const [requestsResult, settingsResult] = await Promise.all([
        supabase
          .from("leave_requests")
          .select("id, leave_type, start_date, status, created_at")
          .eq("organization_id", activeOrganizationId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("organization_notification_settings")
          .select("email_leave_requests, email_attendance_alerts, email_payroll_updates")
          .eq("organization_id", activeOrganizationId)
          .maybeSingle(),
      ]);

      if (!active) return;
      if (requestsResult.error || settingsResult.error) {
        setErrorMessage(requestsResult.error?.message ?? settingsResult.error?.message ?? "Could not load notifications.");
      } else {
        setItems(requestsResult.data ?? []);
        if (settingsResult.data) {
          setEmailLeaveRequests(settingsResult.data.email_leave_requests);
          setEmailAttendanceAlerts(settingsResult.data.email_attendance_alerts);
          setEmailPayrollUpdates(settingsResult.data.email_payroll_updates);
        }
      }
      setLoading(false);
    }

    void loadNotifications();
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const demoPreview = !loading && items.length === 0;
  const displayedItems = demoPreview ? demoNotifications : items;

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("organization_notification_settings")
      .upsert(
        {
          organization_id: activeOrganizationId,
          email_leave_requests: emailLeaveRequests,
          email_attendance_alerts: emailAttendanceAlerts,
          email_payroll_updates: emailPayrollUpdates,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "organization_id" },
      );
    setSaving(false);

    if (error) {
      toast.error(`Could not save notification settings: ${error.message}`);
      return;
    }
    setSettingsOpen(false);
    toast.success("Notification settings saved.");
  }

  return (
    <>
      <OrganizationSection
        title="Notifications"
        description="Review organization leave activity and manage notification preferences."
        action="Notification settings"
        onAction={() => setSettingsOpen(true)}
      >
        {errorMessage && <p role="alert" className="mb-4 text-sm text-destructive">{errorMessage}</p>}
        <div className="overflow-hidden rounded-xl border bg-card">
          {loading ? (
            <p role="status" className="p-6 text-sm text-muted-foreground">Loading notifications…</p>
          ) : displayedItems.map((item, index) => (
            <div key={item.id} className={`flex gap-4 p-5 ${index ? "border-t" : ""}`}>
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
              <div className="flex-1">
                <p className="font-medium">Leave request {item.status.toLowerCase()}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.leave_type} · starts {item.start_date}</p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </OrganizationSection>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Notification settings</DialogTitle></DialogHeader>
          <form onSubmit={saveSettings} className="space-y-4">
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>Leave request email notifications</span>
              <input type="checkbox" checked={emailLeaveRequests} onChange={(event) => setEmailLeaveRequests(event.target.checked)} />
            </label>
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>Attendance alert emails</span>
              <input type="checkbox" checked={emailAttendanceAlerts} onChange={(event) => setEmailAttendanceAlerts(event.target.checked)} />
            </label>
            <label className="flex items-center justify-between gap-4 text-sm">
              <span>Payroll update emails</span>
              <input type="checkbox" checked={emailPayrollUpdates} onChange={(event) => setEmailPayrollUpdates(event.target.checked)} />
            </label>
            <Button type="submit" disabled={saving} className="w-full">{saving ? "Saving…" : "Save preferences"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
