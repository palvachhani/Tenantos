import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/performance")({ component: Performance });

function Performance() {
  const rows = [["Arjun Mehta","Engineering","Q4 Review","4.6","Completed"],["Sara Khan","Marketing","Q4 Review","4.2","In progress"],["Riya Shah","Human Resources","Annual Review","—","Scheduled"],["David Chen","Finance","Q4 Review","4.8","Completed"]];
  return <OrganizationSection title="Performance" description="Run reviews, goals and performance evaluations." action="Start review cycle">
    <div className="mb-6 grid gap-4 sm:grid-cols-3">{[["86%","Cycle completion"],["4.4","Average rating"],["31","Goals at risk"]].map(([v,l]) => <div key={l} className="rounded-xl border bg-card p-5"><p className="text-2xl font-semibold">{v}</p><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>)}</div>
    <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">{["Employee","Department","Review","Rating","Status"].map(h => <th key={h} className="px-5 py-4">{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r[0]} className="border-b last:border-0"><td className="px-5 py-4 font-medium">{r[0]}</td>{r.slice(1).map((v,i) => <td key={i} className="px-5 py-4">{v}</td>)}</tr>)}</tbody></table></div>
  </OrganizationSection>;
}
