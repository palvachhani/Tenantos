import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/payroll")({ component: Payroll });

function Payroll() {
  const rows = [["Engineering","82","₹24,18,000","Pending"],["Sales","48","₹16,42,000","Pending"],["Marketing","31","₹9,76,000","Ready"],["Human Resources","24","₹7,28,000","Ready"]];
  return <OrganizationSection title="Payroll" description="Process salaries, allowances and payroll summaries." action="Run payroll">
    <div className="mb-6 grid gap-4 sm:grid-cols-3">{[["₹58.2L","Total payroll"],["248","Employees"],["Dec 31","Pay date"]].map(([v,l]) => <div key={l} className="rounded-xl border bg-card p-5"><p className="text-2xl font-semibold">{v}</p><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>)}</div>
    <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">{["Department","Employees","Net salary","Status"].map(h => <th key={h} className="px-5 py-4">{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r[0]} className="border-b last:border-0"><td className="px-5 py-4 font-medium">{r[0]}</td>{r.slice(1).map((v,i) => <td key={i} className="px-5 py-4">{i === 2 ? <span className="rounded-full bg-warning/10 px-2.5 py-1 text-xs text-warning">{v}</span> : v}</td>)}</tr>)}</tbody></table></div>
  </OrganizationSection>;
}
