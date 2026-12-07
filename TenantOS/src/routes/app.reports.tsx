import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/reports")({ component: Reports });

function Reports() {
  const reports = [["Headcount report","Updated today","People"],["Payroll summary","Updated Dec 1","Finance"],["Attendance trends","Updated yesterday","Operations"],["Recruitment pipeline","Updated 2 hours ago","Talent"],["Department costs","Updated Nov 28","Finance"],["Performance distribution","Updated Nov 25","People"]];
  return <OrganizationSection title="Reports & Analytics" description="Explore workforce insights and download organization reports." action="Create report">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{reports.map(([title,updated,category]) => <section key={title} className="rounded-xl border bg-card p-5"><span className="rounded-full bg-muted px-2.5 py-1 text-xs">{category}</span><h2 className="mt-4 font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{updated}</p><button className="mt-5 text-sm font-medium text-primary">View report</button></section>)}</div>
  </OrganizationSection>;
}
