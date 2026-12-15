import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Layers, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicSiteLayout } from "@/components/tenant/PublicSiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — TenantOS" },
      {
        name: "description",
        content: "Learn how TenantOS supports secure, multi-tenant organization management.",
      },
    ],
  }),
  component: AboutPage,
});

const principles = [
  {
    icon: Building2,
    title: "Isolated Organizations",
    text: "Dedicated workspaces with strict tenant data separation.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access",
    text: "Clear boundaries for Super Admins, Organization Admins, and Employees.",
  },
  {
    icon: Layers,
    title: "Guided Onboarding",
    text: "Create an account and configure your organization profile step by step.",
  },
  {
    icon: Users,
    title: "Unified Team Operations",
    text: "Manage people, leave, payroll, tasks, and documents in one workspace.",
  },
];

function AboutPage() {
  return (
    <PublicSiteLayout>
      <section className="rounded-3xl border bg-card p-6 shadow-sm sm:p-10">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">
              <Building2 className="h-4 w-4" />
              About Us
            </span>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight">
              Built for modern organizations and growing teams.
            </h1>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              TenantOS brings organization management and everyday team operations together in one
              secure workspace. Each company works in an isolated environment, with tools designed
              for the people who need them.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              From onboarding a small team to coordinating multiple departments, admins and
              employees get a clear, focused place to do their work.
            </p>
            <Button asChild className="mt-6 rounded-xl">
              <Link to="/signup">
                Start Your Organization <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {principles.map((item) => (
              <article key={item.title} className="rounded-2xl border bg-muted/40 p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PublicSiteLayout>
  );
}
