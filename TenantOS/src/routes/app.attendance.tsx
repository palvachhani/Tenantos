import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/attendance")({ component: Attendance });

function Attendance() {
  const rows = [
    ["Arjun Mehta", "Engineering", "09:02 AM", "06:04 PM", "Working"],
    ["Sara Khan", "Marketing", "08:58 AM", "—", "Working"],
    ["Riya Shah", "Human Resources", "09:18 AM", "05:55 PM", "Late"],
    ["David Chen", "Finance", "—", "—", "On leave"],
  ];
  return <OrganizationSection title="Attendance" description="Monitor daily attendance and working hours." action="Export report">
    <div className="mb-6 grid gap-4 sm:grid-cols-4">{[["232","Present"],["6","Late"],["8","On leave"],["2","Absent"]].map(([v,l]) => <div key={l} className="rounded-xl border bg-card p-5"><p className="text-2xl font-semibold">{v}</p><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>)}</div>
    <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full text-sm"><thead><tr className="border-b text-left text-xs uppercase text-muted-foreground">{["Employee","Department","Clock in","Clock out","Status"].map(h => <th key={h} className="px-5 py-4 font-medium">{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r[0]} className="border-b last:border-0"><td className="px-5 py-4 font-medium">{r[0]}</td>{r.slice(1).map((v,i) => <td key={i} className="px-5 py-4">{v}</td>)}</tr>)}</tbody></table></div>
  </OrganizationSection>;
}
