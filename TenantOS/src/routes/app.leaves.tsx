import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/leaves")({ component: Leaves });

function Leaves() {
  const rows = [["Arjun Mehta","Annual Leave","Dec 12–14","3 days","Pending"],["Sara Khan","Sick Leave","Dec 10","1 day","Approved"],["Riya Shah","Casual Leave","Dec 15","1 day","Pending"],["David Chen","Annual Leave","Dec 20–27","6 days","Approved"]];
  return <OrganizationSection title="Leave Management" description="Review requests and track employee leave balances." action="Create leave policy">
    <div className="mb-6 grid gap-4 sm:grid-cols-3">{[["8","On leave today"],["5","Pending requests"],["42","Approved this month"]].map(([v,l]) => <div key={l} className="rounded-xl border bg-card p-5"><p className="text-2xl font-semibold">{v}</p><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>)}</div>
    <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">{["Employee","Leave type","Dates","Duration","Status"].map(h => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r[0]} className="border-b last:border-0"><td className="px-5 py-4 font-medium">{r[0]}</td>{r.slice(1).map((v,i) => <td key={i} className="px-5 py-4">{i === 3 ? <span className={`rounded-full px-2.5 py-1 text-xs ${v === "Approved" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>{v}</span> : v}</td>)}</tr>)}</tbody></table></div>
  </OrganizationSection>;
}
