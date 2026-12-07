import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, Shield, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, StatusBadge } from "@/components/tenant/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/users copy")({
  head: () => ({ meta: [{ title: "All Users — TenantOS" }] }),
  component: AllUsersPage,
});

interface PlatformUser {
  id: string;
  user_id: string;
  organization_id: string;
  role: string;
  status: string;
  created_at: string;
  organization_name?: string;
  display_name?: string;
}

function AllUsersPage() {
  const { role } = useTenant();
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  useEffect(() => {
    if (role !== "Super Admin") return;

    const load = async () => {
      try {
        setLoading(true);
        const { data: members, error } = await supabase
          .from("organization_members")
          .select("id, user_id, organization_id, role, status, created_at")
          .order("created_at", { ascending: false });

        if (error) throw error;

        const [{ data: orgs }, { data: empRows }] = await Promise.all([
          supabase.from("organizations").select("id, name"),
          supabase.from("employees").select("*"),
        ]);

        const orgMap = new Map((orgs ?? []).map((o) => [o.id, o.name]));
        const nameMap = new Map<string, string>();
        for (const emp of empRows ?? []) {
          const key = emp.user_id || emp.id;
          const label = emp.full_name || emp.name || emp.email;
          if (key && label) nameMap.set(key, label);
        }

        setUsers(
          (members ?? []).map((m) => ({
            ...m,
            organization_name: orgMap.get(m.organization_id) ?? m.organization_id,
            display_name: nameMap.get(m.user_id) ?? m.user_id,
          }))
        );
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load users.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [role]);

  const toggleStatus = async (u: PlatformUser) => {
    const nextStatus = u.status.toLowerCase() === "suspended" ? "active" : "suspended";
    const { error } = await supabase
      .from("organization_members")
      .update({ status: nextStatus })
      .eq("id", u.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    setUsers((prev) =>
      prev.map((item) => (item.id === u.id ? { ...item, status: nextStatus } : item))
    );
    toast.success(`User ${nextStatus === "active" ? "activated" : "suspended"}.`);
  };

  if (role !== "Super Admin") {
    return (
      <div>
        <PageHeader title="All Users" sub="Super Admin access required." />
      </div>
    );
  }

  const filtered = users.filter((u) => {
    const matchesQuery =
      !query ||
      (u.display_name ?? "").toLowerCase().includes(query.toLowerCase()) ||
      u.user_id.toLowerCase().includes(query.toLowerCase()) ||
      (u.organization_name ?? "").toLowerCase().includes(query.toLowerCase());
    const normalizedRole = u.role.toLowerCase();
    const isOrgAdmin =
      normalizedRole.includes("admin") || normalizedRole === "owner";
    const matchesRole =
      roleFilter === "all" ||
      (roleFilter === "admin" ? isOrgAdmin : !isOrgAdmin);
    return matchesQuery && matchesRole;
  });

  return (
    <div>
      <PageHeader
        title="All Users"
        sub="Manage all organization admins and employees across every tenant."
      />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or organization…"
            className="bg-card pl-9"
          />
        </div>
        <div className="flex gap-2">
          {["all", "admin", "employee"].map((r) => (
            <Button
              key={r}
              variant={roleFilter === r ? "default" : "outline"}
              size="sm"
              onClick={() => setRoleFilter(r)}
            >
              {r === "all" ? "All roles" : r === "admin" ? "Org Admins" : "Employees"}
            </Button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  Loading users…
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No users found.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={u.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{u.display_name}</td>
                  <td className="px-4 py-3 font-medium">{u.organization_name}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      <Shield className="h-3.5 w-3.5 text-primary" />
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={
                        u.status.toLowerCase() === "suspended"
                          ? "Suspended"
                          : u.status.toLowerCase() === "invited"
                            ? "Invited"
                            : "Active"
                      }
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus(u)}
                    >
                      {u.status.toLowerCase() === "suspended" ? (
                        <>
                          <UserCheck className="mr-1.5 h-3.5 w-3.5" /> Activate
                        </>
                      ) : (
                        <>
                          <UserX className="mr-1.5 h-3.5 w-3.5" /> Suspend
                        </>
                      )}
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
