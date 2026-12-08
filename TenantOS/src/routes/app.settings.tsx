import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ title: "Settings — TenantOS" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { role, activeOrganizationId, orgs, refresh } = useTenant();
  const [platformName, setPlatformName] = useState("TenantOS");
  const [supportEmail, setSupportEmail] = useState("support@tenantos.io");
  const [defaultPlan, setDefaultPlan] = useState("Trial");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [industry, setIndustry] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [savingOrganization, setSavingOrganization] = useState(false);

  useEffect(() => {
    const organization = orgs.find((item) => item.id === activeOrganizationId);
    if (!organization) return;
    setOrganizationName(organization.name);
    setIndustry(organization.industry);
    setAdminEmail(organization.email);
  }, [activeOrganizationId, orgs]);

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

  const saveOrganizationProfile = async () => {
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }

    try {
      setSavingOrganization(true);
      const { error } = await supabase
        .from("organizations")
        .update({
          name: organizationName.trim(),
          industry: industry.trim() || null,
          email: adminEmail.trim(),
        })
        .eq("id", activeOrganizationId);

      if (error) throw error;
      await refresh();
      toast.success("Organization profile saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save organization profile.");
    } finally {
      setSavingOrganization(false);
    }
  };

  return (
    <div className="space-y-10">
      {role !== "Super Admin" && (
        <OrganizationSection
          title="Organization Settings"
          description="Update your organization profile."
          action={savingOrganization ? "Saving…" : "Save changes"}
          onAction={saveOrganizationProfile}
        >
          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold">Organization profile</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm">
                Organization name
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  value={organizationName}
                  onChange={(event) => setOrganizationName(event.target.value)}
                  required
                />
              </label>
              <label className="text-sm">
                Industry
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  value={industry}
                  onChange={(event) => setIndustry(event.target.value)}
                />
              </label>
              <label className="text-sm">
                Admin email
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  type="email"
                  value={adminEmail}
                  onChange={(event) => setAdminEmail(event.target.value)}
                  required
                />
              </label>
            </div>
          </div>
        </OrganizationSection>
      )}

      {role === "Super Admin" && (
        <section>
          <h2 className="mb-1 text-xl font-semibold">System Settings</h2>
          <p className="mb-6 text-sm text-muted-foreground">
            Configure global platform defaults and operational controls.
          </p>

          <form
            onSubmit={handleSave}
            className="max-w-2xl space-y-6 rounded-xl border bg-card p-6 shadow-sm"
          >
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
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Saving…" : "Save Configuration"}
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
