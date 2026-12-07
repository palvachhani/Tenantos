import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/profile copy")({
  head: () => ({ meta: [{ title: "Profile & Settings — TenantOS" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const { role } = useTenant();
  const [displayName, setDisplayName] = useState(
    user?.user_metadata?.["full_name"] || "Super Admin"
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { error } = await supabase.auth.updateUser({
        data: { full_name: displayName.trim() },
      });
      if (error) throw error;
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile & Settings"
        sub="Manage your personal account details and preferences."
      />

      <form onSubmit={handleSave} className="max-w-xl space-y-5 rounded-xl border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <Label>Email</Label>
          <Input value={user?.email || ""} disabled />
        </div>

        <div className="space-y-2">
          <Label>Role</Label>
          <Input value={role} disabled />
        </div>

        <div className="space-y-2">
          <Label htmlFor="displayName">Display Name</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>

        <Button type="submit" disabled={saving}>
          <Save className="mr-2 h-4 w-4" /> {saving ? "Saving…" : "Save Profile"}
        </Button>
      </form>
    </div>
  );
}
