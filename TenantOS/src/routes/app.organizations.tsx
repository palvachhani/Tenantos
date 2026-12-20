import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Search,
  Shield,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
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
import { fetchOrganizationLogoUrl } from "@/lib/org-logo";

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

interface OrgEmployeeRow {
  id: string;
  organization_id: string;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  name: string | null;
  email: string | null;
  department: string | null;
  title: string | null;
  status: string | null;
}

function Orgs() {
  const { role } = useTenant();
  const [orgs, setOrgs] = useState<OrgRow[]>([]);
  const [logoUrls, setLogoUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    if (orgs.length === 0) {
      setLogoUrls({});
      return;
    }
    void Promise.all(
      orgs.map(async (org) => [org.id, await fetchOrganizationLogoUrl(org.id)] as const),
    ).then((entries) => {
      if (!active) return;
      const next: Record<string, string> = {};
      for (const [id, url] of entries) {
        if (url) next[id] = url;
      }
      setLogoUrls(next);
    });
    return () => {
      active = false;
    };
  }, [orgs]);
  const [employees, setEmployees] = useState<OrgEmployeeRow[]>([]);
  const [employeesError, setEmployeesError] = useState<string | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [employeesExpanded, setEmployeesExpanded] = useState(false);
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
        const [organizationsResult, employeesResult] = await Promise.all([
          supabase
            .from("organizations")
            .select("id, name, slug, industry, status, plan, created_at")
            .order("created_at", { ascending: false }),
          supabase.from("employees").select("*"),
        ]);

        if (organizationsResult.error) throw organizationsResult.error;
        setOrgs(organizationsResult.data ?? []);

        if (employeesResult.error) {
          console.error("Failed to load organization employees:", employeesResult.error);
          setEmployees([]);
          setEmployeesError(employeesResult.error.message);
          toast.error("Organizations loaded, but employee records could not be loaded.");
        } else {
          setEmployees(
            (employeesResult.data ?? []).map((employee) => ({
              id: String(employee.id),
              organization_id: String(employee.organization_id ?? ""),
              first_name: employee.first_name ?? null,
              last_name: employee.last_name ?? null,
              full_name: employee.full_name ?? null,
              name: employee.name ?? null,
              email: employee.email ?? null,
              department: employee.department ?? null,
              title: employee.title ?? null,
              status: employee.status ?? null,
            })),
          );
          setEmployeesError(null);
        }
      } catch (err) {
        console.error("Failed to load organizations:", err);
        toast.error(err instanceof Error ? err.message : "Failed to load organizations.");
      } finally {
        setLoading(false);
      }
    };

    loadOrgs();
  }, [role]);

  if (role !== "Super Admin") {
    return <p className="text-muted-foreground">Only Super Admins can view all organizations.</p>;
  }

  const list = orgs.filter(
    (o) =>
      o.name.toLowerCase().includes(q.toLowerCase()) &&
      (status === "all" || (o.status ?? "Active") === status),
  );
  const selectedOrganization = orgs.find((organization) => organization.id === selectedOrgId);
  const organizationEmployees = employees.filter(
    (employee) => employee.organization_id === selectedOrganization?.id,
  );
  const openOrganization = (organizationId: string) => {
    setSelectedOrgId(organizationId);
    setEmployeesExpanded(false);
  };

  return (
    <div>
      {selectedOrganization ? (
        <>
          <button
            type="button"
            onClick={() => {
              setSelectedOrgId(null);
              setEmployeesExpanded(false);
            }}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            All organizations
          </button>
          <PageHeader
            title={selectedOrganization.name || "Untitled organization"}
            sub="Organization details and employees."
          />
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Slug", selectedOrganization.slug || "—"],
              ["Industry", selectedOrganization.industry || "—"],
              ["Plan", selectedOrganization.plan || "Starter"],
              ["Status", selectedOrganization.status || "Active"],
              [
                "Created",
                selectedOrganization.created_at
                  ? new Date(selectedOrganization.created_at).toLocaleDateString()
                  : "—",
              ],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border bg-card p-5 shadow-sm">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 font-medium">{value}</p>
              </div>
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
            <button
              type="button"
              aria-expanded={employeesExpanded}
              onClick={() => setEmployeesExpanded((expanded) => !expanded)}
              className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-muted/40"
            >
              <span className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Users className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">Employees</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    View employees in this organization
                  </span>
                </span>
              </span>
              {employeesExpanded ? (
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              )}
            </button>
            {employeesExpanded && (
              <div className="border-t">
                <div className="border-b bg-muted/20 px-5 py-4">
                  <p className="text-sm text-muted-foreground">Total employees</p>
                  <p className="mt-1 text-2xl font-semibold">
                    {employeesError ? "—" : organizationEmployees.length}
                  </p>
                </div>
                {employeesError ? (
                  <p role="alert" className="p-5 text-sm text-destructive">
                    Unable to load employees: {employeesError}
                  </p>
                ) : organizationEmployees.length === 0 ? (
                  <p className="p-5 text-sm text-muted-foreground">
                    No employees are registered in this organization.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b text-xs uppercase tracking-wide text-muted-foreground">
                        <tr>
                          {["Employee", "Department", "Title", "Status"].map((heading) => (
                            <th key={heading} className="px-5 py-3 font-medium">
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {organizationEmployees.map((employee) => {
                          const employeeName =
                            [employee.first_name, employee.last_name].filter(Boolean).join(" ") ||
                            employee.full_name ||
                            employee.name ||
                            "Unnamed employee";
                          const normalizedStatus = employee.status?.toLowerCase();
                          const statusLabel =
                            normalizedStatus === "suspended"
                              ? "Suspended"
                              : normalizedStatus === "invited"
                                ? "Invited"
                                : "Active";

                          return (
                            <tr key={employee.id}>
                              <td className="px-5 py-3">
                                <p className="font-medium">{employeeName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {employee.email || "—"}
                                </p>
                              </td>
                              <td className="px-5 py-3">{employee.department || "—"}</td>
                              <td className="px-5 py-3">{employee.title || "—"}</td>
                              <td className="px-5 py-3">
                                <StatusBadge status={statusLabel} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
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
                  {["Organization", "Slug", "Plan", "Status", "Created"].map((heading) => (
                    <th key={heading} className="px-5 py-4 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                      Loading organizations…
                    </td>
                  </tr>
                ) : list.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">
                      No organizations found.
                    </td>
                  </tr>
                ) : (
                  list.map((organization) => (
                    <tr
                      key={organization.id}
                      onClick={() => openOrganization(organization.id)}
                      className="cursor-pointer border-b last:border-0 hover:bg-muted/40"
                    >
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            openOrganization(organization.id);
                          }}
                          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                        >
                          {logoUrls[organization.id] ? (
                            <img
                              src={logoUrls[organization.id]}
                              alt={`${organization.name || "Organization"} logo`}
                              className="h-10 w-auto min-w-10 max-w-[120px] shrink-0 rounded-lg border bg-card object-contain p-0.5"
                            />
                          ) : (
                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">
                              {(organization.name || "Untitled")
                                .split(" ")
                                .map((word) => word[0])
                                .join("")
                                .slice(0, 2)}
                            </span>
                          )}
                          <span>
                            <span className="block font-medium">
                              {organization.name || "Untitled"}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {organization.industry || "—"}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {organization.slug || "—"}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-muted px-3 py-1 text-xs">
                          {organization.plan || "Starter"}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge
                          status={
                            (organization.status as
                              "Active" | "Trial" | "Past Due" | "Suspended") || "Active"
                          }
                        />
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {organization.created_at
                          ? new Date(organization.created_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}