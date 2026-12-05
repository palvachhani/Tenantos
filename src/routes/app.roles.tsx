import { createFileRoute } from "@tanstack/react-router";
import { Check, Minus } from "lucide-react";
import { PageHeader } from "@/components/tenant/StatusBadge";
import { ROLES } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/roles")({
  head: () => ({ meta: [{ title: "Roles & Permissions — TenantOS" }, { name: "description", content: "What each role can do in TenantOS." }, { property: "og:title", content: "Roles & Permissions — TenantOS" }, { property: "og:description", content: "What each role can do in TenantOS." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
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

function Roles() {
  return (
    <div>
      <PageHeader title="Roles & Permissions" sub="Role-based access control across every tenant." />
      <div className="grid gap-4 md:grid-cols-3">
        {ROLES.map((r, i) => (
          <div key={r.name} className="rounded-xl border bg-card p-5 shadow-sm">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${i === 0 ? "bg-primary/10 text-primary" : i === 1 ? "bg-success/15 text-success" : "bg-muted"}`}>Level {3 - i}</span>
            <p className="mt-3 text-lg font-semibold">{r.name}</p><p className="text-sm text-muted-foreground">{r.desc}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="px-5 py-4 font-medium">Permission</th>{ROLES.map((r) => <th key={r.name} className="px-5 py-4 text-center font-medium">{r.name}</th>)}</tr></thead>
          <tbody>{perms.map(([p, ...v]) => (
            <tr key={p} className="border-b last:border-0"><td className="px-5 py-3">{p}</td>{v.map((ok, i) => <td key={i} className="px-5 py-3 text-center">{ok ? <Check className="mx-auto h-4 w-4 text-success" /> : <Minus className="mx-auto h-4 w-4 text-muted-foreground" />}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
