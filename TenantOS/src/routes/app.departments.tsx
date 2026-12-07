import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/departments")({ component: Departments });

const departments = [
  ["Engineering", "82", "Priya Desai", "12 open roles"],
  ["Sales", "48", "Marcus Lee", "5 open roles"],
  ["Marketing", "31", "Emma Wilson", "3 open roles"],
  ["Human Resources", "24", "Anika Rao", "2 open roles"],
  ["Finance", "29", "David Chen", "1 open role"],
  ["Operations", "34", "Mia Thomas", "No open roles"],
];

function Departments() {
  return <OrganizationSection title="Departments" description="Manage organization structure and department heads." action="Add department">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {departments.map(([name, count, head, roles]) => (
        <section key={name} className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between"><div><h2 className="font-semibold">{name}</h2><p className="mt-1 text-sm text-muted-foreground">Department head: {head}</p></div><span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">{count}</span></div>
          <div className="mt-5 border-t pt-4 text-sm"><span className="text-muted-foreground">Recruitment:</span> <strong className="ml-1">{roles}</strong></div>
        </section>
      ))}
    </div>
  </OrganizationSection>;
}
