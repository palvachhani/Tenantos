import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, StatusBadge } from "@/components/tenant/StatusBadge";
import { useTenant } from "@/lib/tenant-store";

export const Route = createFileRoute("/app/organizations")({
  head: () => ({ meta: [{ title: "Organizations — TenantOS" }, { name: "description", content: "All tenants registered on the platform." }, { property: "og:title", content: "Organizations — TenantOS" }, { property: "og:description", content: "All tenants registered on the platform." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Orgs,
});

function Orgs() {
  const { orgs, role } = useTenant();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  if (role !== "Super Admin") return <p className="text-muted-foreground">Only Super Admins can view all organizations.</p>;
  const list = orgs.filter((o) => o.name.toLowerCase().includes(q.toLowerCase()) && (status === "all" || o.status === status));
  return (
    <div>
      <PageHeader title="Organizations" sub="Manage all registered tenants and their subscriptions." />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search organizations…" className="bg-card pl-9" /></div>
        <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-40 bg-card"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Status</SelectItem>{["Active","Trial","Past Due","Suspended"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground"><tr className="border-b">{["Organization","Owner","Plan","Status","Members","MRR"].map((h) => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}</tr></thead>
          <tbody>{list.map((o) => (
            <tr key={o.id} className="border-b last:border-0 hover:bg-muted/40">
              <td className="px-5 py-3"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-xs font-semibold text-primary">{o.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span><div><p className="font-medium">{o.name}</p><p className="text-xs text-muted-foreground">{o.industry}</p></div></div></td>
              <td className="px-5 py-3"><p>{o.owner}</p><p className="text-xs text-muted-foreground">{o.email}</p></td>
              <td className="px-5 py-3"><span className="rounded-full bg-muted px-3 py-1 text-xs">{o.plan}</span></td>
              <td className="px-5 py-3"><StatusBadge status={o.status} /></td>
              <td className="px-5 py-3 text-muted-foreground">{o.members}</td>
              <td className="px-5 py-3 font-medium">${o.mrr}</td>
            </tr>))}</tbody>
        </table>
      </div>
    </div>
  );
}
