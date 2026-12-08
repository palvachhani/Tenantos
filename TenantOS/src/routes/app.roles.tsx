import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { supabase } from "@/lib/supabase";
import { ROLES, useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/roles")({
  head: () => ({
    meta: [
      { title: "Roles & Permissions — TenantOS" },
      { name: "description", content: "What each role can do in TenantOS." },
    ],
  }),
  component: Roles,
});

const perms: [string, boolean, boolean, boolean][] = [
  ["Manage all organizations", true, false, false],
  ["Manage billing & plans", true, false, false],
  ["Add employees", true, true, false],
  ["Update & remove employees", true, true, false],
  ["Assign roles", true, true, false],
  ["Invite organization members", true, true, false],
  ["View employee directory", true, true, true],
  ["Access permitted features", true, true, true],
];

type MemberRoleRow = {
  id: string;
  name: string;
  email: string;
  role: string;
};

function Roles() {
  const { role: currentRole } = useTenant();
  const canAssign = currentRole === "Super Admin" || currentRole === "Organization Admin";
  const [members, setMembers] = useState<MemberRoleRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("employees")
        .select("id, first_name, last_name, email, role")
        .order("first_name", { ascending: true });
      if (error) throw error;
      setMembers(
        (data ?? []).map((e) => ({
          id: String(e.id),
          name:
            [e.first_name, e.last_name].filter(Boolean).join(" ").trim() ||
            e.email ||
            "Unnamed",
          email: e.email || "—",
          role: e.role || "Employee",
        }))
      );
    } catch (err) {
      console.error("Failed to load roles:", err);
      toast.error(err instanceof Error ? err.message : "Failed to load members.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const handleRoleChange = async (id: string, nextRole: string) => {
    const { error } = await supabase
      .from("employees")
      .update({ role: nextRole })
      .eq("id", id);
    if (error) {
      toast.error(error.message || "Failed to update role.");
      return;
    }
    toast.success(`Role updated to ${nextRole}.`);
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, role: nextRole } : m))
    );
  };

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        sub="Role-based access control across every tenant."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {ROLES.map((r, i) => (
          <div key={r.name} className="rounded-xl border bg-card p-5 shadow-sm">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                i === 0
                  ? "bg-primary/10 text-primary"
                  : i === 1
                    ? "bg-success/15 text-success"
                    : "bg-muted"
              }`}
            >
              Level {3 - i}
            </span>
            <p className="mt-3 text-lg font-semibold">{r.name}</p>
            <p className="text-sm text-muted-foreground">{r.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-5 py-4 font-medium">Permission</th>
              {ROLES.map((r) => (
                <th key={r.name} className="px-5 py-4 text-center font-medium">
                  {r.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {perms.map(([p, ...v]) => (
              <tr key={p} className="border-b last:border-0">
                <td className="px-5 py-3">{p}</td>
                {v.map((ok, i) => (
                  <td key={i} className="px-5 py-3 text-center">
                    {ok ? (
                      <Check className="mx-auto h-4 w-4 text-success" />
                    ) : (
                      <Minus className="mx-auto h-4 w-4 text-muted-foreground" />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border bg-card shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold">Assign Member Roles</h2>
          <p className="text-xs text-muted-foreground">
            Promote or update roles for employees in your organization.
          </p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-5 py-3 font-medium">Employee</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-5 py-6 text-center text-muted-foreground">
                  Loading members...
                </td>
              </tr>
            ) : members.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-5 py-6 text-center text-muted-foreground">
                  No employees found.
                </td>
              </tr>
            ) : (
              members.map((m) => (
                <tr key={m.id} className="border-b last:border-0">
                  <td className="px-5 py-3 font-medium">{m.name}</td>
                  <td className="px-5 py-3 text-muted-foreground">{m.email}</td>
                  <td className="px-5 py-3">
                    {canAssign ? (
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m.id, e.target.value)}
                        className="rounded-md border bg-background px-2.5 py-1 text-sm"
                      >
                        <option value="Employee">Employee</option>
                        <option value="Organization Admin">Organization Admin</option>
                      </select>
                    ) : (
                      <span>{m.role}</span>
                    )}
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
