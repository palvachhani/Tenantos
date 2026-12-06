import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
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

function Orgs() {
  const { role } = useTenant();
  const [orgs, setOrgs] = useState<OrgRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    if (role !== "Super Admin") return;

    const loadOrgs = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("organizations")
          .select("id, name, slug, industry, status, plan, created_at")
          .order("created_at", { ascending: false });

        if (error) throw error;
        setOrgs(data ?? []);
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
              list.map((o) => (
                <tr
                  key={o.id}
                  className="border-b last:border-0 hover:bg-muted/40"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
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
                          {o.industry || "—"}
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
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
