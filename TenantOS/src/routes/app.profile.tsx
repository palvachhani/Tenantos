import { createFileRoute } from "@tanstack/react-router";
import { Building2, KeyRound, UserCog } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/app/profile")({
  head: () => ({ meta: [{ title: "Profile & Settings — TenantOS" }] }),
  component: Profile,
});

type OrgOption = {
  id: string;
  name: string;
  slug: string;
  industry: string;
  plan: string;
  status: string;
};

function Profile() {
  const { user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [orgs, setOrgs] = useState<OrgOption[]>([]);
  const [activeOrgId, setActiveOrgId] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [orgIndustry, setOrgIndustry] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingOrg, setSavingOrg] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(
      String(user.user_metadata?.full_name || user.user_metadata?.name || "")
    );

    const loadOrgs = async () => {
      const { data: mems } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id);

      const orgIds = (mems ?? []).map((m) => m.organization_id).filter(Boolean);
      if (orgIds.length === 0) return;

      const { data: orgData } = await supabase
        .from("organizations")
        .select("id, name, slug, industry, plan, status")
        .in("id", orgIds);

      const list: OrgOption[] = (orgData ?? []).map((o) => ({
        id: String(o.id),
        name: o.name || "",
        slug: o.slug || "",
        industry: o.industry || "",
        plan: o.plan || "Starter",
        status: o.status || "Active",
      }));
      setOrgs(list);

      const savedId =
        typeof window !== "undefined"
          ? window.localStorage.getItem("tenantos_active_org_id")
          : null;
      const current = list.find((o) => o.id === savedId) ?? list[0];
      if (current) {
        setActiveOrgId(current.id);
        setOrgName(current.name);
        setOrgSlug(current.slug);
        setOrgIndustry(current.industry);
      }
    };

    loadOrgs();
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const updates: { data?: { full_name: string }; password?: string } = {
        data: { full_name: fullName.trim() },
      };
      if (newPassword.trim()) {
        if (newPassword.trim().length < 6) {
          toast.error("Password must be at least 6 characters.");
          return;
        }
        updates.password = newPassword.trim();
      }
      const { error } = await supabase.auth.updateUser(updates);
      if (error) throw error;
      setNewPassword("");
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSwitchOrg = (id: string) => {
    setActiveOrgId(id);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("tenantos_active_org_id", id);
    }
    const found = orgs.find((o) => o.id === id);
    if (found) {
      setOrgName(found.name);
      setOrgSlug(found.slug);
      setOrgIndustry(found.industry);
      toast.success(`Switched to ${found.name}`);
    }
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || !orgName.trim()) return;
    try {
      setSavingOrg(true);
      const { error } = await supabase
        .from("organizations")
        .update({
          name: orgName.trim(),
          slug: orgSlug.trim() || null,
          industry: orgIndustry.trim() || null,
        })
        .eq("id", activeOrgId);
      if (error) throw error;
      setOrgs((prev) =>
        prev.map((o) =>
          o.id === activeOrgId
            ? { ...o, name: orgName.trim(), slug: orgSlug.trim(), industry: orgIndustry.trim() }
            : o
        )
      );
      toast.success("Organization details updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update organization.");
    } finally {
      setSavingOrg(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        sub="Manage your personal account, password, and organization details."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-xl border bg-card p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b pb-3">
            <UserCog className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Personal Profile</h2>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Email</label>
            <Input value={user?.email ?? ""} disabled />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Full Name</label>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium">
              <KeyRound className="h-3.5 w-3.5" /> New Password (optional)
            </label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
            />
          </div>
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save Profile"}
          </Button>
        </form>

        <form
          onSubmit={handleSaveOrg}
          className="space-y-4 rounded-xl border bg-card p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 border-b pb-3">
            <Building2 className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Organization Settings</h2>
          </div>
          {orgs.length > 1 && (
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Switch Organization
              </label>
              <select
                value={activeOrgId}
                onChange={(e) => handleSwitchOrg(e.target.value)}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.plan})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Company Name</label>
            <Input
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. Fellow Technology"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Slug / Workspace URL</label>
            <Input
              value={orgSlug}
              onChange={(e) => setOrgSlug(e.target.value)}
              placeholder="e.g. fellow-tech"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Industry</label>
            <Input
              value={orgIndustry}
              onChange={(e) => setOrgIndustry(e.target.value)}
              placeholder="e.g. Software & SaaS"
            />
          </div>
          <Button type="submit" disabled={savingOrg || !activeOrgId}>
            {savingOrg ? "Saving..." : "Save Organization"}
          </Button>
        </form>
      </div>
    </div>
  );
}
