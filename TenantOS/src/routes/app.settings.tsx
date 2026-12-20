import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent } from "react";
import { Building2, Camera, LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/tenant/ThemeToggle";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/lib/supabase";
import { SUPPORT_EMAIL_LIST } from "@/lib/support-contacts";
import { useTenant } from "@/lib/tenant-store";
import { fetchOrganizationLogoUrl, uploadOrganizationLogo } from "@/lib/org-logo";
import {
  ORGANIZATION_COUNTRIES,
  ORGANIZATION_TEAM_SIZES,
  ORGANIZATION_TIMEZONES,
  saveExtendedOrganizationDetails,
  slugifyOrganizationName,
} from "@/lib/organization-details";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [{ title: "Settings — TenantOS" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { role, activeOrganizationId, orgs, refresh } = useTenant();
  const [platformName, setPlatformName] = useState("TenantOS");
  const [supportEmail, setSupportEmail] = useState(SUPPORT_EMAIL_LIST);
  const [defaultPlan, setDefaultPlan] = useState("Trial");
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [organizationName, setOrganizationName] = useState("");
  const [slug, setSlug] = useState("");
  const [industry, setIndustry] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [orgPhone, setOrgPhone] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [country, setCountry] = useState("");
  const [timezone, setTimezone] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [taxId, setTaxId] = useState("");
  const [savingOrganization, setSavingOrganization] = useState(false);
  const [initializedOrganizationId, setInitializedOrganizationId] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoUrl, setLogoUrl] = useState("");

  useEffect(() => {
    let active = true;
    if (!activeOrganizationId) {
      setLogoUrl("");
      return;
    }
    void fetchOrganizationLogoUrl(activeOrganizationId).then((url) => {
      if (active) setLogoUrl(url);
    });
    return () => {
      active = false;
    };
  }, [activeOrganizationId]);

  const handleLogoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!activeOrganizationId) {
      toast.error("No active organization is selected.");
      return;
    }
    const extByType: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const ext = extByType[file.type];
    if (!ext) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Images must be 5 MB or smaller.");
      return;
    }
    setUploadingLogo(true);
    try {
      const { path, signedUrl } = await uploadOrganizationLogo(
        activeOrganizationId,
        file,
        ext,
      );
      await supabase.auth.updateUser({
        data: { company_logo_path: path },
      });
      setLogoUrl(signedUrl);
      toast.success("Company logo updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload company logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  useEffect(() => {
    const organization = orgs.find((item) => item.id === activeOrganizationId);
    if (!organization || initializedOrganizationId === organization.id) return;
    setOrganizationName(organization.name);
    setSlug(organization.slug);
    setIndustry(organization.industry);
    setOwnerName(organization.owner);
    setAdminEmail(organization.email);
    setOrgPhone(organization.phone);
    setTeamSize(organization.teamSize);
    setCountry(organization.country);
    setTimezone(organization.timezone);
    setWebsite(organization.website);
    setAddress(organization.address);
    setTaxId(organization.taxId);
    setInitializedOrganizationId(organization.id);
  }, [activeOrganizationId, initializedOrganizationId, orgs]);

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

    if (!organizationName.trim() || !adminEmail.trim()) {
      toast.error("Organization name and admin email are required.");
      return;
    }

    try {
      setSavingOrganization(true);
      const { error } = await supabase
        .from("organizations")
        .update({
          name: organizationName.trim(),
          slug: slugifyOrganizationName(slug || organizationName) || null,
          industry: industry.trim() || null,
          owner: ownerName.trim() || null,
          email: adminEmail.trim(),
        })
        .eq("id", activeOrganizationId);

      if (error) throw error;

      await saveExtendedOrganizationDetails(activeOrganizationId, {
        teamSize,
        phone: orgPhone,
        website,
        country,
        timezone,
        address,
        taxId,
      });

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
      <section>
        <h2 className="mb-1 text-xl font-semibold">Appearance</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Choose the color theme for your dashboard.
        </p>
        <div className="flex max-w-2xl items-center justify-between rounded-xl border bg-card p-4">
          <div>
            <p className="text-sm font-medium">Color theme</p>
            <p className="text-xs text-muted-foreground">
              Switch between light and dark mode.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </section>

      {role !== "Super Admin" && (
        <OrganizationSection
          title="Organization Settings"
          description="Update your organization profile."
          action={savingOrganization ? "Saving…" : "Save changes"}
          onAction={saveOrganizationProfile}
        >
          <div className="rounded-xl border bg-card p-6">
            <h2 className="text-lg font-semibold">Organization profile</h2>
            <div className="mt-5 flex items-center gap-4 rounded-lg border border-dashed p-4">
              <div className="relative grid h-20 min-w-20 max-w-[200px] shrink-0 place-items-center overflow-hidden rounded-lg border bg-muted/40 p-1">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt="Company logo"
                    className="h-full w-auto max-w-full object-contain"
                  />
                ) : (
                  <Building2 className="h-7 w-7 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="org-company-logo-upload">Company Logo</Label>
                <p className="text-xs text-muted-foreground">
                  Displayed on your dashboard header, employee dashboards, and Super Admin organizations page. JPG, PNG, or WebP (max 5 MB).
                </p>
                <label
                  htmlFor="org-company-logo-upload"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted"
                >
                  {uploadingLogo ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                  {uploadingLogo ? "Uploading…" : logoUrl ? "Change Logo" : "Upload Logo"}
                </label>
                <input
                  id="org-company-logo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={uploadingLogo}
                  onChange={(e) => void handleLogoChange(e)}
                />
              </div>
            </div>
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
                Workspace slug
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  value={slug}
                  onChange={(event) =>
                    setSlug(slugifyOrganizationName(event.target.value))
                  }
                  placeholder="company-slug"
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
                Owner / Primary Admin
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  value={ownerName}
                  onChange={(event) => setOwnerName(event.target.value)}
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
              <label className="text-sm">
                Organization phone
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  type="tel"
                  value={orgPhone}
                  onChange={(event) => setOrgPhone(event.target.value)}
                  placeholder="+91 98765 43210"
                />
              </label>
              <label className="text-sm">
                Team size
                <Select
                  value={teamSize}
                  onValueChange={setTeamSize}
                >
                  <SelectTrigger className="mt-2 w-full rounded-lg bg-background">
                    <SelectValue placeholder="Select team size" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORGANIZATION_TEAM_SIZES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="text-sm">
                Country / Region
                <Select
                  value={country}
                  onValueChange={setCountry}
                >
                  <SelectTrigger className="mt-2 w-full rounded-lg bg-background">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORGANIZATION_COUNTRIES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="text-sm">
                Timezone
                <Select
                  value={timezone}
                  onValueChange={setTimezone}
                >
                  <SelectTrigger className="mt-2 w-full rounded-lg bg-background">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {ORGANIZATION_TIMEZONES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="text-sm">
                Company website
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  type="url"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                  placeholder="https://company.com"
                />
              </label>
              <label className="text-sm sm:col-span-2">
                Business address
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="123 Business Park, City, State"
                />
              </label>
              <label className="text-sm">
                GST / Tax Registration ID
                <input
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2"
                  value={taxId}
                  onChange={(event) => setTaxId(event.target.value)}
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
              <Label htmlFor="supportEmail">Global Support Emails</Label>
              <Input
                id="supportEmail"
                type="text"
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
