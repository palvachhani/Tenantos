import { createFileRoute } from "@tanstack/react-router";
import { OrganizationSection } from "@/pages/organization/OrganizationSection";

export const Route = createFileRoute("/app/settings")({ component: Settings });

function Settings() {
  return <OrganizationSection title="Organization Settings" description="Configure organization profile, policies and preferences." action="Save changes">
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <section className="rounded-xl border bg-card p-6"><h2 className="text-lg font-semibold">Organization profile</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm">Organization name<input className="mt-2 w-full rounded-lg border bg-background px-3 py-2" defaultValue="Fellow Technology" /></label><label className="text-sm">Industry<input className="mt-2 w-full rounded-lg border bg-background px-3 py-2" defaultValue="Information Technology" /></label><label className="text-sm">Admin email<input className="mt-2 w-full rounded-lg border bg-background px-3 py-2" defaultValue="admin@fellowtech.com" /></label><label className="text-sm">Time zone<select className="mt-2 w-full rounded-lg border bg-background px-3 py-2"><option>Asia/Kolkata (GMT+5:30)</option></select></label></div></section>
      <aside className="space-y-4"><section className="rounded-xl border bg-card p-5"><h2 className="font-semibold">Organization</h2><p className="mt-2 text-sm text-muted-foreground">248 active employees</p><p className="mt-1 text-sm text-muted-foreground">Growth plan</p></section><section className="rounded-xl border bg-card p-5"><h2 className="font-semibold">Security</h2><p className="mt-2 text-sm text-muted-foreground">Two-factor authentication enabled</p></section></aside>
    </div>
  </OrganizationSection>;
}
