import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/recruitment")({ component: Recruitment });

function Recruitment() {
  const roles = [["Senior React Developer","Engineering","12","Interviewing"],["Account Executive","Sales","18","Shortlisting"],["HR Business Partner","Human Resources","8","New"],["UI/UX Designer","Design","21","Interviewing"]];
  return <OrganizationSection title="Recruitment" description="Manage open roles and candidates across the hiring pipeline." action="Post a job">
    <div className="mb-6 grid gap-4 sm:grid-cols-4">{[["14","Open roles"],["38","Candidates"],["12","Interviews"],["4","Offers"]].map(([v,l]) => <div key={l} className="rounded-xl border bg-card p-5"><p className="text-2xl font-semibold">{v}</p><p className="mt-1 text-sm text-muted-foreground">{l}</p></div>)}</div>
    <div className="grid gap-4 lg:grid-cols-2">{roles.map(([title,dept,candidates,status]) => <section key={title} className="rounded-xl border bg-card p-5"><div className="flex justify-between"><div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{dept}</p></div><span className="h-fit rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">{status}</span></div><div className="mt-5 flex items-center justify-between border-t pt-4 text-sm"><span className="text-muted-foreground">{candidates} candidates</span><button className="font-medium text-primary">View pipeline</button></div></section>)}</div>
  </OrganizationSection>;
}
