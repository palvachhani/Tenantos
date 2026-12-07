import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/tasks")({ component: Tasks });

function Tasks() {
  const projects = [["Website redesign","In progress","68%","Mar 28"],["Mobile app launch","Planning","18%","Apr 18"],["CRM migration","In progress","44%","Apr 05"],["Hiring portal","Completed","100%","Dec 01"]];
  return <OrganizationSection title="Tasks & Projects" description="Track projects, deadlines and team progress." action="New project">
    <div className="grid gap-4 lg:grid-cols-2">{projects.map(([name,status,progress,date]) => <section key={name} className="rounded-xl border bg-card p-5"><div className="flex justify-between"><div><h2 className="font-semibold">{name}</h2><p className="mt-1 text-sm text-muted-foreground">Due {date}</p></div><span className="h-fit rounded-full bg-muted px-2.5 py-1 text-xs">{status}</span></div><div className="mt-5"><div className="mb-2 flex justify-between text-xs"><span>Progress</span><strong>{progress}</strong></div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width: progress}} /></div></div></section>)}</div>
  </OrganizationSection>;
}
