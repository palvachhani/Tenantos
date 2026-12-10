import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Search, Shield, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader, StatusBadge } from "@/components/tenant/StatusBadge";
import { useTenant } from "@/lib/tenant-store";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/app/organizations")({
  head: () => ({
    meta: [
      { title: "Organizations — TenantOS" },
      {
        name: "description",
        content: "All tenants registered on the platform.",
      },
      { property: "og:title", content: "Organizations — TenantOS" },
      {
        property: "og:description",
        content: "All tenants registered on the platform.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Orgs,
});

type OrgRow = {
  id: string;
  name: string;
  slug?: string | null;
  industry?: string | null;
  status?: string | null;
  plan?: string | null;
  created_at?: string | null;
};

interface OrgMemberRow {
  id: string;
  user_id: string;
  organization_id: string;
  role: string;
  status: string;
  display_name: string;
}

function Orgs() {
  const { role } = useTenant();
  const [orgs, setOrgs] = useState<OrgRow[]>([]);
  const [members, setMembers] = useState<OrgMemberRow[]>([]);
  const [expandedOrgId, setExpandedOrgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("q") || ""
      : ""
  );
  const urlQuery = useRouterState({
    select: (s) => (s.location.search as Record<string, unknown>)?.["q"],
  });

  useEffect(() => {
    setQ(typeof urlQuery === "string" ? urlQuery : "");
  }, [urlQuery]);
  const [status, setStatus] = useState("all");

  useEffect(() => {
    if (role !== "Super Admin") return;

    const loadOrgs = async () => {
      try {
        setLoading(true);
        const [{ data, error }, { data: memData }, { data: empData }] =
          await Promise.all([
            supabase
              .from("organizations")
              .select("id, name, slug, industry, status, plan, created_at")
              .order("created_at", { ascending: false }),
            supabase
              .from("organization_members")
              .select("id, user_id, organization_id, role, status"),
            supabase.from("employees").select("*"),
          ]);

        if (error) throw error;
        setOrgs(data ?? []);

        const nameMap = new Map<string, string>();
        for (const emp of empData ?? []) {
          const key = emp.user_id || emp.id;
          const label = emp.full_name || emp.name || emp.email;
          if (key && label) nameMap.set(key, label);
        }

        setMembers(
          (memData ?? []).map((m) => ({
            ...m,
            display_name: nameMap.get(m.user_id) ?? m.user_id,
          }))
        );
      } catch (err) {
        console.error("Failed to load organizations:", err);
        toast.error(
          err instanceof Error ? err.message : "Failed to load organizations."
        );
      } finally {
        setLoading(false);
      }
    };

    loadOrgs();
  }, [role]);

  const toggleMemberStatus = async (m: OrgMemberRow) => {
    const nextStatus =
      m.status.toLowerCase() === "suspended" ? "active" : "suspended";
    const { error } = await supabase
      .from("organization_members")
      .update({ status: nextStatus })
      .eq("id", m.id);

    if (error) {
      toast.error(error.message);
      return;
    }

    setMembers((prev) =>
      prev.map((item) =>
        item.id === m.id ? { ...item, status: nextStatus } : item
      )
    );
    toast.success(
      `User ${nextStatus === "active" ? "activated" : "suspended"}.`
    );
  };

  if (role !== "Super Admin") {
    return (
      <p className="text-muted-foreground">
        Only Super Admins can view all organizations.
      </p>
    );
  }

  const list = orgs.filter(
    (o) =>
      o.name.toLowerCase().includes(q.toLowerCase()) &&
      (status === "all" || (o.status ?? "Active") === status)
  );

  return (
    <div>
      <PageHeader
        title="Organizations"
        sub="Manage all registered tenants and their subscriptions."
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search organizations…"
            className="bg-card pl-9"
          />
        </div>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-40 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {["Active", "Trial", "Past Due", "Suspended"].map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr className="border-b">
              {["Organization", "Slug", "Plan", "Status", "Created"].map(
                (h) => (
                  <th key={h} className="px-5 py-4 font-medium">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-8 text-center text-muted-foreground"
                >
                  Loading organizations…
                </td>
              </tr>
            ) : list.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-8 text-center text-muted-foreground"
                >
                  No organizations found.
                </td>
              </tr>
            ) : (
              list.map((o) => {
                const orgMembers = members.filter(
                  (m) => m.organization_id === o.id
                );
                const isExpanded = expandedOrgId === o.id;
                return (
                  <Fragment key={o.id}>
                    <tr
                      onClick={() =>
                        setExpandedOrgId(isExpanded ? null : o.id)
                      }
                      className="cursor-pointer border-b last:border-0 hover:bg-muted/40"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                            {o.name
                              .split(" ")
                              .map((w) => w[0])
                              .join("")
                              .slice(0, 2)}
                          </span>
                          <div>
                            <p className="font-medium">{o.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {o.industry || "—"} • {orgMembers.length} users
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {o.slug || "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-muted px-3 py-1 text-xs">
                          {o.plan || "Starter"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge
                          status={
                            (o.status as
                              | "Active"
                              | "Trial"
                              | "Past Due"
                              | "Suspended") || "Active"
                          }
                        />
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {o.created_at
                          ? new Date(o.created_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="border-b bg-muted/20">
                        <td colSpan={5} className="px-8 py-4">
                          {orgMembers.length === 0 ? (
                            <p className="text-xs text-muted-foreground">
                              No employees or admins in this organization yet.
                            </p>
                          ) : (
                            <table className="w-full text-left text-xs">
                              <thead className="border-b text-muted-foreground">
                                <tr>
                                  <th className="py-2">Name</th>
                                  <th className="py-2">Role</th>
                                  <th className="py-2">Status</th>
                                  <th className="py-2 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y">
                                {orgMembers.map((m) => (
                                  <tr key={m.id}>
                                    <td className="py-2 font-medium">
                                      {m.display_name}
                                    </td>
                                    <td className="py-2">
                                      <span className="inline-flex items-center gap-1">
                                        <Shield className="h-3 w-3 text-primary" />
                                        {m.role}
                                      </span>
                                    </td>
                                    <td className="py-2">
                                      <StatusBadge
                                        status={
                                          m.status.toLowerCase() === "suspended"
                                            ? "Suspended"
                                            : m.status.toLowerCase() === "invited"
                                              ? "Invited"
                                              : "Active"
                                        }
                                      />
                                    </td>
                                    <td className="py-2 text-right">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleMemberStatus(m);
                                        }}
                                        className="inline-flex items-center gap-1 rounded border bg-card px-2.5 py-1 hover:bg-muted"
                                      >
                                        {m.status.toLowerCase() === "suspended" ? (
                                          <>
                                            <UserCheck className="h-3 w-3" /> Activate
                                          </>
                                        ) : (
                                          <>
                                            <UserX className="h-3 w-3" /> Suspend
                                          </>
                                        )}
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
