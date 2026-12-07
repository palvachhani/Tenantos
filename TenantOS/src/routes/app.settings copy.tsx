import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/settings copy")({
  head: () => ({ meta: [{ title: "System Settings — TenantOS" }] }),
  component: SystemSettingsPage,
});

function SystemSettingsPage() {
  const { role } = useTenant();
  const [platformName, setPlatformName] = useState("TenantOS");
  const [supportEmail, setSupportEmail] = useState("support@tenantos.io");
  const [defaultPlan, setDefaultPlan] = useState("Trial");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (role !== "Super Admin") return;

    const load = async () => {
      const { data } = await supabase
        .from("system_settings")
        .select("platform_name, support_email, default_plan, maintenance_mode")
        .eq("id", 1)
        .maybeSingle();

      if (data) {
        if (data.platform_name) setPlatformName(data.platform_name);
        if (data.support_email) setSupportEmail(data.support_email);
        if (data.default_plan) setDefaultPlan(data.default_plan);
        setMaintenanceMode(Boolean(data.maintenance_mode));
      }
    };

    load();
  }, [role]);

  if (role !== "Super Admin") {
    return <PageHeader title="System Settings" sub="Super Admin access required." />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { error } = await supabase.from("system_settings").upsert({
        id: 1,
        platform_name: platformName,
        support_email: supportEmail,
        default_plan: defaultPlan,
        maintenance_mode: maintenanceMode,
      });

      if (error) throw error;
      toast.success("Platform settings saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="System Settings"
        sub="Configure global platform defaults and operational controls."
      />

      <form onSubmit={handleSave} className="max-w-2xl space-y-6 rounded-xl border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <Label htmlFor="platformName">Platform Name</Label>
          <Input
            id="platformName"
            value={platformName}
            onChange={(e) => setPlatformName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="supportEmail">Global Support Email</Label>
          <Input
            id="supportEmail"
            type="email"
            value={supportEmail}
            onChange={(e) => setSupportEmail(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="defaultPlan">Default New Tenant Plan</Label>
          <Input
            id="defaultPlan"
            value={defaultPlan}
            onChange={(e) => setDefaultPlan(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between rounded-lg border p-4">
          <div>
            <p className="text-sm font-medium">Maintenance Mode</p>
            <p className="text-xs text-muted-foreground">
              Temporarily restrict non-admin logins during upgrades.
            </p>
          </div>
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="h-4 w-4 accent-primary"
          />
        </div>

        <Button type="submit" disabled={saving}>
          <Save className="mr-2 h-4 w-4" /> {saving ? "Saving…" : "Save Configuration"}
        </Button>
      </form>
    </div>
  );
}
